// Testes do extrator nativo da Cinejoy (filmes/series).
//
// Porque existe: e' a fonte que substitui o VidLink nativo, cujo CDN devolve 429
// a esta rede. Se `montarUrlCinejoy` construir mal o URL, o `enc-cinejoy` falha
// e o filme nao toca; se `mapearLegendasCinejoy` perder as legendas, perde-se a
// razao de ser do nativo. Nada aqui vai a' rede: sao as funcoes puras, com
// respostas reais medidas a 2026-12-06.
import {
  montarUrlCinejoy,
  mapearLegendasCinejoy,
  extrairCinejoyNativo,
} from "../server/src/services/cinejoyNativo.js";
import {
  temPortugues,
  entradasOpenSubtitles,
} from "../server/src/services/subtitles.js";
import { buildEmbedSources } from "../server/src/services/providers.js";

let falhas = 0;
function ok(cond, nome, extra) {
  if (cond) return;
  console.log(`  FALHA  ${nome}${extra ? ` -> ${extra}` : ""}`);
  falhas++;
}

// 1) Filme: tmdb no path da query, sem temporada/episodio.
{
  const u = montarUrlCinejoy({ type: "movie", tmdb: 550, server: "Light" });
  ok(u.startsWith("https://api.wing.st/?"), "host do wing.st");
  ok(u.includes("type=movie"), "type=movie", u);
  ok(u.includes("tmdb=550"), "tmdb no URL", u);
  ok(!u.includes("season="), "filme sem season", u);
  ok(u.includes("server=Light"), "servidor no URL", u);
}

// 2) Serie: season e episode numericos, mesmo com strings do cliente.
{
  const u = montarUrlCinejoy({ type: "tv", tmdb: "1399", season: "1", episode: "1", server: "Nebula" });
  ok(u.includes("type=series"), "type=series", u);
  ok(u.includes("season=1") && u.includes("episode=1"), "temporada/episodio", u);
  ok(u.includes("server=Nebula"), "servidor escolhido", u);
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

// 7) O prazo total corta a extracao: quatro servidores em serie com timeouts
// longos nao podem prender o `/api/nativo`.
{
  const original = globalThis.fetch;
  globalThis.fetch = (_url, opts = {}) =>
    new Promise((_, rej) => {
      const sinal = opts.signal;
      const aborta = () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }));
      if (!sinal) return; // sem sinal: fica pendurado (nao deve acontecer)
      if (sinal.aborted) return aborta();
      sinal.addEventListener("abort", aborta, { once: true });
    });
  // O timer do `AbortSignal.timeout` nao segura o event loop (e' unref'd). Sem
  // este `setTimeout` ref'd, o Node saia com "unsettled top-level await" antes
  // do abort disparar — um falso negativo do teste, nao do codigo.
  const segura = setTimeout(() => {}, 5000);
  const t0 = Date.now();
  const r = await extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 400 });
  const ms = Date.now() - t0;
  clearTimeout(segura);
  globalThis.fetch = original;
  ok(!r.ok && r.codigo === "tempo", "prazo esgotado da' codigo tempo", r.codigo);
  ok(ms < 3000, "nao espera pelos 4 servidores", ms + "ms");
}

// 8) Um servidor cujo CDN recusa nao pode acabar a tentativa: os outros
// servidores podem estar noutro host. Sem isto, o cliente repetia sempre o
// mesmo primeiro servidor e o nativo nunca voltava.
{
  const original = globalThis.fetch;
  const chamadas = [];
  let servidorAtual = "";
  const ruim = "https://cdn1.lightspeed.st/a/master.m3u8";
  const boa = "https://cdn2.lightspeed.st/b/master.m3u8";
  const resposta = ({ ok = true, status = 200, json, text = "", bytes } = {}) => ({
    ok,
    status,
    json: async () => json,
    text: async () => text,
    arrayBuffer: async () => bytes ?? new ArrayBuffer(0),
  });

  globalThis.fetch = async (url) => {
    const u = String(url);
    chamadas.push(u);
    if (u.startsWith("https://enc-dec.app/api/enc-cinejoy")) {
      const m = /[?&]server=([^&]+)/.exec(decodeURIComponent(u));
      servidorAtual = m ? m[1] : "";
      return resposta({ json: { result: { data: "abc", state: "st" } } });
    }
    if (u === "https://api.wing.st/g") {
      return resposta({ bytes: Buffer.from("cifrado").buffer });
    }
    if (u.startsWith("https://enc-dec.app/api/dec-cinejoy")) {
      const playlist = servidorAtual === "Nebula" ? boa : ruim;
      return resposta({
        json: { result: { data: { stream: [{ type: "hls", playlist, captions: [] }] } } },
      });
    }
    if (u === ruim) return resposta({ ok: false, status: 403, text: "no" });
    if (u === boa) return resposta({ text: "#EXTM3U\nvariante.m3u8" });
    if (u.endsWith("variante.m3u8")) return resposta({ text: "" });
    throw new Error("URL inesperado no teste: " + u);
  };

  const r = await extrairCinejoyNativo({ type: "movie", tmdb: "550", prazoMs: 5000 });
  globalThis.fetch = original;

  ok(r.ok, "sonda falhada nao mata a extracao", r.codigo || "");
  ok(r.servidor === "Nebula", "passa ao servidor seguinte", r.servidor || "");
  const urls = chamadas.map((u) => decodeURIComponent(u));
  ok(
    urls.some((u) => u.includes("server=Light")) && urls.some((u) => u.includes("server=Nebula")),
    "tentou Light e Nebula"
  );
}

if (falhas) {
  console.error(`\ncinejoy nativo: ${falhas} problema(s).`);
  process.exitCode = 1;
} else {
  console.log(
    "  cinejoy nativo ok: 8 grupos (filme, serie, legendas, pt, open-subtitles, imdb, prazo, proximo servidor)."
  );
}
