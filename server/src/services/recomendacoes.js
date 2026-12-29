// "Podias gostar": sugestoes de filmes, series e anime a partir dos generos dos
// titulos com notas altas da biblioteca.
//
// A regra pura vive em `gostos.js`. Aqui liga-se ao TMDB (`/discover`), ao
// Jikan (`/anime`) e ao mapa nome de genero -> id: a biblioteca guarda NOMES
// (traduzidos) e as APIs de descoberta querem ids.
import { discover, getGenreIds, ANIME_GENRES_PT } from "./tmdb.js";
import { discoverAnime, getAnimeGenres } from "./jikan.js";
import { log } from "./log.js";
import {
  LIMITE,
  MAX_GENEROS,
  chavesDaBiblioteca,
  idsDeGeneros,
  intercalar,
  mapaDeGenerosAnime,
  perfilDeGostos,
} from "./gostos.js";

// Cada tipo le no maximo duas paginas de 20/24 resultados; chega para encher a
// linha mesmo quando a biblioteca ja' tem alguns dos primeiros.
const PAGINAS_MAX = 2;

async function mapaDeAnime() {
  return mapaDeGenerosAnime(await getAnimeGenres(), ANIME_GENRES_PT);
}

async function candidatosDoTipo(tipo, pesos, chaves, opts) {
  if (!pesos?.length) return [];
  const mapa =
    tipo === "anime"
      ? await mapaDeAnime()
      : await getGenreIds(tipo, opts.genreLang || opts.overviewLang);
  const ids = idsDeGeneros(pesos, mapa, MAX_GENEROS);
  if (!ids.length) return [];

  const buscarPagina = (generos, page) =>
    tipo === "anime"
      ? discoverAnime({ genres: generos, sort: "rating", dir: "desc", page }, opts)
      : discover({ type: tipo, genres: generos, sort: "rating", dir: "desc", page }, opts);

  const recolher = async (generos) => {
    const itens = [];
    const vistos = new Set();
    let hasMore = true;
    for (let page = 1; page <= PAGINAS_MAX && hasMore && itens.length < LIMITE; page++) {
      const r = await buscarPagina(generos, page);
      const lista = r?.items || [];
      for (const it of lista) {
        if (!it || it.id == null) continue;
        const chave = `${tipo}:${it.id}`;
        if (vistos.has(chave) || chaves.has(chave)) continue;
        vistos.add(chave);
        itens.push(it);
      }
      hasMore = Boolean(r?.hasMore);
      if (!lista.length) break;
    }
    return itens;
  };

  // Os dois generos mais fortes sao cruzados (E). Se esse cruzamento nao der
  // nada, tenta so' o primeiro: um par raro nao pode deixar a linha vazia.
  let lista = await recolher(ids);
  if (!lista.length && ids.length > 1) lista = await recolher(ids.slice(0, 1));
  return lista;
}

/**
 * Sugestoes para a biblioteca de uma pessoa.
 *
 * Devolve ate' LIMITE titulos que NAO estao na biblioteca (nem na watchlist),
 * alternando filmes, series e anime. Sem notas altas suficientes devolve [].
 * Se uma fonte falhar, as outras continuam (a linha mostra o que houver).
 */
export async function sugestoesParaBiblioteca(itens, opts = {}) {
  const perfil = perfilDeGostos(itens);
  if (!perfil) return [];
  const chaves = chavesDaBiblioteca(itens);
  const tipos = ["movie", "tv", "anime"];
  const resultados = await Promise.allSettled(
    tipos.map((tipo) => candidatosDoTipo(tipo, perfil.pesos[tipo], chaves, opts))
  );
  const listas = resultados.map((r, i) => {
    if (r.status === "fulfilled") return r.value;
    log.warn("recomendacoes", `descoberta de ${tipos[i]} falhou`, {
      error: String(r.reason?.message || r.reason),
    });
    return [];
  });
  return intercalar(listas, LIMITE);
}
