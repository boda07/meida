// Testes do extrator nativo do VidLink (filmes/series).
//
// Porque existe: esta fonte da' um filme/serie no nosso player. Se
// `escolherFonte` escolher mal, o filme nao toca; se `mapearLegendas` perder
// as legendas, perde-se a razao de ser do nativo. Tambem guarda a proteccao
// contra fontes falsas: o extrator recusa URLs/paginas HTML, content-type que
// nao e video e erros HTTP antes de aceitar uma qualidade. Nada aqui vai a'
// rede: as funcoes puras usam respostas reais (medidas a 2026-12-06 no Fight
// Club) e o extrator corre com um `fetch` falso. O cabecalho
// `X-Playback-Environment: hls` e a recusa de DASH/HEVC (`.mpd`) ficam medidos
// a 2026-12-30 contra a API real.
import {
  escolherFonte,
  mapearLegendas,
  codigoIdioma,
  validarUrlVideo,
  validarTipoVideo,
  extrairVidlinkNativo,
} from "../server/src/services/vidlinkNativo.js";

let falhas = 0;
function ok(cond, nome, extra) {
  if (cond) return;
  console.log(`  FALHA  ${nome}${extra ? ` -> ${extra}` : ""}`);
  falhas++;
}

// 1) Qualidades: a maior ganha, independentemente da ordem do JSON.
{
  const q = {
    360: { type: "mp4", url: "https://cdn/360.mp4" },
    720: { type: "mp4", url: "https://cdn/720.mp4" },
    480: { type: "mp4", url: "https://cdn/480.mp4" },
  };
  const f = escolherFonte(q);
  ok(f && f.quality === "720p", "escolhe a 720p", f && f.quality);
  ok(f && f.isM3U8 === false, "mp4 nao e' m3u8");
}

// 2) HLS com playlist: o tipo `hls` marca isM3U8 mesmo sem extensao no URL.
{
  const f = escolherFonte({ "1080p": { type: "hls", url: "https://cdn/play?token=1" } });
  ok(f && f.isM3U8 === true, "hls sem .m3u8 continua a ser playlist");
  ok(f && f.quality === "1080p", "rotulo com letras fica como veio");
}

// 3) Sem url nao ha' fonte (e nao rebenta).
{
  ok(escolherFonte({}) === null, "qualidades vazias dao null");
  ok(escolherFonte({ 360: { type: "mp4" } }) === null, "entrada sem url e' ignorada");
  ok(escolherFonte(null) === null, "null nao rebenta");
}

// 4) Legendas: mantem a ordem, descarta as que nao tem url, traduz o idioma.
{
  const caps = [
    { language: "Portuguese", url: "https://c/pt.srt", type: "srt" },
    { language: "English", url: "https://c/en.srt", type: "srt" },
    { language: "Klingon", url: "https://c/kl.srt", type: "srt" },
    { language: "Sem URL", type: "srt" },
  ];
  const s = mapearLegendas(caps);
  ok(s.length === 3, "descarta a legenda sem url", String(s.length));
  ok(s[0].lang === "pt" && s[1].lang === "en", "traduz pt/en", `${s[0].lang},${s[1].lang}`);
  ok(s[2].lang === "und", "idioma desconhecido fica und", s[2].lang);
  ok(s[2].label === "Klingon", "etiqueta guarda o nome original", s[2].label);
  ok(mapearLegendas(null).length === 0, "captions null dao lista vazia");
}

// 5) Codigos de idioma que o VidLink manda tal e qual.
{
  ok(codigoIdioma("brazilian portuguese") === "pt-BR", "pt-BR");
  ok(codigoIdioma(" Portuguese ") === "pt", "espacos e maiusculas");
  ok(codigoIdioma("") === "und", "vazio e' und");
}

