import { config } from "../config.js";
import { alvoSeguro, seguirRedirectos } from "./proxy.js";

const OS = "https://api.opensubtitles.com/api/v1";

function headers(extra = {}) {
  return {
    "Api-Key": config.openSubtitlesKey,
    "User-Agent": "StreamApp v0.1",
    Accept: "application/json",
    ...extra,
  };
}

export function subtitlesEnabled() {
  return Boolean(config.openSubtitlesKey);
}

// Converte SRT em VTT (o <track> do browser so aceita VTT).
export function toVtt(text) {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r+/g, "");
  if (/^WEBVTT/.test(clean.trimStart())) return clean;
  const body = clean.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    "$1.$2"
  );
  return "WEBVTT\n\n" + body;
}

// Alguma faixa em portugues? `pt`, `pt-BR`, `pt-PT` — e `pob`/`pb`, os codigos
// que o OpenSubtitles usa para PT do Brasil. E' o que decide se vale a pena
// pedir ao OpenSubtitles para completar as legendas da fonte nativa.
export function temPortugues(subtitles) {
  if (!Array.isArray(subtitles)) return false;
  return subtitles.some((s) => /^(pt(-|$)|pob$|pb$)/i.test(String(s?.lang || "").trim()));
}

// Lista do `searchSubtitles` -> entradas que o player entende. O URL e' o mesmo
// que o botao de legendas usa (`/api/subtitles/download/:fileId`), que devolve
// VTT com cache e retry.
export function entradasOpenSubtitles(lista) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((s) => s?.fileId)
    .map((s) => ({
      lang: s.lang,
      label: s.label,
      url: `/api/subtitles/download/${s.fileId}`,
      source: "opensubtitles",
    }));
}

// Pesquisa legendas no OpenSubtitles por IMDB id (+ temporada/episodio).
// Ordena a dar prioridade a PT-PT acima de PT-BR. E' uma segunda defesa: quem
// pede portugues usa `pesquisarPortugues`, que ja' separa os dois codigos.
function langRank(lang) {
  const l = String(lang || "").toLowerCase();
  return l === "pt" || l === "por" || l === "pt-pt" || l === "por-pt" ? 0 : 1;
}

// Parametros da pesquisa: por IMDB (filmes/series) ou por titulo+ano (anime
// sem IMDB). A pesquisa por titulo leva `year` para nao cair no live-action
// homonimo (One Piece 2023 em vez do anime de 1999). Exportada para o teste
// poder provar os parametros sem tocar na rede.
export function parametrosBusca({ imdb, query, year, season, episode, languages } = {}) {
  const params = new URLSearchParams({ languages: languages || "pt-pt,pt-br,en" });
  if (imdb) {
    const id = String(imdb).replace(/^tt/i, "");
    if (season && episode) {
      params.set("parent_imdb_id", id);
      params.set("season_number", String(season));
      params.set("episode_number", String(episode));
    } else {
      params.set("imdb_id", id);
    }
    return params;
  }
  if (query) {
    params.set("query", String(query));
    if (year) params.set("year", String(year));
    if (season && episode) {
      params.set("season_number", String(season));
      params.set("episode_number", String(episode));
    }
  }
  return params;
}

export async function searchSubtitles(opts = {}) {
  const { imdb, query, timeoutMs } = opts;
  if (!subtitlesEnabled() || (!imdb && !query)) return [];
  const params = parametrosBusca(opts);

  const res = await fetch(`${OS}/subtitles?${params}`, {
    headers: headers(),
    // No player o prazo e' curto: a legenda nao pode atrasar o video.
    signal: AbortSignal.timeout(timeoutMs || 15000),
  });
  if (!res.ok) throw new Error(`OpenSubtitles ${res.status}`);
  const data = await res.json();

  return (data.data || [])
    .map((d) => {
      const a = d.attributes || {};
      const file = a.files?.[0];
      if (!file?.file_id) return null;
      return {
        fileId: String(file.file_id),
        lang: a.language || "?",
        label: `${(a.language || "?").toUpperCase()} · ${a.release || "legenda"}`.slice(0, 70),
        downloads: a.download_count || 0,
      };
    })
    .filter(Boolean)
    .sort(
      (x, y) =>
        langRank(x.lang) - langRank(y.lang) || y.downloads - x.downloads
    )
    .slice(0, 12);
}

