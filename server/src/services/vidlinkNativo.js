// VidLink NATIVO: o stream de um filme/episodio em claro, para o nosso player.
//
// Porque existe: os providers de filmes/series so' davam `<iframe>` — sem
// legendas escolhiveis, sem play/pausa no Watch Party e sem posicao no "Continua
// a ver". O anime ja' tinha isto (MegaPlay nativo); faltava o equivalente.
//
// Como funciona (medido a 2026-12-06 com o Fight Club, TMDB 550):
//
//   1. `enc-dec.app/api/enc-vidlink?text=<tmdb>` cifra o id e devolve um token
//      (o VidLink nao aceita o id em claro no caminho).
//   2. `vidlink.pro/api/b/movie/<token>?multiLang=0` devolve JSON com
//      `stream.qualities` (360/480/720, mp4 assinado no CDN), `stream.captions`
//      (15 faixas, incluindo portugues) e `stream.type`.
//   2b. `X-Playback-Environment` decide o tipo de fonte (medido a 2026-12-30):
//      `hls` da' `type: "file"` (mp4/HLS); `webkit`/`dash-hevc` da' `type:
//      "dash"` (`.mpd` HEVC 480p com Cookie de edge e `requiresProxy`), que o
//      player nao toca. O extrator fixa `hls` e recusa DASH/`.mpd`.
//   3. O video e as legendas vao pelo nosso proxy (`/api/proxy`), que ja'
//      encaminha `Range` — sem isso nao se avancava no filme.
//
// **Nada disto e' adivinhacao de dominios**: os dois passos foram corridos a
// serio e o JSON inspeccionado. Se um dia o VidLink mudar a cifra ou a forma do
// JSON, a rota devolve `native: false` com um `codigo` e o frontend mostra o
// iframe, que continua a funcionar.
//
// **Fora do caminho nativo padrao (2026-12-30, D-47):** `handlers/play.js` e
// `providerHealth.js` usam so' a Cinejoy e, quando ela falha, o iframe abre
// logo sem esperar pelo `enc-dec.app`. Este modulo fica testado
// (`scripts/testar-vidlink-nativo.mjs`) para quando o provider voltar a dar uma
// fonte reproduzivel.
import { log } from "./log.js";

const ENC_API = "https://enc-dec.app/api/enc-vidlink";
const API = "https://vidlink.pro/api/b";
const REFERER = "https://vidlink.pro/";
const TIMEOUT_MS = 12_000;

// O VidLink responde `null` (HTTP 200) sem estes cabecalhos — foi o primeiro
// erro medido: com o id em claro e sem Referer/Origin, vinha `null` nos dois
// casos (filme e serie).
// Cabecalhos dos pedidos ao video (o CDN e' outro host, com outras regras).
const MEDIA_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  Referer: REFERER,
  Origin: "https://vidlink.pro",
  Accept: "*/*",
  Range: "bytes=0-1",
};

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
  Referer: "https://vidlink.pro/",
  Origin: "https://vidlink.pro",
  Accept: "application/json,*/*",
  "Accept-Language": "en-US,en;q=0.5",
  // O nosso leitor so' toca mp4/HLS (hls.js). Medido a 2026-12-30: com
  // `webkit`/`dash-hevc` a API devolve DASH/HEVC 480p (`.mpd` com Cookie de
  // edge e `requiresProxy`), que o player nao suporta; `hls` devolve as
  // qualidades file. Fixar o cabecalho evita apanhar DASH por omissao se a
  // API mudar.
  "X-Playback-Environment": "hls",
};

function falha(codigo, detalhe) {
  return { ok: false, codigo, detalhe };
}

function hostDe(valor) {
  try {
    return new URL(valor).hostname || "";
  } catch {
    return "";
  }
}

