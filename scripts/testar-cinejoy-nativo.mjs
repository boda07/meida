// Testes do extrator nativo da Cinejoy (filmes/series).
//
// Porque existe: e' a fonte que substitui o VidLink nativo, cujo CDN devolve 429
// a esta rede. Se o selo local (WASM + AES-256-GCM) ou o pedido ao `/g`
// falharem, o filme nao toca; se `mapearLegendasCinejoy` perder as legendas,
// perde-se a razao de ser do nativo. Nada aqui vai a' rede: o `fetch` e' falso e
// o WASM e' substituido por um selador de teste, com a mesma forma que o real
// (medida a 2026-12-26).
import crypto from "node:crypto";
import {
  aadCinejoy,
  decifrarResposta,
  selarPedido,
  mapearLegendasCinejoy,
  extrairCinejoyNativo,
  __limparCacheCinejoy,
} from "../server/src/services/cinejoyNativo.js";
import {
  temPortugues,
  entradasOpenSubtitles,
  parametrosBusca,
  pesquisarPortugues,
  subtitlesEnabled,
} from "../server/src/services/subtitles.js";
import {
  escolherTemporada,
  imdbValido,
  legendasPtAnime,
  parseEmbedMegaplay,
  parteDoTitulo,
  temporadaDoTitulo,
} from "../server/src/services/animeLegendas.js";
import { buildEmbedSources } from "../server/src/services/providers.js";

let falhas = 0;
function ok(cond, nome, extra) {
  if (cond) return;
  console.log(`  FALHA  ${nome}${extra ? ` -> ${extra}` : ""}`);
  falhas++;
}

// O selo e a decifra sao locais: o WASM devolve [chave 32][id 1][publica 65][corpo]
// e a resposta vem em AES-256-GCM com nonce de 12 bytes e etiqueta de 16.
const CHAVE = crypto.randomBytes(32);
const CHAVE_WASM = Buffer.alloc(32, 0x33);
const KEY_ID = 7;
const EFEMERA = Buffer.alloc(65, 0x11);

// WASM de mentira com a mesma interface do `crush.wasm` real. Comeca com 64
// bytes para obrigar a memoria a crescer nos `alloc` (o real tambem cresce).
function wasmFalso() {
  let buffer = new ArrayBuffer(64);
  let topo = 8;
  return {
    memory: {
      get buffer() {
        return buffer;
      },
    },
    alloc(n) {
      const p = topo;
      const precisa = topo + n + 16;
      if (precisa > buffer.byteLength) {
        const maior = new ArrayBuffer(Math.max(precisa, buffer.byteLength * 2));
        new Uint8Array(maior).set(new Uint8Array(buffer));
        buffer = maior;
      }
      topo = precisa;
      return p;
    },
    seal_request(pCorpo, nCorpo, pSemente, nSemente, pSaida, cap) {
      const corpo = Buffer.from(new Uint8Array(buffer, pCorpo, nCorpo));
      const saida = Buffer.concat([
        Buffer.from(CHAVE_WASM),
        Buffer.from([9]),
        Buffer.alloc(65, 0x22),
        corpo,
      ]);
      if (saida.length > cap) throw new Error("saida maior que a capacidade");
      new Uint8Array(buffer, pSaida, saida.length).set(saida);
      return saida.length;
    },
  };
}

function seloFalso(capturados) {
  return (path, payload) => {
    capturados?.push({ path, payload });
    return {
      responseKey: CHAVE,
      keyId: KEY_ID,
      ephemeralPublic: EFEMERA,
      body: Buffer.from(JSON.stringify({ path, payload })),
    };
  };
}

