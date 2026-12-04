// Catalogo, filtros e recomendacoes de manga/manhwa/manhua via Jikan (API publica
// do MyAnimeList, sem chave). Tal como o anime, o manga e 100% MAL: poster,
// titulo, sinopse e generos vem do MAL. A app nao tem leitor — os cartoes abrem a
// pagina do MAL (para ler/adicionar a lista).
import { jikanFetch, sleep } from "./jikan.js";
import { getGenreVocab } from "./tmdb.js";

function mangaYear(m) {
  if (m.published?.prop?.from?.year) return m.published.prop.from.year;
  if (m.published?.from) return new Date(m.published.from).getFullYear();
  return "";
}

// Normaliza um manga para o formato dos cartoes (poster e URL completo).
export function normalizeManga(m) {
  if (!m?.mal_id) return null;
  const title = m.title_english || m.title || m.title_japanese || "";
  const genres = [
    ...(m.genres || []),
    ...(m.themes || []),
    ...(m.demographics || []),
  ].map((g) => g.name);
  return {
    id: m.mal_id,
    type: "manga",
    title,
    overview: m.synopsis || "",
    poster: m.images?.jpg?.large_image_url || m.images?.jpg?.image_url || null,
    year: String(mangaYear(m) || ""),
    rating: m.score ? Math.round(m.score * 10) / 10 : null,
    chapters: m.chapters || null,
    status: m.status || "", // "Finished" | "Publishing" | "On Hiatus" | ...
    mediaType: m.type || "", // "Manga" | "Manhwa" | "Manhua" | "Novel" | ...
    url: m.url || null, // pagina do MAL (a app abre no browser)
    members: m.members || 0, // para reordenar quando juntamos varios tipos
    genres,
  };
}

// Tipos do MAL (na lista do utilizador vem em snake_case) -> rotulo bonito.
const MAL_TYPE_LABEL = {
  manga: "Manga",
  manhwa: "Manhwa",
  manhua: "Manhua",
  novel: "Novel",
  light_novel: "Light Novel",
  one_shot: "One-shot",
  doujinshi: "Doujinshi",
};

// Estado de publicacao do MAL (snake_case) -> mesmo rotulo que o Jikan usa nos
// cartoes (ver STATUS_PT em MangaCard).
const MAL_STATUS_LABEL = {
  finished: "Finished",
  currently_publishing: "Publishing",
  on_hiatus: "On Hiatus",
  discontinued: "Discontinued",
  not_yet_published: "Not yet published",
};

// Normaliza um no da lista do MAL (formato diferente do Jikan) para cartao. Sem
// sinopse/ano (a lista nao os traz); o URL aponta para a pagina do manga no MAL.
export function normalizeMalManga(node) {
  if (!node?.id) return null;
  return {
    id: node.id,
    type: "manga",
    title: node.alternative_titles?.en || node.title || "",
    overview: "",
    poster: node.main_picture?.large || node.main_picture?.medium || null,
    year: "",
    rating: node.mean ? Math.round(node.mean * 10) / 10 : null,
    chapters: node.num_chapters || null,
    status: MAL_STATUS_LABEL[node.status] || "",
    mediaType: MAL_TYPE_LABEL[node.media_type] || node.media_type || "",
    url: `https://myanimelist.net/manga/${node.id}`,
    members: 0,
    genres: (node.genres || []).map((g) => g.name),
  };
}

// O mediaType (texto do Jikan) corresponde a algum dos tipos pedidos? "novel"
// abrange "Novel" e "Light Novel".
function typeMatches(mediaType, types) {
  if (!types.length) return true;
  const mt = String(mediaType || "").toLowerCase();
  return types.some((t) => (t === "novel" ? mt.includes("novel") : mt === t || mt.includes(t)));
}

// Id de estado (igual ao parametro do Jikan) -> texto do campo `status` que o
// Jikan devolve em cada item. Usado para filtrar localmente quando ha varios
// estados (o Jikan so aceita 1 estado por pedido).
const STATUS_TEXT = {
  complete: "finished",
  publishing: "publishing",
  hiatus: "on hiatus",
  discontinued: "discontinued",
  upcoming: "not yet published",
};
function statusMatches(itemStatus, statuses) {
  if (!statuses.length) return true;
  const st = String(itemStatus || "").toLowerCase();
  return statuses.some((s) => STATUS_TEXT[s] && st.includes(STATUS_TEXT[s]));
}