// Valida o URL de uma fonte de video ANTES de a sondar ou aceitar. O VidLink
// pode devolver uma pagina HTML (ex.: fzmovies.net/...htm-h265) no campo das
// qualidades; um fetch 200/206 com text/html nao e' video e punha o leitor
// nativo num ecra preto. So' https, sem credenciais e sem caminho de pagina.
export function validarUrlVideo(valor) {
  const s = String(valor || "").trim();
  if (!s) return { ok: false, motivo: "URL vazio" };
  let u;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, motivo: "URL invalido" };
  }
  if (u.protocol !== "https:") return { ok: false, motivo: `URL tem de ser https (veio ${u.protocol})` };
  if (u.username || u.password) return { ok: false, motivo: "URL com credenciais" };
  if (!u.hostname) return { ok: false, motivo: "URL sem host" };
  if (/\.(?:html?|xhtml)(?:$|[-._/])/i.test(u.pathname || "")) {
    return { ok: false, motivo: "URL parece uma pagina HTML, nao um video" };
  }
  if (/\.mpd(?:$|[-._/])/i.test(u.pathname || "")) {
    return { ok: false, motivo: "URL e' um manifesto DASH, que o player nao suporta" };
  }
  return { ok: true, url: s };
}

const TIPOS_VIDEO = new Set([
  "application/octet-stream",
  "binary/octet-stream",
  "application/mp4",
]);
const TIPOS_HLS = new Set([
  "application/vnd.apple.mpegurl",
  "application/x-mpegurl",
  "audio/mpegurl",
  "application/mpegurl",
  "application/x-mpeg",
  "text/plain",
]);

// Valida o `Content-Type` da sonda ao CDN. HTML, JSON e XML sao recusados;
// `text/plain` so' passa quando a fonte e' uma playlist HLS.
export function validarTipoVideo(contentType, { hls = false } = {}) {
  const ct = String(contentType || "").split(";")[0].trim().toLowerCase();
  if (!ct) return { ok: false, motivo: "sem content-type" };
  if (ct.startsWith("video/") || TIPOS_VIDEO.has(ct)) return { ok: true, tipo: ct };
  if (hls && TIPOS_HLS.has(ct)) return { ok: true, tipo: ct };
  return { ok: false, motivo: `content-type nao e video (${ct})` };
}

