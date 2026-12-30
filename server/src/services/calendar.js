// Calendario de estreias: o proximo episodio das series e animes que a pessoa
// esta' a ver ou tem na lista.
//
// Nao ha tabela nem cron. A lista monta-se quando a pessoa abre `/calendar`:
// o TMDB da' uma serie de cada vez e o AniList da' os animes em lote. Cada
// resposta fica em cache (6 h), por isso o ecra seguinte e' barato e o servidor
// pode hibernar sem perder o que ja' sabe.
import { listLibrary, listProgress } from "../store.js";
import { getNextAiringEpisodes } from "./anilist.js";
import { pMap } from "./net.js";
import { getNextEpisode } from "./tmdb/proximos.js";

// Um teto para a primeira abertura nao fazer 200 pedidos ao TMDB. As series que
// se estao a ver entram primeiro; a watchlist preenche o resto.
export const LIMITE_CANDIDATOS = 40;

/**
 * Escolhe os titulos que podem ter estreia: os que a pessoa esta' a ver, a
 * watchlist, os que ja' acabou (o progresso fica `finished` quando acaba o
 * ultimo episodio disponivel) e os que tem na biblioteca como vistos.
 *
 * `finished` no progresso NAO quer dizer que a serie acabou: e' "acabei o que
 * ja' saiu". Uma serie a espera da proxima temporada ou do episodio da semana
 * seguinte fica assim — exclui-la deixava o calendario vazio para quem esta'
 * em dia com as series. O TMDB/AniList decidem se ha' mesmo estreia.
 *
 * Um titulo abandonado (`status: "dropped"`) fica de fora mesmo que o progresso
 * ainda diga "watching": o estado da biblioteca e' a decisao da pessoa.
 * Devolve cada titulo uma vez, por prioridade: a ver > watchlist > acabados >
 * vistos na biblioteca.
 */
export function candidatosDe(progress = [], library = []) {
  const libPorChave = new Map(
    (library || []).map((l) => [`${l.type}:${l.tmdbId}`, l])
  );
  const mapa = new Map();

  function juntar(type, id, title, poster) {
    const chave = `${type}:${id}`;
    if (mapa.has(chave)) return;
    mapa.set(chave, { type, tmdbId: id, title: title || null, poster: poster || null });
  }

  const progresso = (filtro) => {
    for (const p of progress || []) {
      if (p.type !== "tv" && p.type !== "anime") continue;
      if (!filtro(p)) continue;
      const id = Number(p.tmdbId);
      if (!Number.isInteger(id) || id <= 0) continue;
      const lib = libPorChave.get(`${p.type}:${id}`);
      if (lib?.status === "dropped") continue;
      juntar(p.type, id, p.title || lib?.title, p.poster || lib?.poster);
    }
  };

  const biblioteca = (filtro) => {
    for (const l of library || []) {
      if (l.type !== "tv" && l.type !== "anime") continue;
      if (!filtro(l)) continue;
      if (l.status === "dropped") continue;
      const id = Number(l.tmdbId);
      if (!Number.isInteger(id) || id <= 0) continue;
      juntar(l.type, id, l.title, l.poster);
    }
  };

  progresso((p) => (p.status ?? "watching") === "watching");
  biblioteca((l) => Boolean(l.watchlist));
  progresso((p) => p.status === "finished");
  biblioteca((l) => Boolean(l.watched));

  return [...mapa.values()].slice(0, LIMITE_CANDIDATOS);
}

function momento(it) {
  if (it.dateOnly) return new Date(`${it.date}T00:00:00.000Z`).getTime();
  const t = new Date(it.at).getTime();
  return Number.isFinite(t) ? t : Infinity;
}

/** Junta candidatos + proximos episodios, sem os que nao tem data. Puro. */
export function montarItens(candidatos, proximosTv = new Map(), proximosAnime = new Map()) {
  const itens = [];
  for (const c of candidatos || []) {
    const proximo =
      c.type === "tv"
        ? proximosTv.get(c.tmdbId)
        : proximosAnime.get(c.tmdbId);
    if (!proximo) continue;
    itens.push({
      type: c.type,
      tmdbId: c.tmdbId,
      title: c.title,
      poster: c.poster,
      season: proximo.season ?? null,
      episode: proximo.episode ?? null,
      episodeTitle: proximo.episodeTitle ?? null,
      date: proximo.dateOnly ? proximo.date : null,
      at: proximo.at ?? null,
      dateOnly: Boolean(proximo.dateOnly),
      source: c.type === "tv" ? "tmdb" : "anilist",
    });
  }
  return itens.sort((a, b) => momento(a) - momento(b));
}

export async function getCalendar(userId, { overviewLang } = {}) {
  const candidatos = candidatosDe(listProgress(userId), listLibrary(userId));
  const series = candidatos.filter((c) => c.type === "tv");
  const animes = candidatos.filter((c) => c.type === "anime");

  const proximosTv = new Map();
  // Seis de cada vez: o TMDB nao tem um endpoint de "proximo episodio" em lote.
  await pMap(series, 6, async (c) => {
    try {
      const p = await getNextEpisode(c.tmdbId, overviewLang);
      if (p) proximosTv.set(c.tmdbId, p);
    } catch {
      /* uma serie falhada nao pode esconder as outras */
    }
  });

  let proximosAnime = new Map();
  try {
    proximosAnime = await getNextAiringEpisodes(animes.map((c) => c.tmdbId));
  } catch {
    // O AniList em baixo deixa o calendario so' com as series, em vez de falhar.
  }

  return {
    items: montarItens(candidatos, proximosTv, proximosAnime),
    updatedAt: new Date().toISOString(),
  };
}
