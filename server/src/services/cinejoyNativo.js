// Cinejoy NATIVO: um filme/episodio em HLS, para o nosso player.
//
// Porque existe: o CDN do VidLink (`bcdn.hakunaymatata.com`) responde 428/429 a
// esta rede, por isso o nativo do VidLink nunca tocava e caia sempre no iframe.
//
// Como funciona (medido a 2026-12-26 com «South Park the Streaming Wars», TMDB
// 974691):
//
//   1. `https://api.wing.st/crush.wasm` exporta `seal_request`: recebe o pedido
//      em JSON (`{ path: "/<servidor>/<movie|series>", payload }`) e 44 bytes
//      aleatorios, e devolve o corpo selado (chave de resposta de 32 bytes, id
//      da chave, chave publica efemera de 65 bytes e o corpo cifrado).
//   2. `POST https://api.wing.st/g` com o corpo selado devolve bytes cifrados
//      em AES-256-GCM (12 bytes de nonce + texto cifrado + etiqueta de 16
//      bytes). O AAD e' `lumen-gate-v2` + `[0, 2, id]` + chave publica efemera.
//   3. O JSON decifrado e' `{ status, data: { stream: [...] } }` — o stream HLS
//      (`type: "hls"`, `playlist`) e as legendas (`captions`).
//
// Antes isto passava pelo `enc-dec.app` (enc-cinejoy / dec-cinejoy). Em
// 2026-12-26 esse servico demorou mais de 45 s a decifrar e o `/api/nativo`
// respondia `tempo`; a cifra passou a ser feita aqui, com o WASM publico do
// proprio api.wing.st (so' `WebAssembly` e `node:crypto`, sem dependencias).
//
// O CDN (`vedge.cursed.st`) EXIGE `Origin: https://cinejoy.pk`: sem ele devolve
// 404 "Removed". E' por isso que o video vai pelo nosso proxy — e' ele que poe o
// `Origin` (a partir do `ref`) e reescreve a playlist, incluindo as variantes.
//
// Os segmentos tem extensao `.jpg` e `Content-Type: image/jpeg`, mas sao
// MPEG-TS normal (comecam por 0x47) — o hls.js nao olha ao content-type.
import crypto from "node:crypto";
import { log } from "./log.js";

const API = "https://api.wing.st";
const ORIGIN = "https://cinejoy.pk";
const REFERER = "https://cinejoy.pk/";

// Prazos: o `/api/nativo` nao pode ficar pendurado enquanto se tentam quatro
// servidores em serie. O total e' limitado (12 s de extracao + 4 s de sonda) e
// cada pedido usa o que sobra do prazo, nunca mais de 6 s.
const PRAZO_EXTRACAO_MS = 12_000;
const PRAZO_SONDA_MS = 4_000;
const TIMEOUT_PEDIDO_MS = 6_000;
const IDADE_LISTA_SERVIDORES_MS = 10 * 60_000;
// O seletor e' pequeno (~66 KB). Um WASM maior que isto nao e' o seletor.
const WASM_MIN_BYTES = 1_000;
const WASM_MAX_BYTES = 1024 * 1024;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  Accept: "*/*",
  Origin: ORIGIN,
  Referer: REFERER,
};

// Servidores medidos em `api.wing.st/servers` a 2026-12-26. A lista e' pedida
// ao servidor (com cache); esta fica como recurso quando esse pedido falha.
export const SERVIDORES = ["Light", "Nebula", "Solara", "Polaris"];

let listaServidores = { nomes: null, em: 0 };
let seletorPromessa = null;

function falha(codigo, detalhe) {
  return { ok: false, codigo, detalhe };
}

function erroDeTempo(e) {
  return Boolean(e?.prazo) || e?.name === "TimeoutError" || e?.name === "AbortError";
}

async function fetchComPrazo(url, opcoes, fim) {
  const ms = Math.min(TIMEOUT_PEDIDO_MS, fim - Date.now());
  if (ms <= 0) {
    const e = new Error("prazo esgotado");
    e.prazo = true;
    throw e;
  }
  return fetch(url, { ...opcoes, signal: AbortSignal.timeout(ms) });
}