function paraArrayBuffer(buf) {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

function cifrarEnvelope(envelope) {
  const nonce = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", CHAVE, nonce);
  c.setAAD(aadCinejoy({ keyId: KEY_ID, ephemeralPublic: EFEMERA }));
  const cifrado = Buffer.concat([c.update(JSON.stringify(envelope), "utf8"), c.final()]);
  return Buffer.concat([nonce, cifrado, c.getAuthTag()]);
}

function resposta({ ok = true, status = 200, json, text = "", bytes } = {}) {
  return {
    ok,
    status,
    json: async () => json,
    text: async () => text,
    arrayBuffer: async () => bytes ?? new ArrayBuffer(0),
  };
}

// 1) O selo chama o WASM (mesmo quando a memoria cresce) e a decifra exige o AAD.
{
  const r = selarPedido(wasmFalso(), "/Solara/movie", { tmdb: "974691" });
  ok(r.responseKey.equals(CHAVE_WASM), "chave de resposta com 32 bytes");
  ok(r.keyId === 9, "id da chave no byte 32", String(r.keyId));
  ok(r.ephemeralPublic.length === 65 && r.ephemeralPublic.every((b) => b === 0x22), "chave publica efemera");
  const corpo = JSON.parse(r.body.toString("utf8"));
  ok(corpo.path === "/Solara/movie", "o caminho vai selado", corpo.path);
  ok(corpo.payload?.tmdb === "974691", "o payload vai selado", JSON.stringify(corpo.payload));
  ok(r.body.length > 16, "o corpo selado leva o JSON");

  const aad = aadCinejoy({ keyId: KEY_ID, ephemeralPublic: EFEMERA });
  ok(
    aad.subarray(0, 13).toString("utf8") === "lumen-gate-v2" &&
      aad[13] === 0 &&
      aad[14] === 2 &&
      aad[15] === KEY_ID &&
      aad.length === 13 + 3 + 65,
    "AAD = lumen-gate-v2 + [0,2,id] + chave publica",
    aad.subarray(0, 20).toString("hex")
  );

  const env = { status: 200, data: { stream: [{ type: "hls", playlist: "https://cdn/x.m3u8" }] } };
  const wire = cifrarEnvelope(env);
  const selado = { responseKey: CHAVE, keyId: KEY_ID, ephemeralPublic: EFEMERA };
  const lido = decifrarResposta(selado, wire);
  ok(lido.status === 200 && lido.data.stream[0].playlist === "https://cdn/x.m3u8", "decifra o envelope");

  const alterado = Buffer.from(wire);
  alterado[alterado.length - 1] ^= 0xff;
  let atirou = false;
  try {
    decifrarResposta(selado, alterado);
  } catch {
    atirou = true;
  }
  ok(atirou, "etiqueta alterada nao decifra");
  atirou = false;
  try {
    decifrarResposta({ ...selado, keyId: KEY_ID + 1 }, wire);
  } catch {
    atirou = true;
  }
  ok(atirou, "AAD diferente (id da chave) nao decifra");
  atirou = false;
  try {
    decifrarResposta(selado, Buffer.alloc(10));
  } catch {
    atirou = true;
  }
  ok(atirou, "resposta curta e' recusada");
}

// 2) Filme e serie: caminho e payload certos; um servidor sem o titulo (404)
// nao acaba a tentativa — o seguinte pode ter a playlist.
function redeCinejoy({ porServidor, cdn } = {}) {
  const chamadas = [];
  const falso = async (url, opts = {}) => {
    const u = String(url);
    chamadas.push(u);
    if (u === "https://api.wing.st/servers") {
      return resposta({
        json: {
          servers: [
            { name: "Light", status: "ok" },
            { name: "Nebula", status: "ok" },
            { name: "Solara", status: "ok" },
          ],
        },
      });
    }
    if (u === "https://api.wing.st/g") {
      const selado = JSON.parse(String(opts.body));
      const env = porServidor(selado.path, selado.payload);
      return resposta({ bytes: paraArrayBuffer(cifrarEnvelope(env)) });
    }
    return cdn(u, opts);
  };
  falso.chamadas = chamadas;
  return falso;
}

async function comFetchCinejoy(falso, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = falso;
  __limparCacheCinejoy();
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

const cdnBom = (u) => {
  if (u.endsWith("master.m3u8")) {
    return resposta({ status: 206, text: "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nvariant.m3u8" });
  }
  if (u.endsWith("variant.m3u8")) return resposta({ status: 206, text: "#EXTM3U" });
  throw new Error("URL inesperado no teste: " + u);
};
{
  const capturados = [];
  const r = await comFetchCinejoy(
    redeCinejoy({
      porServidor: (path) => {
        if (path === "/Light/movie" || path === "/Nebula/movie") return { status: 404, data: null };
        return {
          status: 200,
          data: {
            stream: [
              {
                type: "hls",
                playlist: "https://cdn.example/master.m3u8",
                captions: [{ id: "en", url: "https://cdn.example/en.vtt" }],
              },
            ],
          },
        };
      },
      cdn: cdnBom,
    }),
    () => extrairCinejoyNativo({ type: "movie", tmdb: "974691", selar: seloFalso(capturados) })
  );
  ok(r.ok === true, "o filme extrai", JSON.stringify(r));
  ok(r.servidor === "Solara", "salta os 404 e fica no Solara", r.servidor);
  ok(r.source?.url === "https://cdn.example/master.m3u8", "devolve o master HLS", r.source?.url);
  ok(r.source?.isM3U8 === true, "marca como HLS");
  ok(r.subtitles?.[0]?.lang === "en" && r.subtitles?.[0]?.url === "https://cdn.example/en.vtt", "traz as legendas");
  const caminhos = capturados.map((c) => c.path).join(",");
  ok(caminhos === "/Light/movie,/Nebula/movie,/Solara/movie", "tenta os servidores por ordem", caminhos);
  ok(
    capturados.every((c) => JSON.stringify(c.payload) === JSON.stringify({ tmdb: "974691" })),
    "filme manda so' o tmdb",
    JSON.stringify(capturados[0]?.payload)
  );
}

{
  const capturados = [];
  const r = await comFetchCinejoy(
    redeCinejoy({
      porServidor: (path, payload) =>
        path === "/Solara/series"
          ? {
              status: 200,
              data: {
                stream: [
                  { type: "hls", playlist: "https://cdn.example/master.m3u8", captions: [] },
                ],
              },
            }
          : { status: 404, data: null },
      cdn: cdnBom,
    }),
    () =>
      extrairCinejoyNativo({
        type: "tv",
        tmdb: "1399",
        season: "1",
        episode: "2",
        selar: seloFalso(capturados),
      })
  );
  ok(r.ok === true && r.servidor === "Solara", "a serie extrai no Solara", JSON.stringify(r));
  const serie = capturados.find((c) => c.path === "/Solara/series");
  ok(
    serie &&
      serie.payload.tmdb === "1399" &&
      serie.payload.season === "1" &&
      serie.payload.episode === "2",
    "serie manda tmdb, season e episode",
    JSON.stringify(serie?.payload)
  );
}

{
  // Todos os servidores sem o titulo -> sem_video (nao e' rede nem tempo).
  const r = await comFetchCinejoy(
    redeCinejoy({
      porServidor: () => ({ status: 404, data: null }),
      cdn: cdnBom,
    }),
    () => extrairCinejoyNativo({ type: "movie", tmdb: "974691", selar: seloFalso() })
  );
  ok(r.ok === false && r.codigo === "sem_video", "todos 404 -> sem_video", JSON.stringify(r));
}

{
  // Envelope 500 num servidor: passa ao seguinte e, se todos derem 500, http.
  const r = await comFetchCinejoy(
    redeCinejoy({
      porServidor: () => ({ status: 500, data: null }),
      cdn: cdnBom,
    }),
    () => extrairCinejoyNativo({ type: "movie", tmdb: "974691", selar: seloFalso() })
  );
  ok(r.ok === false && r.codigo === "http", "todos 500 -> http", JSON.stringify(r));
}

// 3) Legendas: mantem a ordem, descarta as que nao tem url, id fica em maiusculas.
{
  const caps = [
    { id: "en", url: "https://cdn/en.vtt", type: "vtt" },
    { id: "pt-BR", url: "https://cdn/pt.vtt", type: "vtt" },
    { id: "sem-url", type: "vtt" },
  ];
  const s = mapearLegendasCinejoy(caps);
  ok(s.length === 2, "descarta a legenda sem url", String(s.length));
  ok(s[0].lang === "en" && s[0].label === "EN", "legenda en", `${s[0].lang}/${s[0].label}`);
  ok(s[1].lang === "pt-BR" && s[1].label === "PT-BR", "legenda pt-BR", s[1].label);
  ok(mapearLegendasCinejoy(null).length === 0, "captions null dao lista vazia");
}

// 4) Detetar portugues: e' o que decide pedir (ou nao) ao OpenSubtitles.
{
  ok(temPortugues([{ lang: "en" }, { lang: "pt-BR" }]) === true, "pt-BR conta como portugues");
  ok(temPortugues([{ lang: "pt" }]) === true, "pt conta como portugues");
  ok(temPortugues([{ lang: "pob" }]) === true, "pob (OpenSubtitles) conta como portugues");
  ok(temPortugues([{ lang: "en" }, { lang: "fr" }]) === false, "sem pt da false");
  ok(temPortugues([]) === false, "lista vazia da false");
  ok(temPortugues(null) === false, "null da false");
  // "pt" nao pode casar com outro idioma que comece por pt (ex.: "ptx").
  ok(temPortugues([{ lang: "ptx" }]) === false, "ptx nao e' portugues");
}

// 5) As legendas do OpenSubtitles entram no player com o URL do conversor.
{
  const e = entradasOpenSubtitles([
    { fileId: "123", lang: "pt", label: "PT · release" },
    { fileId: 456, lang: "pt-BR", label: "PT-BR · outro" },
    { lang: "pt", label: "sem ficheiro" },
  ]);
  ok(e.length === 2, "descarta a entrada sem fileId", String(e.length));
  ok(e[0].url === "/api/subtitles/download/123", "url do download", e[0].url);
  ok(e[0].source === "opensubtitles", "marca a origem", e[0].source);
  ok(e[1].url === "/api/subtitles/download/456", "fileId numerico tambem serve", e[1].url);
  ok(entradasOpenSubtitles(null).length === 0, "null da lista vazia");
}

// 6) O `imdb` viaja nos nativeParams (e' o que o OpenSubtitles precisa).
{
  const fontes = buildEmbedSources({ type: "movie", tmdb: "550", imdb: "tt0137523" });
  const nativa = fontes.find((f) => f.native);
  ok(Boolean(nativa), "ha' uma fonte nativa");
  ok(nativa?.nativeParams?.imdb === "tt0137523", "imdb nos nativeParams", nativa?.nativeParams?.imdb);
  ok(nativa?.nativeParams?.tmdb === "550", "tmdb continua nos nativeParams");
  const semImdb = buildEmbedSources({ type: "movie", tmdb: "550" }).find((f) => f.native);
  ok(semImdb && !("imdb" in semImdb.nativeParams), "sem imdb nao inventa o campo");
}

// 7) O prazo total corta a extracao: servidores lentos nao podem prender o
// `/api/nativo`. Sem o WASM (pedido pendurado) e' tempo, nao rede.
function fetchPendura() {
  return (_url, opts = {}) =>
    new Promise((_, rej) => {
      const sinal = opts.signal;
      const aborta = () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }));
      if (!sinal) return; // sem sinal: fica pendurado (nao deve acontecer)
      if (sinal.aborted) return aborta();
      sinal.addEventListener("abort", aborta, { once: true });
    });
}
{
  // (a) com selador de teste: o `/servers` pendura ate' ao prazo.
  const original = globalThis.fetch;
  globalThis.fetch = fetchPendura();
  __limparCacheCinejoy();
  // O timer do `AbortSignal.timeout` nao segura o event loop (e' unref'd). Sem
  // este `setTimeout` ref'd, o Node saia com "unsettled top-level await" antes
  // do abort disparar — um falso negativo do teste, nao do codigo.
  const segura = setTimeout(() => {}, 5000);
  const t0 = Date.now();
  let r;
  try {
    r = await extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 400, selar: seloFalso() });
  } finally {
    clearTimeout(segura);
    globalThis.fetch = original;
  }
  const ms = Date.now() - t0;
  ok(!r.ok && r.codigo === "tempo", "prazo esgotado da' codigo tempo", r.codigo);
  ok(ms < 3000, "nao espera pelos 4 servidores", ms + "ms");

  // (b) sem selador: o proprio `crush.wasm` nao chega -> tempo, nao rede.
  globalThis.fetch = fetchPendura();
  __limparCacheCinejoy();
  const segura2 = setTimeout(() => {}, 5000);
  let r2;
  try {
    r2 = await extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 400 });
  } finally {
    clearTimeout(segura2);
    globalThis.fetch = original;
  }
  ok(!r2.ok && r2.codigo === "tempo", "seletor pendurado da' tempo", r2.codigo);
}