// Comparador para ordenar (criterio + direcao), com a nota em falta sempre no fim.
function comparator(order, dir) {
  const mul = dir === "asc" ? -1 : 1; // base = descendente
  if (order === "score") {
    return (a, b) => {
      if (a.rating == null && b.rating == null) return 0;
      if (a.rating == null) return 1;
      if (b.rating == null) return -1;
      return (b.rating - a.rating) * mul;
    };
  }
  if (order === "start_date") {
    return (a, b) => ((Number(b.year) || 0) - (Number(a.year) || 0)) * mul;
  }
  return (a, b) => ((b.members || 0) - (a.members || 0)) * mul; // popularidade
}

// Remove duplicados por id.
function dedupe(items) {
  const seen = new Set();
  return items.filter((i) => (seen.has(i.id) ? false : seen.add(i.id)));
}

// --- Traducao de generos (reaproveita o vocabulario do TMDB+MAL) ---
async function genreVocab(opts) {
  try {
    return await getGenreVocab(opts.genreLang || opts.overviewLang);
  } catch {
    return null;
  }
}
const tr = (vocab, name) => (vocab ? vocab.get(String(name).toLowerCase()) || name : name);

export async function withTranslatedGenres(items, opts) {
  const vocab = await genreVocab(opts);
  if (!vocab) return items;
  return items.map((it) => ({ ...it, genres: (it.genres || []).map((n) => tr(vocab, n)) }));
}

async function translateNames(names, opts) {
  const vocab = await genreVocab(opts);
  return names.map((n) => tr(vocab, n));
}

