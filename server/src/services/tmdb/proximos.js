// O proximo episodio de uma serie, para o calendario de estreias.
//
// O TMDB da' a DATA (`air_date`), mas nao a hora. O `dateOnly` diz isso ao
// cliente: a data nao pode ser tratada como um instante UTC, senao em fusos a
// oeste o episodio muda de dia.
import { cacheGetTtl, cacheSet } from "../cache.js";
import { langsFrom, tmdbFetch } from "./base.js";

// Seis horas: o proximo episodio muda no maximo uma vez por dia. O valor fica
// em disco (cache.js), para o servidor acordar e nao repetir o pedido ao TMDB.
const TTL = 6 * 60 * 60 * 1000;

/** Converte a resposta do TMDB no formato do calendario. Puro. */
export function proximoDoTmdb(data) {
  const n = data?.next_episode_to_air;
  const dataEp = String(n?.air_date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataEp)) return null;
  const season = Number(n.season_number);
  const episode = Number(n.episode_number);
  return {
    season: Number.isInteger(season) ? season : null,
    episode: Number.isInteger(episode) ? episode : null,
    episodeTitle: n.name || null,
    date: dataEp,
    // Meio-dia UTC: so' serve para ordenar. O cliente usa `date` e `dateOnly`.
    at: `${dataEp}T12:00:00.000Z`,
    dateOnly: true,
  };
}

export async function getNextEpisode(id, overviewLang) {
  const { overview } = langsFrom({ overviewLang });
  const key = `nextair:tv:${id}:${overview}`;
  const hit = cacheGetTtl(key, TTL);
  if (hit.found) return hit.value;

  let out = null;
  try {
    out = proximoDoTmdb(await tmdbFetch(`/tv/${id}`, {}, overview));
  } catch {
    // Uma serie que falha nao pode esconder as outras. O null fica em cache
    // para nao bater no TMDB a cada abertura da pagina.
  }
  cacheSet(key, out);
  return out;
}