// Sela um pedido: devolve a chave de resposta, o id da chave, a chave publica
// efemera e o corpo a enviar ao `/g`. A memoria do WASM pode crescer em cada
// `alloc`, por isso cada escrita/leitura usa o buffer atual.
export function selarPedido(ex, path, payload) {
  const corpo = Buffer.from(JSON.stringify({ path, payload }), "utf8");
  const semente = crypto.randomBytes(44);
  const capacidade = corpo.length + 512;

  const pCorpo = Number(ex.alloc(corpo.length));
  const pSemente = Number(ex.alloc(semente.length));
  const pSaida = Number(ex.alloc(capacidade));
  if (!pCorpo || !pSemente || !pSaida) throw new Error("crush.wasm: alloc devolveu 0");

  new Uint8Array(ex.memory.buffer, pCorpo, corpo.length).set(corpo);
  new Uint8Array(ex.memory.buffer, pSemente, semente.length).set(semente);

  const tamanho = Number(
    ex.seal_request(pCorpo, corpo.length, pSemente, semente.length, pSaida, capacidade)
  );
  if (!(tamanho > 98 && tamanho <= capacidade)) {
    throw new Error(`crush.wasm: seal_request devolveu ${tamanho}`);
  }
  const saida = Buffer.from(new Uint8Array(ex.memory.buffer, pSaida, tamanho));
  return {
    responseKey: saida.subarray(0, 32),
    keyId: saida[32],
    ephemeralPublic: saida.subarray(33, 98),
    body: saida.subarray(98),
  };
}

// AAD do AES-GCM: `lumen-gate-v2` + versao [0, 2] + id da chave + chave publica.
export function aadCinejoy({ keyId, ephemeralPublic }) {
  return Buffer.concat([
    Buffer.from("lumen-gate-v2", "utf8"),
    Buffer.from([0, 2, keyId & 0xff]),
    Buffer.from(ephemeralPublic),
  ]);
}

// Decifra a resposta do `/g`: 12 bytes de nonce + texto cifrado + etiqueta de
// 16 bytes. Um byte alterado falha na autenticacao (o GCM verifica o AAD).
export function decifrarResposta(selado, wire) {
  if (!Buffer.isBuffer(wire) || wire.length < 28) {
    throw new Error("resposta selada invalida");
  }
  const decifrador = crypto.createDecipheriv(
    "aes-256-gcm",
    selado.responseKey,
    wire.subarray(0, 12)
  );
  decifrador.setAAD(aadCinejoy(selado));
  decifrador.setAuthTag(wire.subarray(wire.length - 16));
  const claro = Buffer.concat([
    decifrador.update(wire.subarray(12, wire.length - 16)),
    decifrador.final(),
  ]);
  return JSON.parse(claro.toString("utf8"));
}

// Descarrega o WASM uma vez e devolve a funcao que sela um pedido. Se falhar,
// a promessa e' limpa para o proximo pedido voltar a tentar.
function obterSeletor(fim) {
  if (seletorPromessa) return seletorPromessa;
  seletorPromessa = (async () => {
    const r = await fetchComPrazo(`${API}/crush.wasm`, { headers: HEADERS }, fim);
    if (!r.ok) throw new Error(`crush.wasm HTTP ${r.status}`);
    const bytes = await r.arrayBuffer();
    if (bytes.byteLength < WASM_MIN_BYTES || bytes.byteLength > WASM_MAX_BYTES) {
      throw new Error(`crush.wasm com ${bytes.byteLength} bytes`);
    }
    const mod = await WebAssembly.compile(bytes);
    // O seletor e' calculo puro. Se um dia trouxer imports (chamadas ao host),
    // nao corre: nao fazemos ideia do que iria chamar.
    if (WebAssembly.Module.imports(mod).length) {
      throw new Error("crush.wasm com imports");
    }
    const conferir = (ex) => {
      for (const nome of ["memory", "alloc", "seal_request"]) {
        if (!ex[nome]) throw new Error(`crush.wasm sem export ${nome}`);
      }
      return ex;
    };
    const primeiro = conferir(new WebAssembly.Instance(mod, {}).exports);
    if (typeof primeiro.alloc !== "function" || typeof primeiro.seal_request !== "function") {
      throw new Error("crush.wasm com exports invalidos");
    }
    // Instancia nova por pedido: o `alloc` do WASM nunca liberta memoria, por
    // isso uma so' instancia cresceria a cada filme aberto. O modulo compilado
    // fica em cache; instanciar e' barato. `selarPedido` e' sincrono (sem
    // `await` pelo meio), por isso dois pedidos nao se misturam.
    return (path, payload) =>
      selarPedido(new WebAssembly.Instance(mod, {}).exports, path, payload);
  })().catch((e) => {
    seletorPromessa = null;
    throw e;
  });
  return seletorPromessa;
}