async function buscarJson(url, opcoes = {}) {
  const r = await fetch(url, {
    ...opcoes,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!r.ok) {
    const erro = new Error(`HTTP ${r.status}`);
    erro.status = r.status;
    throw erro;
  }
  const ct = String(r.headers?.get?.("content-type") || "").split(";")[0].trim().toLowerCase();
  if (ct && !/json/i.test(ct)) {
    const erro = new Error(`resposta nao e JSON (${ct})`);
    erro.formato = true;
    throw erro;
  }
  try {
    return await r.json();
  } catch {
    const erro = new Error("resposta nao e JSON valido");
    erro.formato = true;
    throw erro;
  }
}

// Nome da faixa como o VidLink o manda ("Portuguese", "portuguese", "العربية")
// -> codigo BCP-47. Sem mapa, devolve "und" e a etiqueta fica com o nome
// original: melhor uma faixa com nome do que uma faixa sem nome.
const LANG = {
  english: "en",
  portuguese: "pt",
  "brazilian portuguese": "pt-BR",
  "portuguese (brazil)": "pt-BR",
  spanish: "es",
  "spanish (latin america)": "es-419",
  french: "fr",
  german: "de",
  italian: "it",
  dutch: "nl",
  polish: "pl",
  russian: "ru",
  ukrainian: "uk",
  turkish: "tr",
  arabic: "ar",
  hebrew: "he",
  hindi: "hi",
  bengali: "bn",
  tamil: "ta",
  telugu: "te",
  malayalam: "ml",
  thai: "th",
  vietnamese: "vi",
  indonesian: "id",
  malay: "ms",
  filipino: "tl",
  japanese: "ja",
  korean: "ko",
  chinese: "zh",
  "chinese (simplified)": "zh-CN",
  "chinese (traditional)": "zh-TW",
  swedish: "sv",
  norwegian: "no",
  danish: "da",
  finnish: "fi",
  czech: "cs",
  hungarian: "hu",
  romanian: "ro",
  greek: "el",
  bulgarian: "bg",
  croatian: "hr",
  serbian: "sr",
  slovak: "sk",
  slovenian: "sl",
};

export function codigoIdioma(nome) {
  const chave = String(nome || "").trim().toLowerCase();
  if (!chave) return "und";
  return LANG[chave] || "und";
}

// Escolhe a MELHOR qualidade que o VidLink deu. As chaves sao numeros em texto
// ("360", "480", "720", por vezes "1080p"); entradas sem `url` sao ignoradas.
// Devolve `null` quando nao ha nada reproduzivel — quem chama responde
// `native: false` e o iframe fica como estava.
export function escolherFonte(qualities) {
  const entradas = Object.entries(qualities || {}).filter(
    ([, v]) =>
      v &&
      typeof v.url === "string" &&
      v.url &&
      String(v.type || "").toLowerCase() !== "dash" &&
      validarUrlVideo(v.url).ok
  );
  if (!entradas.length) return null;
  const nota = (rotulo) => {
    const n = Number(String(rotulo).replace(/[^0-9]/g, ""));
    return Number.isFinite(n) ? n : -1;
  };
  entradas.sort((a, b) => nota(b[0]) - nota(a[0]));
  const [rotulo, entrada] = entradas[0];
  const tipo = String(entrada.type || "").toLowerCase();
  return {
    url: entrada.url,
    quality: /^\d+$/.test(rotulo) ? `${rotulo}p` : rotulo,
    isM3U8: tipo === "hls" || /\.m3u8(\?|$)/i.test(entrada.url),
  };
}

// `captions` do VidLink -> a forma que o player entende.
export function mapearLegendas(captions) {
  if (!Array.isArray(captions)) return [];
  return captions
    .filter((c) => c && typeof c.url === "string" && c.url)
    .map((c) => ({
      lang: codigoIdioma(c.language),
      label: String(c.language || "?") + (String(c.type || "").toLowerCase() === "srt" ? "" : ""),
      url: c.url,
    }));
}

/**
 * Extrai o stream de um filme/episodio.
 * Nunca lanca: devolve `{ ok: true, ... }` ou `{ ok: false, codigo, detalhe }`.
 * `codigo` e' traduzido no cliente (ver `web/src/components/mensagemNativo.js`).
 */
export async function extrairVidlinkNativo({ type, tmdb, season, episode }) {
  if (type !== "movie" && type !== "tv") {
    return falha("url_invalido", "type tem de ser 'movie' ou 'tv'");
  }
  if (!/^\d+$/.test(String(tmdb || ""))) {
    return falha("url_invalido", "tmdb tem de ser numerico");
  }
  if (type === "tv" && (!/^\d+$/.test(String(season || "")) || !/^\d+$/.test(String(episode || "")))) {
    return falha("url_invalido", "serie precisa de season e episode numericos");
  }

  let token;
  try {
    const enc = await buscarJson(`${ENC_API}?text=${encodeURIComponent(String(tmdb))}`);
    token = enc?.result;
  } catch (e) {
    log.warn("vidlink", `cifrar o id falhou: ${e.message}`);
    return falha(
      e.status ? "http" : e.formato ? "sem_video" : "rede",
      `enc-vidlink: ${e.message}`
    );
  }
  if (!token) return falha("cifra", "o enc-vidlink nao devolveu token");

  const caminho =
    type === "tv"
      ? `tv/${token}/${Number(season)}/${Number(episode)}`
      : `movie/${token}`;

  let dados;
  try {
    dados = await buscarJson(`${API}/${caminho}?multiLang=0`, { headers: HEADERS });
  } catch (e) {
    log.warn("vidlink", `pedido ao player falhou: ${e.message}`);
    return falha(
      e.status ? "http" : e.formato ? "sem_video" : "rede",
      `vidlink: ${e.message}`
    );
  }

  const stream = dados?.stream;
  if (!stream) return falha("sem_video", "o VidLink devolveu null (sem fonte para este titulo)");

  const tipoStream = String(stream.type || "").toLowerCase();
  // DASH/HEVC nao toca no nosso leitor: mesmo com content-type
  // `application/octet-stream` (que passaria como mp4), um `.mpd` nao e' video.
  // Recusar aqui tambem tapa o caso de a API devolver DASH por omissao.
  if (tipoStream === "dash" || /\.mpd(\?|$)/i.test(String(stream.playlist || ""))) {
    return falha("sem_video", "o VidLink so' deu DASH/HEVC, que o player nao suporta");
  }
  const fonte =
    escolherFonte(stream.qualities) ||
    (stream.playlist
      ? {
          url: stream.playlist,
          quality: "auto",
          isM3U8: tipoStream !== "dash" && /\.m3u8(\?|$)/i.test(String(stream.playlist)) ,
        }
      : null);

  if (!fonte) {
    const invalida = Object.values(stream.qualities || {}).find(
      (v) => v && typeof v.url === "string" && v.url && !validarUrlVideo(v.url).ok
    );
    if (invalida) {
      const motivo = validarUrlVideo(invalida.url).motivo;
      log.warn("vidlink", `fontes recusadas: ${motivo}`);
      return falha("sem_video", `o URL do video nao serve: ${motivo}`);
    }
    return falha("sem_video", "sem qualidades");
  }

  const urlValidada = validarUrlVideo(fonte.url);
  if (!urlValidada.ok) {
    log.warn("vidlink", `fonte recusada: ${urlValidada.motivo}`);
    return falha("sem_video", `o URL do video nao serve: ${urlValidada.motivo}`);
  }

  // O CDN do VidLink recusa pedidos que nao venham do proprio player: medido a
  // 2026-12-06, `bcdn.hakunaymatata.com` responde 428 sem cabecalhos e **429** com
  // eles. Devolver `native: true` com um URL que da' 429 punha o player a abrir,
  // falhar e so' entao cair no iframe — 15 s de ecra preto por nada. A sonda
  // resolve isso: sem bytes, `native: false` e o iframe abre de imediato.
  //
  // Status 200/206 NAO chega: em 2026-12-30 o filme 550 devolvia uma pagina
  // HTML de dominio estacionado (fzmovies.net) que o Chromium bloqueava como
  // midia. Valida-se o content-type (e o URL acima) antes de aceitar.
  let teste;
  try {
    teste = await fetch(fonte.url, {
      headers: MEDIA_HEADERS,
      signal: AbortSignal.timeout(6000),
      redirect: "follow",
    });
  } catch (e) {
    log.warn("vidlink", `CDN nao respondeu: ${e.message}`);
    return falha("rede", `o CDN do video nao respondeu (${e.message})`);
  }
  if (teste.status !== 200 && teste.status !== 206) {
    log.warn("vidlink", `CDN recusou o video: HTTP ${teste.status}`);
    return falha("sem_video", `o CDN do video recusou o pedido (HTTP ${teste.status})`);
  }
  const ct = teste.headers?.get?.("content-type") || "";
  const tipo = validarTipoVideo(ct, { hls: Boolean(fonte.isM3U8) });
  try {
    await teste.body?.cancel?.();
  } catch {
    // corpo ja' fechado ou vazio
  }
  if (!tipo.ok) {
    const host = hostDe(fonte.url);
    log.warn("vidlink", `CDN devolveu conteudo que nao e video (${host || "sem host"}): ${tipo.motivo}`);
    return falha(
      "sem_video",
      `o CDN do video nao devolveu um video (${tipo.motivo}${host ? ` em ${host}` : ""})`
    );
  }

  return {
    ok: true,
    source: fonte,
    subtitles: mapearLegendas(stream.captions),
    referer: REFERER,
  };
}
