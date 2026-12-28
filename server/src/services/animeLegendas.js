// Legendas em portugues para anime no MegaPlay.
//
// O MegaPlay so' traz ingles. O caminho, best-effort:
//   1. o URL `/stream/ani/{anilist}/{ep}/{audio}` da' o id do AniList e o episodio;
//   2. a AniList da' o idMal, o titulo, o ano e o formato;
//   3. o TMDB (match por titulo/ano) da' o IMDb;
//   4. o OpenSubtitles da' as faixas PT-PT. Sem faixa europeia, fica sem
//      legenda: o PT-BR nao entra.
//
// Sem IMDb, procura-se por titulo+ano; o `year` e' o que evita o live-action
// homonimo. Falhar aqui nunca impede o video de tocar: o handler fica com as
// faixas do MegaPlay.
//
// A temporada vai como 1: a MegaPlay numera o episodio dentro da entrada do
// AniList, e a maioria das series esta' indexada assim no OpenSubtitles. Series
// com temporadas separadas podem nao encontrar a legenda — e' uma limitacao
// conhecida, nao um erro que deva partir o player.
import { findTmdbMatch, getExternalImdb } from "./tmdb.js";
import { tmdbFetch } from "./tmdb/base.js";
import {
  entradasOpenSubtitles,
  pesquisarPortugues,
  searchSubtitles,
  subtitlesEnabled,
} from "./subtitles.js";
import { log } from "./log.js";

const ANILIST_URL = "https://graphql.anilist.co";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const infoCache = new Map();

// `/stream/ani/{anilist}/{ep}/{audio}` ou `/stream/mal/{mal}/{ep}/{audio}`.
// `/s-2/` e' o Anikoto e nao tem id do AniList; nao da' para mapear.
export function parseEmbedMegaplay(embedUrl) {
  if (typeof embedUrl !== "string" || !embedUrl) return null;
  let u;
  try {
    u = new URL(embedUrl);
  } catch {
    return null;
  }
  if (u.origin !== "https://megaplay.buzz") return null;
  const m = /^\/stream\/(ani|mal|s-2)\/(\d+)\/(\d+)\//.exec(u.pathname);
  if (!m) return null;
  return { tipo: m[1], id: Number(m[2]), episode: Number(m[3]) };
}

export function imdbValido(valor) {
  return /^tt\d{5,9}$/i.test(String(valor || "").trim());
}

function normalizarImdb(valor) {
  const m = /tt\d{5,9}/i.exec(String(valor || ""));
  return m ? m[0].toLowerCase() : null;
}

// "Attack on Titan Season 2" -> 2; "Haikyu!! Second Season" -> 2. O TMDB
// ajuda com arcos sem numero ("Entertainment District Arc"), mas o titulo da'
// uma resposta quando o TMDB falha.
const NUMERAIS = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
};

export function temporadaDoTitulo(titulo) {
  const t = String(titulo || "");
  let m = /\bseason\s+(\d{1,2})\b/i.exec(t);
  if (m) return Number(m[1]);
  m = /\b(\d{1,2})(?:st|nd|rd|th)\s+season\b/i.exec(t);
  if (m) return Number(m[1]);
  m = /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+season\b/i.exec(t);
  return m ? NUMERAIS[m[1].toLowerCase()] : null;
}

// Uma "Parte 2" tem numeracao propria no MegaPlay, mas o OpenSubtitles conta
// os episodios seguidos dentro da temporada. Sem um offset seguro, mais vale
// nao inventar a legenda errada.
export function parteDoTitulo(titulo) {
  const m = /\b(?:part|cour)\s*(\d{1,2})\b/i.exec(String(titulo || ""));
  return m ? Number(m[1]) : null;
}

function chaveTitulo(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function contemNome(alvo, nome) {
  const re = new RegExp(`(^| )${nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`);
  return re.test(alvo);
}

export function escolherTemporada(seasons, titulo) {
  const alvo = chaveTitulo(titulo);
  if (!alvo) return null;
  const achados = (seasons || [])
    .filter((s) => s && Number(s.season_number) > 0 && s.name)
    .map((s) => ({ numero: Number(s.season_number), nome: chaveTitulo(s.name) }))
    .filter((s) => s.nome.length >= 3 && contemNome(alvo, s.nome))
    .sort((a, b) => b.nome.length - a.nome.length);
  return achados[0]?.numero || null;
}

async function temporadaDoTmdb(match, titulo) {
  if (!match || match.mediaType !== "tv") return null;
  try {
    const tv = await tmdbFetch(`/tv/${match.tmdbId}`, {}, "en-US");
    return escolherTemporada(tv?.seasons, titulo);
  } catch (e) {
    log.warn("anime-legendas", `TMDB temporadas falhou: ${e.message}`);
    return null;
  }
}

async function anilistDoEmbed({ tipo, id }) {
  if (tipo !== "ani" && tipo !== "mal") return null;
  const campo = tipo === "mal" ? "idMal" : "id";
  const query = `query($v:Int){Media(type:ANIME,${campo}:$v){id idMal format title{romaji english} startDate{year}}}`;
  const res = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query, variables: { v: id } }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
  const j = await res.json();
  const m = j?.data?.Media;
  if (!m) return null;
  return {
    idMal: m.idMal || null,
    formato: m.format || "",
    titulo: m.title?.english || m.title?.romaji || "",
    ano: m.startDate?.year || null,
  };
}