// 6) URL e content-type: a fonte falsa (pagina HTML) nao pode passar.
{
  ok(validarUrlVideo("https://cdn.example/master.m3u8").ok, "https com video e' URL valida");
  ok(!validarUrlVideo("http://cdn.example/master.m3u8").ok, "http e' recusado");
  ok(!validarUrlVideo("javascript:alert(1)").ok, "javascript: e' recusado");
  ok(!validarUrlVideo("https://user:pass@cdn.example/v.mp4").ok, "credenciais sao recusadas");
  ok(!validarUrlVideo("").ok && !validarUrlVideo("nao-e-url").ok, "URL vazia/invalida");
  ok(
    !validarUrlVideo("https://www.fzmovies.net/movie-Fight%20Club--hmp4.htm-h265").ok,
    "URL .htm-h265 (pagina HTML) e' recusada"
  );
  ok(validarTipoVideo("video/mp4; codecs=avc1").ok, "video/mp4 e' aceite");
  ok(validarTipoVideo("application/octet-stream").ok, "octet-stream e' aceite");
  ok(!validarTipoVideo("text/html; charset=utf-8").ok, "text/html e' recusado");
  ok(!validarTipoVideo("application/json").ok, "JSON e' recusado");
  ok(!validarTipoVideo("").ok, "content-type em falta e' recusado");
  ok(!validarTipoVideo("text/plain").ok, "text/plain nao passa para mp4");
  ok(validarTipoVideo("application/vnd.apple.mpegurl", { hls: true }).ok, "MIME HLS e' aceite");
  ok(!validarTipoVideo("application/vnd.apple.mpegurl").ok, "MIME HLS nao passa como mp4");
  ok(validarTipoVideo("text/plain", { hls: true }).ok, "text/plain passa em HLS");
  ok(
    !validarUrlVideo("https://cdn.example/master.mpd").ok,
    "URL .mpd (DASH) e' recusada"
  );
  ok(
    escolherFonte({ 720: { type: "dash", url: "https://cdn.example/720.mp4" } }) === null,
    "qualidade DASH e' ignorada mesmo com URL .mp4"
  );
  ok(
    escolherFonte({
      720: { type: "mp4", url: "https://www.fzmovies.net/x.htm-h265" },
      480: { type: "mp4", url: "https://cdn.example/480.mp4" },
    })?.quality === "480p",
    "escolherFonte salta a qualidade com URL invalido"
  );
  ok(
    escolherFonte({ 720: { type: "mp4", url: "https://www.fzmovies.net/x.htm-h265" } }) === null,
    "sem URL valido nao ha' fonte"
  );
}

// 7) Extrator com fetch falso: valida content-type, URL e erros HTTP do CDN.
function resposta({ status = 200, headers = {}, json, text, body = null } = {}) {
  const cab = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (nome) => cab[String(nome).toLowerCase()] ?? null },
    json: async () => {
      if (json === undefined) throw new SyntaxError("JSON invalido");
      return json;
    },
    text: async () => text ?? JSON.stringify(json ?? ""),
    body,
  };
}

const jsonOk = (corpo) => resposta({ headers: { "content-type": "application/json" }, json: corpo });

async function extrairComFetch(qualidades, cdnResposta, { apiResposta, tipo = "mp4", streamExtra = {} } = {}) {
  const chamadas = [];
  const pedidos = [];
  const falso = async (url, opts = {}) => {
    const u = String(url);
    chamadas.push(u);
    pedidos.push({ url: u, opts });
    if (u.startsWith("https://enc-dec.app/api/enc-vidlink")) return jsonOk({ result: "tok" });
    if (u.startsWith("https://vidlink.pro/api/b/movie/tok")) {
      if (apiResposta) return apiResposta;
      return jsonOk({
        stream: { type: tipo, qualities: qualidades, captions: [], ...streamExtra },
      });
    }
    if (u.startsWith("https://cdn.example/") || u.startsWith("https://video.example/") || u.startsWith("https://www.fzmovies.net/")) {
      return cdnResposta(u, opts);
    }
    throw new Error("URL inesperado no teste: " + u);
  };
  const original = globalThis.fetch;
  const avisos = [];
  const warnOriginal = console.warn;
  globalThis.fetch = falso;
  console.warn = (...a) => avisos.push(a.map(String).join(" "));
  try {
    const r = await extrairVidlinkNativo({ type: "movie", tmdb: "550" });
    return { r, chamadas, pedidos, avisos };
  } finally {
    globalThis.fetch = original;
    console.warn = warnOriginal;
  }
}