// 8) Um servidor cujo CDN recusa nao pode acabar a tentativa: os outros
// servidores podem estar noutro host. Sem isto, o cliente repetia sempre o
// mesmo primeiro servidor e o nativo nunca voltava.
{
  const ruim = "https://cdn1.lightspeed.st/a/master.m3u8";
  const boa = "https://cdn2.lightspeed.st/b/master.m3u8";
  const falso = redeCinejoy({
    porServidor: (path) => ({
      status: 200,
      data: {
        stream: [
          { type: "hls", playlist: path === "/Nebula/movie" ? boa : ruim, captions: [] },
        ],
      },
    }),
    cdn: (u) => {
      if (u === ruim) return resposta({ ok: false, status: 403, text: "no" });
      if (u === boa) return resposta({ text: "#EXTM3U\nvariante.m3u8" });
      if (u.endsWith("variante.m3u8")) return resposta({ text: "" });
      throw new Error("URL inesperado no teste: " + u);
    },
  });

  const r = await comFetchCinejoy(falso, () =>
    extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 5000, selar: seloFalso() })
  );

  ok(r.ok, "sonda falhada nao mata a extracao", r.codigo || "");
  ok(r.servidor === "Nebula", "passa ao servidor seguinte", r.servidor || "");
  ok(
    falso.chamadas.includes(ruim) && falso.chamadas.includes(boa),
    "tentou o CDN de Light e o de Nebula"
  );
  ok(
    falso.chamadas.some((u) => u === "https://api.wing.st/g"),
    "usou o /g (sem enc-dec)"
  );
  ok(
    !falso.chamadas.some((u) => u.includes("enc-dec.app")),
    "ja' nao depende do enc-dec.app"
  );
}

