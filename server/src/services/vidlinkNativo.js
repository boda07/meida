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
//   3. O video e as legendas vao pelo nosso proxy (`/api/proxy`), que ja'
//      encaminha `Range` — sem isso nao se avancava no filme.
//
// **Nada disto e' adivinhacao de dominios**: os dois passos foram corridos a
// serio e o JSON inspeccionado. Se um dia o VidLink mudar a cifra ou a forma do
// JSON, a rota devolve `native: false` com um `codigo` e o frontend mostra o
// iframe, que continua a funcionar.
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
  Referer: "vidlink.pro/",
  Origin: "vidlink.pro",
  Accept: "application/json,*/*",
  "Accept-Language": "en-US,en;q=0.5",
};

function falha(codigo, detalhe) {
  return { ok: false, codigo, detalhe };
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
  return r.json();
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
    ([, v]) => v && typeof v.url === "string" && v.url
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
    return falha(e.status ? "http" : "rede", `enc-vidlink: ${e.message}`);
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
    return falha(e.status ? "http" : "rede", `vidlink: ${e.message}`);
  }

  const stream = dados?.stream;
  if (!stream) return falha("sem_video", "o VidLink devolveu null (sem fonte para este titulo)");

  const tipoStream = String(stream.type || "").toLowerCase();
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
    // DASH existe no VidLink, mas o nosso player nao tem dash.js: preferimos
    // dizer que nao da' (e cair no iframe) a mandar um manifesto que nao toca.
    return falha(
      "sem_video",
      tipoStream === "dash" ? "so' ha' DASH, que o player nao suporta" : "sem qualidades"
    );
  }

  // O CDN do VidLink recusa pedidos que nao venham do proprio player: medido a
  // 2026-12-06, `bcdn.hakunaymatata.com` responde 428 sem cabecalhos e **429** com
  // eles. Devolver `native: true` com um URL que da' 429 punha o player a abrir,
  // falhar e so' entao cair no iframe — 15 s de ecra preto por nada. A sonda
  // resolve isso: sem bytes, `native: false` e o iframe abre de imediato.
  try {
    const teste = await fetch(fonte.url, {
      headers: MEDIA_HEADERS,
      signal: AbortSignal.timeout(6000),
    });
    if (teste.status !== 200 && teste.status !== 206) {
      log.warn("vidlink", `CDN recusou o video: HTTP ${teste.status}`);
      return falha("sem_video", `o CDN do video recusou o pedido (HTTP ${teste.status})`);
    }
  } catch (e) {
    log.warn("vidlink", `CDN nao respondeu: ${e.message}`);
    return falha("rede", `o CDN do video nao respondeu (${e.message})`);
  }

  return {
    ok: true,
    source: fonte,
    subtitles: mapearLegendas(stream.captions),
    referer: REFERER,
  };
}