// Lista dos servidores que respondem `ok` no `/servers`, com cache. Sem lista
// (pedido falhou) usa a constante medida hoje: mais vale tentar do que desistir.
async function servidores(fim) {
  if (listaServidores.nomes && Date.now() - listaServidores.em < IDADE_LISTA_SERVIDORES_MS) {
    return listaServidores.nomes;
  }
  try {
    const r = await fetchComPrazo(`${API}/servers`, { headers: HEADERS }, fim);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const nomes = (Array.isArray(j?.servers) ? j.servers : [])
      .filter((s) => s && s.status === "ok" && typeof s.name === "string" && s.name)
      .map((s) => s.name);
    if (nomes.length) {
      listaServidores = { nomes, em: Date.now() };
      return nomes;
    }
  } catch (e) {
    log.warn("cinejoy", `lista de servidores falhou: ${e.message}`);
  }
  return SERVIDORES;
}

// `captions` da Cinejoy -> a forma que o player entende.
export function mapearLegendasCinejoy(captions) {
  if (!Array.isArray(captions)) return [];
  return captions
    .filter((c) => c && typeof c.url === "string" && c.url)
    .map((c) => {
      const id = String(c.id || "").trim();
      return {
        lang: id || "und",
        label: id ? id.toUpperCase() : "?",
        url: c.url,
      };
    });
}

// Uma tentativa com um servidor: selar -> /g -> decifrar. Devolve o envelope
// `{ status, data }` tal como veio; quem chama decide o que fazer com o status.
async function tentar(server, params, fim, selar) {
  const kind = params.type === "tv" ? "series" : "movie";
  const payload = { tmdb: String(params.tmdb) };
  if (kind === "series") {
    payload.season = String(params.season);
    payload.episode = String(params.episode);
  }
  const selado = await selar(`/${server}/${kind}`, payload);
  const g = await fetchComPrazo(
    `${API}/g`,
    {
      method: "POST",
      headers: { ...HEADERS, "Content-Type": "text/plain;charset=UTF-8" },
      body: selado.body,
    },
    fim
  );
  const wire = Buffer.from(await g.arrayBuffer());
  if (!g.ok || wire.length < 28) {
    const erro = new Error(`wing.st/g HTTP ${g.status}`);
    erro.status = g.status;
    throw erro;
  }
  const envelope = decifrarResposta(selado, wire);
  return {
    status: Number(envelope?.status) || 0,
    data: envelope?.data || null,
  };
}

// Sonda o CDN: a playlist tem de vir com #EXTM3U e a primeira variante tem de
// responder 200/206. Sem bytes, `native: false` e o aviso abre de imediato em
// vez de um ecra preto (a licao do VidLink). Devolve `null` se passou, ou a
// falha a guardar.
async function sondarCdn(playlist, server, fim) {
  const fimSonda = Date.now() + PRAZO_SONDA_MS;
  try {
    const teste = await fetchComPrazo(
      playlist,
      { headers: { ...HEADERS, Range: "bytes=0-400" } },
      fimSonda
    );
    const corpo = await teste.text();
    if ((teste.status !== 200 && teste.status !== 206) || !corpo.includes("#EXTM3U")) {
      log.warn("cinejoy", `CDN recusou a playlist (${server}): HTTP ${teste.status}`);
      return falha("sem_video", `o CDN do video recusou o pedido (HTTP ${teste.status})`);
    }
    const variante = corpo
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith("#"));
    if (variante) {
      const urlVariante = new URL(variante, playlist).toString();
      const v = await fetchComPrazo(
        urlVariante,
        { headers: { ...HEADERS, Range: "bytes=0-400" } },
        fimSonda
      );
      if (v.status !== 200 && v.status !== 206) {
        log.warn("cinejoy", `CDN recusou a variante (${server}): HTTP ${v.status}`);
        return falha("sem_video", `o CDN do video recusou a variante (HTTP ${v.status})`);
      }
    }
    return null;
  } catch (e) {
    if (erroDeTempo(e) || Date.now() >= fimSonda) {
      log.warn("cinejoy", `a sonda ao CDN (${server}) passou do prazo`);
      return falha("tempo", "o CDN do video demorou demasiado a responder");
    }
    log.warn("cinejoy", `CDN (${server}) nao respondeu: ${e.message}`);
    return falha("rede", `o CDN do video nao respondeu (${e.message})`);
  }
}