// 9) Legendas de anime: o URL do MegaPlay da' o id do AniList e o episodio.
{
  const a = parseEmbedMegaplay("https://megaplay.buzz/stream/ani/21/1/sub");
  ok(a?.tipo === "ani" && a.id === 21 && a.episode === 1, "ani: id/episodio", JSON.stringify(a));
  const m = parseEmbedMegaplay("https://megaplay.buzz/stream/mal/52299/12/dub");
  ok(m?.tipo === "mal" && m.id === 52299 && m.episode === 12, "mal: id/episodio", JSON.stringify(m));
  const s2 = parseEmbedMegaplay("https://megaplay.buzz/stream/s-2/123/1/sub");
  ok(s2?.tipo === "s-2" && s2.id === 123, "s-2 tambem e' reconhecido", JSON.stringify(s2));
  ok(parseEmbedMegaplay("https://exemplo.com/stream/ani/21/1/sub") === null, "dominio errado da null");
  ok(parseEmbedMegaplay("https://megaplay.buzz/stream/ani/21/sub") === null, "sem episodio da null");
  ok(imdbValido("tt0388629") === true, "imdb valido");
  ok(imdbValido("TT0388629") === true, "imdb valido em maiusculas");
  ok(imdbValido("0388629") === false, "sem tt nao e' imdb");
  ok(imdbValido("tt12") === false, "imdb curto nao passa");
  ok(imdbValido(null) === false, "null nao e' imdb");
  ok(temporadaDoTitulo("Attack on Titan Season 2") === 2, "Season 2 no titulo");
  ok(temporadaDoTitulo("Jujutsu Kaisen 2nd Season") === 2, "2nd Season no titulo");
  ok(temporadaDoTitulo("Haikyu!! Second Season") === 2, "Second Season no titulo");
  ok(temporadaDoTitulo("Frieren: Beyond Journey's End") === null, "sem temporada no titulo");
  ok(parteDoTitulo("Attack on Titan Season 3 Part 2") === 2, "Part 2 reconhecida");
  ok(parteDoTitulo("Final Season") === null, "Final Season nao e' parte");
  const aotSeasons = [
    { season_number: 1, name: "Season 1" },
    { season_number: 2, name: "Season 2" },
    { season_number: 3, name: "Season 3" },
    { season_number: 4, name: "The Final Season" },
  ];
  ok(escolherTemporada(aotSeasons, "Attack on Titan Season 2") === 2, "TMDB escolhe a S2");
  ok(
    escolherTemporada(
      [
        { season_number: 1, name: "Unwavering Resolve Arc" },
        { season_number: 2, name: "Mugen Train Arc" },
        { season_number: 3, name: "Entertainment District Arc" },
      ],
      "Demon Slayer: Kimetsu no Yaiba Entertainment District Arc"
    ) === 3,
    "TMDB escolhe o arco certo"
  );
  ok(escolherTemporada(aotSeasons, "One Piece") === null, "sem match cai na S1");
  ok(
    escolherTemporada([{ season_number: 1, name: "Season 1" }], "Anime Season 10") === null,
    "Season 1 nao casa com Season 10"
  );
}

