// Cinejoy NATIVO: um filme/episodio em HLS, para o nosso player.
//
// Porque existe: o CDN do VidLink (`bcdn.hakunaymatata.com`) responde 428/429 a
// esta rede, por isso o nativo do VidLink nunca tocava e caia sempre no iframe.
//
// Como funciona (medido a 2026-12-06 com o Fight Club, TMDB 550):
//
//   1. `enc-dec.app/api/enc-cinejoy?url=<alvo>` cifra o pedido e devolve
//      `{ data, state }`.
//   2. `data` e' o corpo (base64url) a enviar a `https://api.wing.st/g`; a
//      resposta sao bytes cifrados.
//   3. `enc-dec.app/api/dec-cinejoy` com `{ text: <bytes em base64url>, state }`
//      devolve JSON com `data.stream[0].playlist` (master HLS) e `captions`.
//
// O CDN (`lightspeed.st`) EXIGE `Origin: https://cinejoy.pk`: sem ele devolve
// 404 "Removed". E' por isso que o video vai pelo nosso proxy — e' ele que poe o
// `Origin` (a partir do `ref`) e reescreve a playlist, incluindo o
// `#EXT-X-MAP` e as faixas de audio.
//
// Os segmentos tem extensao `.png` e `Content-Type: image/png`, mas sao fMP4
// normal (comecam por `styp`/`msdh`) — o hls.js nao olha ao content-type.
import { log } from "./log.js";

const ENC = "https://enc-dec.app/api";
const PLAY = "https://api.wing.st";
const REFERER = "https://cinejoy.pk/";
// Prazos: o `/api/nativo` nao pode ficar pendurado enquanto se tentam quatro
// servidores em serie. O total e' limitado (12 s de extracao + 4 s de sonda) e
// cada pedido usa o que sobra do prazo, nunca mais de 6 s.
const PRAZO_EXTRACAO_MS = 12_000;
const PRAZO_SONDA_MS = 4_000;
const TIMEOUT_PEDIDO_MS = 6_000;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  Accept: "*/*",
  Origin: "https://cinejoy.pk",
  Referer: REFERER,
};

// Servidores medidos em `api.wing.st/servers` a 2026-12-06. O primeiro e' o que
// respondeu sempre; os outros ficam para o caso de um cair.
export const SERVIDORES = ["Light", "Nebula", "Sirius", "Polaris"];

function falha(codigo, detalhe) {
  return { ok: false, codigo, detalhe };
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

async function json(url, opcoes = {}, fim = Infinity) {
  const r = await fetchComPrazo(url, opcoes, fim);
  if (!r.ok) {
    const erro = new Error(`HTTP ${r.status}`);
    erro.status = r.status;
    throw erro;
  }
  return r.json();
}

// URL que o `enc-cinejoy` cifra. O `title`, `year` e `imdb` podem ir vazios: foi
// medido que o servidor decide pelo `tmdb` (filme e serie).
export function montarUrlCinejoy({ type, tmdb, season, episode, server = SERVIDORES[0] }) {
  if (type === "tv") {
    return (
      `${PLAY}/?title=&type=series&year=&imdb=&tmdb=${encodeURIComponent(tmdb)}` +
      `&server=${encodeURIComponent(server)}&season=${Number(season)}&episode=${Number(episode)}`
    );
  }
  return (
    `${PLAY}/?title=&type=movie&year=&imdb=&tmdb=${encodeURIComponent(tmdb)}` +
    `&server=${encodeURIComponent(server)}`
  );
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

// Uma tentativa com um servidor: enc -> /g -> dec.
async function tentar(server, params, fim) {
  const alvo = montarUrlCinejoy({ ...params, server });
  const enc = await json(`${ENC}/enc-cinejoy?url=${encodeURIComponent(alvo)}`, {}, fim);
  const data = enc?.result?.data;
  const state = enc?.result?.state;
  if (!data || !state) throw new Error("enc-cinejoy sem data/state");

  const g = await fetchComPrazo(
    `${PLAY}/g`,
    { method: "POST", headers: HEADERS, body: Buffer.from(String(data), "base64url") },
    fim
  );
  const cifrado = Buffer.from(await g.arrayBuffer());
  if (!g.ok || !cifrado.length) throw new Error(`wing.st/g HTTP ${g.status}`);

  const dec = await json(
    `${ENC}/dec-cinejoy`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cifrado.toString("base64url"), state }),
    },
    fim
  );
  return dec?.result?.data || dec?.result || null;
}