// O OpenSubtitles NAO conhece o codigo `pt`: pedi-lo devolve zero resultados
// (medido a 2026-12-09). Os codigos reais sao `pt-pt` (Portugal) e `pt-br`
// (Brasil). Por isso o portugues pede-se em dois passos: primeiro `pt-pt`; o
// Brasil so' entra quando nao existe nenhuma faixa europeia, e vai rotulado
// como PT-BR para o utilizador saber o que esta' a ver. O `procurar` e'
// injectavel para o teste provar a ordem sem tocar na rede.
export async function pesquisarPortugues(opts = {}, procurar = searchSubtitles) {
  let pt = [];
  try {
    pt = await procurar({ ...opts, languages: "pt-pt" });
  } catch {
    // Falha de rede/cota no europeu: ainda vale a pena tentar o Brasil.
  }
  if (pt.length) return pt;
  return procurar({ ...opts, languages: "pt-br" });
}

// Obtem o ficheiro da legenda (pede link ao OpenSubtitles) e devolve em VTT.
// O link so e valido ~15s e o CDN recusa conexoes sem User-Agent; por isso
// usa retry e re-pede o link se a descarga do ficheiro falhar.
export async function getSubtitleVtt(fileId) {
  if (!subtitlesEnabled()) throw new Error("OpenSubtitles nao configurado");
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${OS}/download`, {
        method: "POST",
        headers: headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ file_id: Number(fileId) }),
      });
      if (!res.ok) throw new Error(`OpenSubtitles download ${res.status}`);
      const data = await res.json();
      if (!data.link) throw new Error("sem link de download (quota?)");
      const sub = await fetch(data.link, {
        headers: { "User-Agent": "StreamApp v0.1" },
      });
      if (!sub.ok) throw new Error(`legenda ${sub.status}`);
      return toVtt(await sub.text());
    } catch (err) {
      lastErr = err;
      if (err.message.includes("429")) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      // falha de rede/link expirado: tenta de novo (re-pede o link)
      if (attempt < 2) await new Promise((r) => setTimeout(r, 800));
      else break;
    }
  }
  throw lastErr;
}

// Converte uma legenda de um URL qualquer (ex.: vinda do extractor) para VTT.
export async function fetchSubtitleAsVtt(url) {
  // `async` desde 2026-10-19: o `alvoSeguro` resolve o nome do hostname.
  const seguro = await alvoSeguro(url);
  if (!seguro.ok) throw new Error(seguro.motivo);
  // `seguirRedirectos` e nao `fetch` directo: o `redirect: "follow"` seguia um
  // 302 para `127.0.0.1`/`169.254.169.254` sem nunca o passar pelo filtro (SSRF),
  // porque o `alvoSeguro` acima so' ve' o primeiro URL. Cada salto e' revalidado.
  const { resposta: res } = await seguirRedirectos(url);
  if (!res.ok) throw new Error(`legenda ${res.status}`);
  return toVtt(await res.text());
}

// Cache de legendas ja descarregadas (fileId -> VTT). O OpenSubtitles tem
// rate-limit por hora; quando o player pede varios tracks seguidos, sem cache
// arriscamos 500s em serie. Tamanho maximo simples (fifo).
const subCache = new Map();
const SUB_CACHE_MAX = 200;

export function cachedSubtitle(fileId) {
  return subCache.get(String(fileId)) ?? null;
}

function cacheSubtitle(fileId, vtt) {
  subCache.set(String(fileId), vtt);
  if (subCache.size > SUB_CACHE_MAX) {
    subCache.delete(subCache.keys().next().value);
  }
}

// Descarrega uma legenda do OpenSubtitles com cache e retry (rate-limit 429).
export async function getSubtitleVttCached(fileId) {
  const hit = cachedSubtitle(fileId);
  if (hit != null) return hit;
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const vtt = await getSubtitleVtt(fileId);
      cacheSubtitle(fileId, vtt);
      return vtt;
    } catch (err) {
      lastErr = err;
      if (err.message.includes("429")) {
        // rate-limit: espera e tenta de novo
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      break;
    }
  }
  throw lastErr;
}