{
  let cabecalhosCdn = null;
  const bom = await extrairComFetch(
    { 720: { type: "mp4", url: "https://cdn.example/720.mp4?token=segredo" } },
    (_u, opts) => {
      cabecalhosCdn = opts?.headers || null;
      return resposta({ status: 206, headers: { "content-type": "video/mp4; codecs=avc1" } });
    }
  );
  ok(bom.r.ok === true && bom.r.source?.url?.includes("cdn.example/720.mp4"), "video mp4 valido e' aceite", JSON.stringify(bom.r));
  ok(
    cabecalhosCdn?.Range === "bytes=0-1" && /vidlink\.pro/.test(cabecalhosCdn?.Referer || ""),
    "sonda ao CDN leva Range e Referer",
    JSON.stringify(cabecalhosCdn)
  );
  const cabApi =
    bom.pedidos.find((p) => p.url.startsWith("https://vidlink.pro/api/b/"))?.opts?.headers || {};
  ok(
    cabApi["X-Playback-Environment"] === "hls",
    "pedido a API leva X-Playback-Environment: hls",
    JSON.stringify(cabApi)
  );
  ok(
    cabApi.Referer === "https://vidlink.pro/" && cabApi.Origin === "https://vidlink.pro",
    "pedido a API leva Referer e Origin completos",
    JSON.stringify(cabApi)
  );

  const html = await extrairComFetch(
    { 720: { type: "mp4", url: "https://video.example/play/123?token=segredo" } },
    () => resposta({ status: 200, headers: { "content-type": "text/html; charset=utf-8" }, text: "<html>parklogic</html>" })
  );
  ok(html.r.ok === false && html.r.codigo === "sem_video", "HTML com 200 e' recusado", JSON.stringify(html.r));
  ok(/text\/html/.test(html.r.detalhe || "") && /video\.example/.test(html.r.detalhe || ""), "detalhe diz o content-type e o host", html.r.detalhe);
  ok(!/segredo/.test(JSON.stringify(html.r)), "resultado de falha nao mostra tokens");

  const fzm = await extrairComFetch(
    { 720: { type: "mp4", url: "https://www.fzmovies.net/movie-Fight%20Club--hmp4.htm-h265" } },
    () => {
      throw new Error("nao devia pedir o fzmovies");
    }
  );
  ok(fzm.r.ok === false && fzm.r.codigo === "sem_video", "URL .htm do fzmovies e' recusado antes do fetch", JSON.stringify(fzm.r));
  ok(/pagina HTML/i.test(fzm.r.detalhe || ""), "detalhe explica que o URL e' uma pagina HTML", fzm.r.detalhe);
  ok(!fzm.chamadas.some((u) => u.includes("fzmovies.net")), "nao chega a pedir o URL HTML", fzm.chamadas.join(", "));

  const http = await extrairComFetch(
    { 720: { type: "mp4", url: "https://cdn.example/720.mp4" } },
    () => resposta({ status: 428, headers: { "content-type": "text/html" } })
  );
  ok(http.r.ok === false && http.r.codigo === "sem_video" && /HTTP 428/.test(http.r.detalhe || ""), "HTTP 428 e' recusado", JSON.stringify(http.r));

  const semCt = await extrairComFetch(
    { 720: { type: "mp4", url: "https://cdn.example/720.mp4" } },
    () => resposta({ status: 206 })
  );
  ok(semCt.r.ok === false && semCt.r.codigo === "sem_video" && /sem content-type/.test(semCt.r.detalhe || ""), "resposta sem content-type e' recusada", JSON.stringify(semCt.r));

  const hls = await extrairComFetch(
    { 1080: { type: "hls", url: "https://cdn.example/master.m3u8?token=segredo" } },
    () => resposta({ status: 206, headers: { "content-type": "application/vnd.apple.mpegurl" }, text: "#EXTM3U" }),
    { tipo: "hls" }
  );
  ok(hls.r.ok === true && hls.r.source?.isM3U8 === true, "HLS com MIME de playlist e' aceite", JSON.stringify(hls.r));

  const apiHtml = await extrairComFetch(
    {},
    () => {
      throw new Error("nao devia chegar ao CDN");
    },
    { apiResposta: resposta({ status: 200, headers: { "content-type": "text/html" }, text: "<html>erro</html>" }) }
  );
  ok(apiHtml.r.ok === false && apiHtml.r.codigo === "sem_video", "API que devolve HTML 200 nao e' JSON", JSON.stringify(apiHtml.r));

  const api503 = await extrairComFetch(
    {},
    () => {
      throw new Error("nao devia chegar ao CDN");
    },
    { apiResposta: resposta({ status: 503, headers: { "content-type": "text/plain" }, text: "fora" }) }
  );
  ok(api503.r.ok === false && api503.r.codigo === "http" && /HTTP 503/.test(api503.r.detalhe || ""), "erro HTTP da API e' http", JSON.stringify(api503.r));

  const dash = await extrairComFetch(
    {},
    () => {
      throw new Error("nao devia pedir o CDN de um .mpd");
    },
    {
      apiResposta: jsonOk({
        stream: {
          type: "dash",
          playlist: "https://cdn.example/master.mpd",
          playlistHeaders: { Cookie: "segredo=1" },
          requiresProxy: true,
          captions: [],
        },
      }),
    }
  );
  ok(
    dash.r.ok === false && dash.r.codigo === "sem_video" && /DASH\/HEVC/.test(dash.r.detalhe || ""),
    "DASH/HEVC e' recusado antes do CDN",
    JSON.stringify(dash.r)
  );
  ok(!/segredo/.test(JSON.stringify(dash.r)), "resultado DASH nao mostra o Cookie");

  const mpd = await extrairComFetch(
    {},
    () => {
      throw new Error("nao devia pedir o CDN de um .mpd");
    },
    {
      apiResposta: jsonOk({
        stream: { type: "file", playlist: "https://cdn.example/master.mpd", captions: [] },
      }),
    }
  );
  ok(
    mpd.r.ok === false && mpd.r.codigo === "sem_video" && /DASH\/HEVC/.test(mpd.r.detalhe || ""),
    "playlist .mpd mesmo com type file e' recusada",
    JSON.stringify(mpd.r)
  );
}

if (falhas) {
  console.error(`\nvidlink nativo: ${falhas} problema(s).`);
  process.exitCode = 1;
} else {
  console.log("  vidlink nativo ok: 7 grupos (qualidade, hls, vazio, legendas, idiomas, validacao, extrator).");
}