/**
 * Extrai o stream de um filme/episodio.
 * Nunca lanca: devolve `{ ok: true, ... }` ou `{ ok: false, codigo, detalhe }`.
 */
export async function extrairCinejoyNativo({
  type,
  tmdb,
  season,
  episode,
  // So' os testes mudam o prazo; a rota usa o omissao.
  prazoMs = PRAZO_EXTRACAO_MS,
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

  // Um servidor cujo CDN recusa NAO invalida os outros: cada um devolve a sua
  // playlist, e o proximo pode estar num host que responde. So' se todos
  // falharem (ou o prazo acabar) e' que a rota devolve `native: false`.
  for (const s of SERVIDORES) {
    if (Date.now() >= fim) break;

    let dados;
    try {
      dados = await tentar(s, params, fim);
    } catch (e) {
      log.warn("cinejoy", `servidor ${s} falhou: ${e.message}`);
      ultimaFalha =
        Date.now() >= fim
          ? falha("tempo", "a Cinejoy demorou demasiado a responder")
          : falha("rede", `o servidor ${s} nao respondeu (${e.message})`);
      if (Date.now() >= fim) break;
      continue;
    }

    const hls = (dados?.stream || []).find((x) => x && x.type === "hls" && x.playlist);
    if (!hls) {
      ultimaFalha = falha("sem_video", `o servidor ${s} nao devolveu uma playlist HLS`);
      continue;
    }

    // Sonda: sem bytes, `native: false` e o iframe abre de imediato em vez de
    // 15 s de ecra preto (a licao do VidLink). Tem prazo proprio, curto.
    const fimSonda = Date.now() + PRAZO_SONDA_MS;
    try {
      const teste = await fetchComPrazo(
        hls.playlist,
        { headers: { ...HEADERS, Range: "bytes=0-400" } },
        fimSonda
      );
      const corpo = await teste.text();
      if ((teste.status !== 200 && teste.status !== 206) || !corpo.includes("#EXTM3U")) {
        log.warn("cinejoy", `CDN recusou a playlist (${s}): HTTP ${teste.status}`);
        ultimaFalha = falha("sem_video", `o CDN do video recusou o pedido (HTTP ${teste.status})`);
        continue;
      }
      const variante = corpo
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith("#"));
      if (variante) {
        const urlVariante = new URL(variante, hls.playlist).toString();
        const v = await fetchComPrazo(
          urlVariante,
          { headers: { ...HEADERS, Range: "bytes=0-400" } },
          fimSonda
        );
        if (v.status !== 200 && v.status !== 206) {
          log.warn("cinejoy", `CDN recusou a variante (${s}): HTTP ${v.status}`);
          ultimaFalha = falha(
            "sem_video",
            `o CDN do video recusou a variante (HTTP ${v.status})`
          );
          continue;
        }
      }
    } catch (e) {
      if (e.prazo || Date.now() >= fimSonda) {
        log.warn("cinejoy", `a sonda ao CDN (${s}) passou do prazo`);
        ultimaFalha = falha("tempo", "o CDN do video demorou demasiado a responder");
        if (Date.now() >= fim) break;
        continue;
      }
      log.warn("cinejoy", `CDN (${s}) nao respondeu: ${e.message}`);
      ultimaFalha = falha("rede", `o CDN do video nao respondeu (${e.message})`);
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