// Lista de generos + temas de manga (Jikan), em ingles (a rota traduz).
let mangaGenresCache = null;
export async function getMangaGenresRaw() {
  if (mangaGenresCache) return mangaGenresCache;
  // allSettled: se um dos dois endpoints falhar (ex.: 504 no "themes"),
  // usa o que tiver funcionado em vez de deitar tudo fora.
  const results = await Promise.allSettled([
    jikanFetch(`/genres/manga`),
    jikanFetch(`/genres/manga?filter=themes`),
  ]);
  const seen = new Set();
  const list = [];
  for (const r of results) {
    if (r.status !== "fulfilled" || !r.value?.data) continue;
    for (const x of r.value.data) {
      if (seen.has(x.mal_id)) continue;
      seen.add(x.mal_id);
      list.push({ id: x.mal_id, name: x.name });
    }
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return mangaGenresCache || [];
  mangaGenresCache = list;
  return list;
}

// Mapa nome(ingles, minusculas) -> id do genero (para recomendar a partir dos
// nomes de genero que vem na lista do MAL).
async function mangaGenreNameToId() {
  const list = await getMangaGenresRaw();
  const map = new Map();
  for (const g of list) map.set(g.name.toLowerCase(), g.id);
  return map;
}

// Grelha filtravel de manga. types: lista (manhwa|manhua|manga|novel|...); vazio =
// todos. status: complete|publishing|hiatus|... Generos a incluir = AND (igual ao
// MAL), excluir via genres_exclude. excludeIds: Set de ids a esconder (ex.: o que
// ja esta na lista do utilizador). O Jikan so aceita 1 tipo por pedido, por isso
// com varios tipos fazemos um pedido por tipo e juntamos (reordenando).
export async function discoverManga(
  {
    types = [],
    genres = [],
    exclude = [],
    statuses = [],
    sort = "popularity",
    dir = "desc",
    page = 1,
    excludeIds = null,
  },
  opts = {}
) {
  const order =
    { popularity: "members", rating: "score", recent: "start_date", chapters: "chapters" }[sort] ||
    "members";
  // Ordenar por nota: o Jikan com score asc devolve montes de titulos sem nota
  // (tratados como 0). Por isso pedimos sempre os mais bem avaliados (desc),
  // descartamos os sem nota e aplicamos a direcao do utilizador localmente.
  const ratingSort = sort === "rating";
  const jikanDir = ratingSort ? "desc" : dir === "asc" ? "asc" : "desc";
  // O Jikan so aceita 1 estado por pedido: com 1 estado filtramos no Jikan; com
  // varios pedimos sem estado e filtramos localmente (campo `status` de cada item).
  const singleStatus = statuses.length === 1 ? statuses[0] : "";
  const buildParams = (type) => {
    const params = new URLSearchParams({
      page: String(Math.max(1, Number(page) || 1)),
      limit: "24",
      order_by: order,
      sort: jikanDir,
    });
    if (!opts.adult) params.set("sfw", "true");
    if (type) params.set("type", type);
    if (singleStatus) params.set("status", singleStatus);
    if (genres.length) params.set("genres", genres.join(","));
    if (exclude.length) params.set("genres_exclude", exclude.join(","));
    return params;
  };

  // Tecto de 6: o Jikan so' aceita um tipo por pedido e entre eles ha' 400 ms
  // de espera. Sem isto, `?types=a,b,c,...` com centenas de entradas prendia o
  // servidor num laco que so' acabava quando os pedidos acabassem.
  const typeList = types.length ? types.slice(0, 6) : [""];
  const all = [];
  let hasMore = false;
  for (let i = 0; i < typeList.length; i++) {
    if (i > 0) await sleep(400); // respeita o rate limit do Jikan
    try {
      const d = await jikanFetch(`/manga?${buildParams(typeList[i])}`);
      all.push(...(d.data || []).map(normalizeManga).filter(Boolean));
      if (d?.pagination?.has_next_page) hasMore = true;
    } catch {
      /* ignora este tipo */
    }
  }

  let items = dedupe(all);
  if (excludeIds && excludeIds.size) items = items.filter((it) => !excludeIds.has(Number(it.id)));
  // Varios estados: o Jikan nao filtrou -> filtra aqui.
  if (statuses.length > 1) items = items.filter((it) => statusMatches(it.status, statuses));

  if (ratingSort) {
    // Sem nota fora; depois ordena pela direcao escolhida (nota crescente/decrescente).
    items = items.filter((it) => it.rating != null);
    items.sort(comparator("score", dir));
  } else if (typeList.length > 1) {
    // Com varios tipos a juncao quebra a ordem global -> reordena pelo criterio.
    items.sort(comparator(order, dir));
  }

  items = await withTranslatedGenres(items, opts);
  return { items, page: Number(page) || 1, hasMore };
}

// Recomenda manga com base nas tags mais lidas do utilizador. `readList` sao as
// entradas que refletem o gosto ({ id, status, genres:[nomes] }). Conta a
// frequencia dos generos (terminados contam a dobrar), procura no Jikan pelos
// generos mais lidos e ordena pela sobreposicao com o gosto. excludeIds esconde o
// que ja esta na lista (e o que ja foi mostrado); types (varios) filtra o tipo.
// seenCount = quantas recomendacoes ja foram mostradas: quanto mais, mais paginas
// procuramos (para "Mais recomendacoes" trazer titulos novos, nao os mesmos).
export async function recommendManga(
  readList,
  { types = [], statuses = [], excludeIds = null, seenCount = 0, limit = 24 },
  opts = {}
) {
  const counts = new Map();
  for (const it of readList) {
    const weight = it.status === "completed" ? 2 : 1;
    for (const name of it.genres || []) {
      const k = String(name).toLowerCase();
      counts.set(k, (counts.get(k) || 0) + weight);
    }
  }

  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const nameToId = await mangaGenreNameToId();
  const topIds = [];
  const topNames = [];
  for (const name of ranked) {
    const id = nameToId.get(name);
    if (id && !topIds.includes(id)) {
      topIds.push(id);
      topNames.push(name);
    }
    if (topIds.length >= 4) break;
  }
  if (!topIds.length) return { topGenres: [], items: [], hasMore: false };

  // Um pedido por genero do topo (mais variedade que cruzar tudo num so). Sem
  // filtro de tipo no Jikan (filtramos localmente, para suportar varios tipos).
  // Quanto mais ja foi mostrado, mais paginas procuramos (cap a 4).
  const pagesPerGenre = Math.min(4, 1 + Math.floor(seenCount / 48));
  const pool = new Map();
  for (const gid of topIds) {
    for (let p = 1; p <= pagesPerGenre; p++) {
      const params = new URLSearchParams({
        limit: "25",
        order_by: "members",
        sort: "desc",
        genres: String(gid),
        page: String(p),
      });
      if (!opts.adult) params.set("sfw", "true");
      try {
        const d = await jikanFetch(`/manga?${params}`);
        for (const m of d.data || []) {
          const n = normalizeManga(m);
          if (!n) continue;
          const id = Number(n.id);
          if (excludeIds && excludeIds.has(id)) continue;
          if (!typeMatches(n.mediaType, types)) continue;
          if (!statusMatches(n.status, statuses)) continue;
          if (!pool.has(id)) pool.set(id, n);
        }
      } catch {
        /* ignora esta pagina/genero */
      }
      await sleep(350); // respeita o rate limit do Jikan
    }
  }

  const topSet = new Set(topNames);
  const rankedPool = [...pool.values()]
    .map((n) => ({
      n,
      overlap: (n.genres || []).filter((g) => topSet.has(String(g).toLowerCase())).length,
      score: n.rating || 0,
    }))
    .sort((a, b) => b.overlap - a.overlap || b.score - a.score)
    .map((x) => x.n);

  let items = rankedPool.slice(0, limit);
  const hasMore = rankedPool.length > limit;
  items = await withTranslatedGenres(items, opts);
  const topGenres = await translateNames(topNames, opts);
  return { topGenres, items, hasMore };
}