// Metadados do anime, com cache. O `imdb` do cliente (quando existe) evita o
// match no TMDB; a AniList continua a ser precisa para o formato e o titulo.
export async function infoDoEmbed(meta, imdb) {
  if (!meta) return null;
  const chave = `${meta.tipo}:${meta.id}`;
  const guardado = infoCache.get(chave);
  if (guardado && guardado.ate > Date.now()) {
    if (!guardado.info.imdb && imdbValido(imdb)) {
      guardado.info.imdb = normalizarImdb(imdb);
    }
    return guardado.info;
  }

  let info;
  try {
    info = await anilistDoEmbed(meta);
  } catch (e) {
    log.warn("anime-legendas", `AniList falhou: ${e.message}`);
  }
  info = info || {};
  info.imdb = normalizarImdb(imdb);
  info.parte = parteDoTitulo(info.titulo);

  if (info.titulo) {
    try {
      const match = await findTmdbMatch(info.titulo, info.ano, info.formato === "MOVIE");
      if (match) {
        if (!info.imdb) {
          info.imdb = await getExternalImdb(match.mediaType, match.tmdbId);
        }
        if (match.mediaType === "tv") {
          info.temporada = await temporadaDoTmdb(match, info.titulo);
        }
      }
    } catch (e) {
      log.warn("anime-legendas", `TMDB falhou: ${e.message}`);
    }
  }
  if (!info.temporada) info.temporada = temporadaDoTitulo(info.titulo);

  if (info.titulo || info.imdb) {
    infoCache.set(chave, { info, ate: Date.now() + CACHE_TTL_MS });
  }
  return info;
}

// Procura um idioma nas legendas do anime. `buscar` recebe os mesmos
// parametros do OpenSubtitles e devolve a lista crua.
async function procurarLegendasAnime({ embedUrl, imdb } = {}, buscar) {
  if (!subtitlesEnabled()) return [];
  const meta = parseEmbedMegaplay(embedUrl);
  if (!meta || !meta.episode) return [];

  let info = null;
  try {
    info = await infoDoEmbed(meta, imdb);
  } catch (e) {
    log.warn("anime-legendas", `metadados falharam: ${e.message}`);
  }

  const ehFilme = info?.formato === "MOVIE";
  // Parte 2+ tem numeracao propria no MegaPlay: sem offset seguro, nao se
  // arrisca a legenda da parte 1.
  if (!ehFilme && Number(info?.parte) > 1) return [];
  const season = ehFilme ? undefined : info?.temporada || 1;
  const episode = ehFilme ? undefined : meta.episode;
  let lista = [];

  try {
    if (info?.imdb) {
      lista = await buscar({
        imdb: info.imdb,
        season,
        episode,
        timeoutMs: 6000,
      });
    }
    if (!lista.length && info?.titulo) {
      lista = await buscar({
        query: info.titulo,
        year: info.ano,
        season,
        episode,
        timeoutMs: 6000,
      });
    }
    if (!lista.length && !info?.imdb && imdbValido(imdb)) {
      // Sem metadados da AniList, mas o cliente deu o IMDb: assume serie.
      lista = await buscar({
        imdb,
        season: 1,
        episode: meta.episode,
        timeoutMs: 6000,
      });
    }
  } catch (e) {
    log.warn("anime-legendas", `OpenSubtitles falhou: ${e.message}`);
  }

  return entradasOpenSubtitles(lista).slice(0, 3);
}

// PT-PT: uma faixa do Brasil nao serve de recurso.
export async function legendasPtAnime(opts = {}) {
  return procurarLegendasAnime(opts, (o) => pesquisarPortugues(o));
}

// Ingles: usado quando o MegaPlay nao traz nenhuma faixa (ele so' traz EN).
export async function legendasEnAnime(opts = {}) {
  return procurarLegendasAnime(opts, (o) => searchSubtitles({ ...o, languages: "en" }));
}
