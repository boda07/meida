// Ficha de um titulo, episodios de uma temporada e "Se gostaste disto".
import { langsFrom, tmdbFetch } from "./base.js";
import { normalizarEquipaTmdb } from "./creditos.js";
import { getGenres } from "./generos.js";
import { lerIndiceTitulo, normalizeMedia, pickPoster } from "./normalizar.js";
import { bestTitle } from "./titulos.js";
import { tmdbList } from "./catalogo.js";

export async function getDetails(type, id, opts = {}) {
  if (type !== "movie" && type !== "tv") {
    throw new Error("type tem de ser 'movie' ou 'tv'");
  }
  const { overview, title } = langsFrom(opts);
  const titleShort = (title || "en-US").slice(0, 2); // "pt" | "en"
  // Em paralelo: sinopse (overview) + imagens localizadas, titulo localizado e ingles.
  let data, locData, enData, videosData;
  try {
    [data, locData, enData, videosData] = await Promise.all([
      tmdbFetch(
        `/${type}/${id}`,
        {
          append_to_response: "external_ids,credits,images",
          include_image_language: `${titleShort},en,null`,
        },
        overview
      ),
      title === overview ? Promise.resolve(null) : tmdbFetch(`/${type}/${id}`, {}, title),
      title !== "en-US" && overview !== "en-US"
        ? tmdbFetch(`/${type}/${id}`, {}, "en-US")
        : Promise.resolve(null),
      // Trailer em ingles (os trailers PT sao raros; o en-US cobre quase tudo).
      tmdbFetch(`/${type}/${id}/videos`, {}, "en-US").catch(() => ({ results: [] })),
    ]);
  } catch (err) {
    // TMDB em baixo e o pedido nao tinha cache: para series, detalhes via TVMaze
    // (procura por titulo+ano guardados no indice tvidx).
    if (type === "tv") {
      const idx = lerIndiceTitulo("tv", id);
      const { getTvDetailsByTitle } = await import("../tvmaze.js");
      const fb = await getTvDetailsByTitle(idx?.title, idx?.year);
      if (fb) return { ...fb, id: Number(id) };
    }
    throw err;
  }

  // Trailer (YouTube): prefere o trailer oficial; senao qualquer trailer.
  const trailerKey =
    (videosData.results || []).find(
      (v) => v.site === "YouTube" && v.type === "Trailer" && /official/i.test(v.name || "")
    )?.key ||
    (videosData.results || []).find((v) => v.site === "YouTube" && v.type === "Trailer")?.key ||
    null;
  const trailer = trailerKey ? `https://www.youtube.com/embed/${trailerKey}?autoplay=1` : null;

  const base = normalizeMedia({ ...data, media_type: type });
  // Cartaz no idioma escolhido (em PT prefere sem texto; ver pickPoster).
  const poster = pickPoster(data.images?.posters, titleShort);
  if (poster) base.poster = poster;
  // Titulo no idioma escolhido, com fallback para ingles quando nao ha traducao.
  const localized = locData || data;
  if (title === "en-US") {
    base.title = localized.title || localized.name || base.title;
  } else {
    const enTitle = enData
      ? enData.title || enData.name || ""
      : overview === "en-US"
      ? data.title || data.name || ""
      : "";
    base.title = bestTitle(localized, enTitle) || base.title;
  }
  const imdbId = data.external_ids?.imdb_id || null;
  // Generos no idioma escolhido para generos (pode diferir do das sinopses).
  // data.genres tem ids -> traduz pelo mapa do TMDB nesse idioma.
  const genreLang = opts.genreLang || opts.overviewLang;
  let genres = (data.genres || []).map((g) => g.name);
  try {
    const gl = await getGenres(type, genreLang);
    const byId = new Map(gl.map((g) => [g.id, g.name]));
    genres = (data.genres || []).map((g) => byId.get(g.id) || g.name);
  } catch {
    /* fica com os nomes do idioma das sinopses */
  }
  const cast = (data.credits?.cast || []).slice(0, 10).map((c) => ({
    id: c.id,
    name: c.name,
    character: c.character,
    profile: c.profile_path,
  }));
  const equipa = normalizarEquipaTmdb(data);

  let seasons = null;
  if (type === "tv") {
    seasons = (data.seasons || [])
      .filter((s) => s.season_number > 0)
      .map((s) => ({
        seasonNumber: s.season_number,
        name: s.name,
        episodeCount: s.episode_count,
      }));
  }

  return {
    ...base,
    imdbId,
    // Colecao a que o filme pertence ("Parte de X"): so' o essencial para a
    // ficha mostrar o link; a lista de filmes vive em `/api/collection`.
    collection: colecaoDe((locData || data).belongs_to_collection),
    trailer,
    genres,
    cast,
    crew: equipa.crew,
    directors: equipa.directors,
    creators: equipa.creators,
    writers: equipa.writers,
    studios: equipa.studios,
    runtime: data.runtime || (data.episode_run_time?.[0] ?? null),
    seasons,
    totalSeasons: type === "tv" ? data.number_of_seasons : null,
  };
}