// 10) Parametros do OpenSubtitles: IMDb ou titulo+ano, com temporada/episodio.
{
  const padrao = parametrosBusca({ imdb: "tt2560140" });
  ok(
    padrao.get("languages") === "pt-pt,pt-br,en",
    "omissao pede PT-PT antes do PT-BR",
    padrao.toString()
  );

  const p1 = parametrosBusca({ imdb: "tt0137523", languages: "pt-pt,pt-br" });
  ok(p1.get("imdb_id") === "0137523", "filme usa imdb_id", p1.toString());
  ok(!p1.has("season_number"), "filme sem season");

  const p2 = parametrosBusca({ imdb: "tt2560140", season: 1, episode: 3, languages: "pt" });
  ok(p2.get("parent_imdb_id") === "2560140", "serie usa parent_imdb_id", p2.toString());
  ok(p2.get("season_number") === "1" && p2.get("episode_number") === "3", "serie com season/episode");

  const p3 = parametrosBusca({ query: "One Piece", year: 1999, season: 1, episode: 1, languages: "pt" });
  ok(p3.get("query") === "One Piece", "titulo na pesquisa", p3.toString());
  ok(p3.get("year") === "1999", "ano na pesquisa (evita o live-action)");
  ok(p3.get("season_number") === "1" && p3.get("episode_number") === "1", "titulo com season/episode");
  ok(!p3.has("imdb_id") && !p3.has("parent_imdb_id"), "titulo nao inventa imdb");
}