/**
 * Extrai o stream de um filme/episodio.
 * Nunca lanca: devolve `{ ok: true, ... }` ou `{ ok: false, codigo, detalhe }`.
 * `selar` so' existe para os testes (evita descarregar o WASM); a rota usa o
 * seletor local.
 */
export async function extrairCinejoyNativo({
  type,
  tmdb,
  season,
  episode,
  // So' os testes mudam o prazo; a rota usa o omissao.
  prazoMs = PRAZO_EXTRACAO_MS,
  selar,
}) {
  if (type !== "movie" && type !== "tv") {
    return falha("url_invalido", "type tem de ser 'movie' ou 'tv'");
  }
  if (!/^\d+$/.test(String(tmdb || ""))) {
    return falha("url_invalido", "tmdb tem de ser numerico");
  }
  if (type === "tv" && (!/^\d+$/.test(String(season || "")) || !/^\d+$/.test(String(episode || "")))) {
    return falha("url_invalido", "serie precisa de season e episode numericos");
  }

  const params = { type, tmdb, season, episode };
  const fim = Date.now() + prazoMs;
  let ultimaFalha = null;

  if (!selar) {
    try {
      selar = await obterSeletor(fim);
    } catch (e) {
      log.warn("cinejoy", `seletor local falhou: ${e.message}`);
      return erroDeTempo(e)
        ? falha("tempo", "a Cinejoy demorou demasiado a responder (seletor)")
        : falha("rede", `nao consegui carregar o cifrador da Cinejoy (${e.message})`);
    }
  }

  const lista = await servidores(fim);

  // Um servidor cujo CDN recusa NAO invalida os outros: cada um devolve a sua
  // playlist, e o proximo pode estar disponivel. So' se todos falharem (ou o
  // prazo acabar) e' que a rota devolve `native: false`.
  for (const s of lista) {
    if (Date.now() >= fim) break;

    let env;
    try {
      env = await tentar(s, params, fim, selar);
    } catch (e) {
      log.warn("cinejoy", `servidor ${s} falhou: ${e.message}`);
      ultimaFalha =
        erroDeTempo(e) || Date.now() >= fim
          ? falha("tempo", "a Cinejoy demorou demasiado a responder")
          : e.status >= 400 && e.status < 500
            ? falha("http", `o servidor ${s} recusou o pedido (${e.message})`)
            : falha("rede", `o servidor ${s} nao respondeu (${e.message})`);
      if (Date.now() >= fim) break;
      continue;
    }

    // 404 e' "este servidor nao tem o titulo" (medido: Light, Nebula e Polaris
    // respondem 404 ao 974691; so' o Solara tinha a playlist). Vale a pena
    // tentar o seguinte em vez de acabar.
    if (env.status === 404) {
      ultimaFalha = falha("sem_video", `o servidor ${s} nao tem este titulo`);
      continue;
    }
    if (env.status < 200 || env.status >= 300) {
      ultimaFalha = falha("http", `o servidor ${s} respondeu ${env.status}`);
      continue;
    }

    const hls = (env.data?.stream || []).find(
      (x) => x && x.type === "hls" && typeof x.playlist === "string" && x.playlist
    );
    if (!hls) {
      ultimaFalha = falha("sem_video", `o servidor ${s} nao devolveu uma playlist HLS`);
      continue;
    }

    const sonda = await sondarCdn(hls.playlist, s, fim);
    if (sonda) {
      ultimaFalha = sonda;
      if (Date.now() >= fim) break;
      continue;
    }

    return {
      ok: true,
      servidor: s,
      source: { url: hls.playlist, quality: "auto", isM3U8: true },
      subtitles: mapearLegendasCinejoy(hls.captions),
      referer: REFERER,
    };
  }

  if (ultimaFalha) return ultimaFalha;
  return Date.now() >= fim
    ? falha("tempo", "a Cinejoy demorou demasiado a responder")
    : falha("sem_video", "a Cinejoy nao devolveu stream para este titulo");
}

// So' para diagnostico/testes: limpa a cache do seletor e da lista.
export function __limparCacheCinejoy() {
  seletorPromessa = null;
  listaServidores = { nomes: null, em: 0 };
}