export async function getSeason(id, seasonNumber, opts = {}) {
  const { overview } = langsFrom(opts);
  let data;
  try {
    data = await tmdbFetch(`/tv/${id}/season/${seasonNumber}`, {}, overview);
  } catch (err) {
    // TMDB em baixo: episodios da temporada via TVMaze (mesmo titulo do indice).
    const idx = lerIndiceTitulo("tv", id);
    const { getTvEpisodesByTitle } = await import("../tvmaze.js");
    const fb = await getTvEpisodesByTitle(idx?.title, idx?.year, seasonNumber);
    if (fb) return fb;
    throw err;
  }
  return (data.episodes || []).map((e) => ({
    episodeNumber: e.episode_number,
    name: e.name,
    overview: e.overview,
    still: e.still_path,
    runtime: e.runtime ?? null,
    airDate: e.air_date,
    rating: e.vote_average ? Math.round(e.vote_average * 10) / 10 : null,
  }));
}

// `belongs_to_collection` do TMDB -> o que a ficha precisa (ou null).
export function colecaoDe(c) {
  if (!c || !c.id) return null;
  return {
    id: Number(c.id),
    name: c.name || "",
    poster: c.poster_path || null,
  };
}

// Ficha de uma colecao: nome e sinopse no idioma escolhido, e os filmes que
// lhe pertencem (titulos localizados, com recurso ao ingles).
export async function getCollection(id, opts = {}) {
  const { overview, title } = langsFrom(opts);
  const path = `/collection/${id}`;
  const [base, titleData, enData] = await Promise.all([
    tmdbFetch(path, {}, overview),
    title === overview ? Promise.resolve(null) : tmdbFetch(path, {}, title),
    title === "en-US" ? Promise.resolve(null) : tmdbFetch(path, {}, "en-US"),
  ]);
  const loc = titleData || base;
  const en = enData || loc;
  const enTitles = new Map((en.parts || []).map((p) => [p.id, p.title || p.name || ""]));
  const locParts = new Map((loc.parts || []).map((p) => [p.id, p]));
  const parts = (base.parts || loc.parts || [])
    .filter((p) => p && (!p.media_type || p.media_type === "movie"))
    .map((p) => {
      const localizado = locParts.get(p.id) || p;
      const item = normalizeMedia({ ...p, media_type: "movie" });
      return {
        ...item,
        title: bestTitle(localizado, enTitles.get(p.id) || "") || item.title,
        poster: localizado.poster_path || p.poster_path || item.poster,
      };
    });
  return {
    id: base.id,
    name: loc.name || base.name || "",
    overview: base.overview || en.overview || "",
    poster: loc.poster_path || base.poster_path || null,
    backdrop: loc.backdrop_path || base.backdrop_path || null,
    parts,
  };
}

// "Se gostaste disto": titulos similares do TMDB (/movie/{id}/similar e
// /tv/{id}/similar), normalizados como os cards do catalogo.
export async function getSimilar(type, id, opts = {}) {
  if (type !== "movie" && type !== "tv") return [];
  const items = await tmdbList(`/${type}/${id}/similar`, {}, opts);
  return items.slice(0, 12);
}