// 11) Portugues: o codigo `pt` nao existe no OpenSubtitles (devolve zero).
// Pede-se so' `pt-pt`; sem faixa europeia fica sem legenda, nunca PT-BR.
{
  const vistos = [];
  const europeu = await pesquisarPortugues({ imdb: "tt2560140" }, async (o) => {
    vistos.push(o.languages);
    return [{ lang: "pt-PT" }];
  });
  ok(vistos.join(",") === "pt-pt", "pede so' pt-pt", vistos.join(","));
  ok(europeu.length === 1 && europeu[0].lang === "pt-PT", "fica com o europeu");

  const tentativas = [];
  const semEuropeu = await pesquisarPortugues({ imdb: "tt0388629" }, async (o) => {
    tentativas.push(o.languages);
    return [];
  });
  ok(tentativas.join(",") === "pt-pt", "sem PT-PT nao pede PT-BR", tentativas.join(","));
  ok(semEuropeu.length === 0, "sem europeu a lista fica vazia");

  const depoisDeErro = [];
  let atirou = false;
  try {
    await pesquisarPortugues({ imdb: "tt1" }, async (o) => {
      depoisDeErro.push(o.languages);
      throw new Error("429");
    });
  } catch {
    atirou = true;
  }
  ok(depoisDeErro.join(",") === "pt-pt", "o erro nao cai para PT-BR", depoisDeErro.join(","));
  ok(atirou, "o erro chega a quem pediu");
}

// 12) Ao vivo (best-effort): Frieren ep 1 tem de trazer PT-PT do OpenSubtitles.
// Se a rede ou a cota falharem, avisa mas nao falha o teste — a regra pura ja'
// foi provada acima; este grupo e' a prova de que a cadeia real funciona.
{
  if (!subtitlesEnabled()) {
    console.log("  AVISO  OpenSubtitles nao configurado; salto a prova ao vivo.");
  } else {
    let veio = false;
    try {
      const extras = await legendasPtAnime({
        embedUrl: "https://megaplay.buzz/stream/ani/154587/1/sub",
      });
      if (extras.length) {
        veio = true;
        ok(
          extras.every((e) => /^pt-pt$/i.test(String(e.lang || ""))),
          "Frieren ep 1 traz so' PT-PT",
          extras.map((e) => e.lang).join(",")
        );
        ok(
          extras.every((e) => e.source === "opensubtitles" && e.url.startsWith("/api/subtitles/download/")),
          "entradas trazem origem e URL de download"
        );
      }
    } catch (e) {
      console.log("  AVISO  prova ao vivo falhou: " + e.message);
    }
    if (!veio) console.log("  AVISO  sem PT-PT ao vivo (rede/cota); a regra pura esta' testada.");

    // A 2.a temporada e' o caso que a S1 estragava: o URL tem episodio 1, mas o
    // OpenSubtitles tem de receber season=2. A release prova-o no label.
    try {
      const aot = await legendasPtAnime({
        embedUrl: "https://megaplay.buzz/stream/ani/20958/1/sub",
      });
      if (aot.length) {
        ok(
          aot.some((e) => /S02E01|S2E01/i.test(String(e.label || ""))),
          "AoT S2 traz a legenda da temporada 2",
          aot.map((e) => e.label).join(" | ")
        );
        ok(
          aot.every((e) => /^pt-pt$/i.test(String(e.lang || ""))),
          "AoT S2 so' traz PT-PT",
          aot.map((e) => e.lang).join(",")
        );
      } else {
        console.log("  AVISO  AoT S2 sem legendas ao vivo (rede/cota).");
      }
    } catch (e) {
      console.log("  AVISO  prova de AoT S2 falhou: " + e.message);
    }
  }
}

if (falhas) {
  console.error(`\ncinejoy nativo: ${falhas} problema(s).`);
  process.exitCode = 1;
} else {
  console.log(
    "  cinejoy nativo ok: 12 grupos (selo, filme/serie, legendas, pt, open-subtitles, imdb, prazo, proximo servidor, anime, parametros, portugues, ao vivo)."
  );
}
