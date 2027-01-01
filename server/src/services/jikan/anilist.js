// AniList (GraphQL): o fallback do Jikan e a fonte do banner e do id que os
// providers de anime usam.
//
// **O id do AniList de um anime NAO MUDA.** Por isso vai para o cache em DISCO:
// antes so' vivia em memoria, e perdia-se a cada reinicio do servidor. Medido em
// 2026-10-21, com a AniList globalmente desligada (HTTP 403, "temporarily
// disabled due to severe stability issues"): o `anilistId` vinha `null`, e como
// **todos** os providers de anime precisam desse id, o anime ficava sem fontes
// nenhuma — nem com o cache em memoria, porque um servidor recem-arrancado nao
// tem nada.
import { getGenreVocab } from "../tmdb.js";
import { findAnimeLogoMatch } from "../tmdb/pesquisa.js";
import { cacheGet, cacheGetTtl, cacheSet } from "../cache.js";
import { isOnline, netFetch } from "../net.js";
import { log } from "../log.js";
import { sleep } from "./fetch.js";
import { dedupe, isRomaji, normalizeAnilistAnime } from "./normalizar.js";

const ANILIST_URL = "https://graphql.anilist.co";

const LIMITE_VOZES = 10;
const LIMITE_REALIZADORES = 4;
const LIMITE_ARGUMENTISTAS = 6;
const LIMITE_ESTUDIOS = 4;

function nomeDe(node) {
  return String(
    node?.name?.full ||
      [node?.name?.first, node?.name?.last].filter(Boolean).join(" ") ||
      ""
  ).trim();
}

function imagemDe(node) {
  return node?.image?.large || node?.image?.medium || null;
}

// Realizador de verdade: Director, Episode Director, Assistant Director, etc.
// Ficam de fora cargos tecnicos que tambem tem "Director" no nome.
export function eRealizadorAnilist(role) {
  const r = String(role || "").trim();
  if (!/\bdirector\b/i.test(r)) return false;
  if (/\bart\s+director\b/i.test(r)) return false;
  if (/\b(director\s+of\s+photography|photography\s+director)\b/i.test(r)) return false;
  if (/\banimation\s+director\b/i.test(r)) return false;
  return true;
}

// A cache antiga pode ter realizadores filtrados pela regra anterior; ao ler
// como recurso, volta a aplicar a regra nova.
function limparRealizadoresCache(lista) {
  return Array.isArray(lista)
    ? lista.filter((p) => p?.name && eRealizadorAnilist(p?.role))
    : [];
}

/**
 * Converte o `staff`, `studios` e `characters`/`voiceActors` do AniList no que
 * a ficha mostra.
 *
 * `crew` e' a equipa tecnica completa (staff), com a primeira ocupacao de cada
 * pessoa. `cast` e' o elenco de vozes real: um cartao por personagem, com o
 * voice actor principal (japones quando existe; senao o primeiro que a AniList
 * devolver). `directors`, `writers` e `studios` continuam separados. Puro, para
 * poder ser testado sem rede.
 */
export function normalizarCreditosAnilist(media) {
  const crew = [];
  const directors = [];
  const writers = [];
  const vistosEquipa = new Set();
  const vistosRealizadores = new Set();
  const vistosArgumentistas = new Set();

  for (const edge of media?.staff?.edges || []) {
    const node = edge?.node;
    const nome = nomeDe(node);
    if (!nome) continue;
    const chave = node?.id ?? nome;
    const role = String(edge?.role || "").trim();
    const profile = imagemDe(node);

    if (!vistosEquipa.has(chave)) {
      vistosEquipa.add(chave);
      crew.push({ id: node?.id ?? null, name: nome, role: role || null, profile });
    }
    if (
      eRealizadorAnilist(role) &&
      !vistosRealizadores.has(chave) &&
      directors.length < LIMITE_REALIZADORES
    ) {
      vistosRealizadores.add(chave);
      directors.push({ id: node?.id ?? null, name: nome, role, profile });
    }
    if (
      /\b(original creator|original story|series composition|screenplay|script|writer|story)\b/i.test(role) &&
      !/supervisor/i.test(role) &&
      !vistosArgumentistas.has(chave) &&
      writers.length < LIMITE_ARGUMENTISTAS
    ) {
      vistosArgumentistas.add(chave);
      writers.push({ id: node?.id ?? null, name: nome, role, profile });
    }
  }

  const cast = [];
  const vistosPersonagens = new Set();
  for (const edge of media?.characters?.edges || []) {
    const node = edge?.node;
    const personagem = nomeDe(node);
    if (!personagem) continue;
    const chave = node?.id ?? personagem;
    if (vistosPersonagens.has(chave)) continue;
    const vozes = Array.isArray(edge?.voiceActors) ? edge.voiceActors : [];
    const voz =
      vozes.find((v) => v?.languageV2 === "Japanese" && nomeDe(v)) ||
      vozes.find((v) => nomeDe(v));
    if (!voz) continue;
    const nomeVoz = nomeDe(voz);
    if (!nomeVoz) continue;
    vistosPersonagens.add(chave);
    cast.push({
      character: personagem,
      characterImage: imagemDe(node),
      voiceActor: nomeVoz,
      voiceActorId: voz?.id ?? null,
      voiceActorImage: imagemDe(voz),
      language: voz?.languageV2 || null,
    });
    if (cast.length >= LIMITE_VOZES) break;
  }

  const studios = [];
  const vistosEstudios = new Set();
  const edges = media?.studios?.edges || [];
  const principais = edges.filter((e) => e?.isMain);
  for (const edge of principais.length ? principais : edges) {
    const nome = String(edge?.node?.name || "").trim();
    if (!nome || vistosEstudios.has(nome)) continue;
    vistosEstudios.add(nome);
    studios.push(nome);
    if (studios.length >= LIMITE_ESTUDIOS) break;
  }

  return { cast, crew, directors, writers, studios };
}

export async function anilistQuery(query, variables) {
  const res = await netFetch(ANILIST_URL, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  return res.json();
}

export async function searchAnimeAnilist(query, opts = {}) {
  const romaji = isRomaji(opts);
  const adultFilter = opts.adult ? "" : ",isAdult:false";
  const queryText = `query($q:String){Page(page:1,perPage:10){media(search:$q,type:ANIME,sort:POPULARITY_DESC${adultFilter}){idMal format title{romaji english native} description(asHtml:false) coverImage{extraLarge large} bannerImage startDate{year} averageScore meanScore}}}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await netFetch(ANILIST_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query: queryText, variables: { q: query } }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`AniList ${res.status}`);
    const data = await res.json();
    return dedupe(
      (data?.data?.Page?.media || []).map((a) => normalizeAnilistAnime(a, romaji)).filter(Boolean)
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function getAnimeDetailsFromAnilist(malId, opts = {}) {
  const id = Number(malId);
  const query = `query($id:Int){Media(idMal:$id,type:ANIME){id idMal title{romaji english native} description(asHtml:false) coverImage{extraLarge large} bannerImage startDate{year} averageScore meanScore genres episodes duration format staff(perPage:25,sort:[RELEVANCE,ID]){edges{role node{id name{full} image{large medium}}}} characters(perPage:10,sort:[ROLE,RELEVANCE,ID]){edges{role node{id name{full} image{large medium}} voiceActors(sort:[RELEVANCE,ID]){id name{full} image{large medium} languageV2}}} studios{edges{isMain node{id name}}}}}`;
  const data = await anilistQuery(query, { id });
  const full = data?.data?.Media;
  const base = normalizeAnilistAnime(full, isRomaji(opts));
  if (!base) throw new Error("Anime nao encontrado no AniList");
  const creditos = normalizarCreditosAnilist(full);

  const isMovie = full?.format === "MOVIE";
  const logoMatch = findAnimeLogoMatch([full?.title?.english, full?.title?.romaji, full?.title?.native], base.year, isMovie);
  let genres = full?.genres || [];
  try {
    const vocab = await getGenreVocab(opts.genreLang || opts.overviewLang);
    if (vocab) genres = genres.map((n) => vocab.get(String(n).toLowerCase()) || n);
  } catch {
    /* fica com os nomes em ingles */
  }

  return {
    id,
    type: "anime",
    malId: id,
    anilistId: full?.id || null,
    imdbId: null,
    logoTmdb: await logoMatch,
    tmdbType: isMovie ? "movie" : "tv",
    isAnime: true,
    isMovie,
    title: base.title,
    overview: base.overview,
    poster: base.poster,
    backdrop: base.backdrop,
    year: base.year,
    rating: base.rating,
    genres,
    cast: creditos.cast,
    crew: creditos.crew,
    directors: creditos.directors,
    writers: creditos.writers,
    studios: creditos.studios,
    runtime: full?.duration ? `${full.duration} min` : null,
    episodeCount: isMovie ? 1 : full?.episodes || 24,
  };
}

export function currentAnilistSeason(date = new Date()) {
  const m = date.getMonth() + 1;
  if (m <= 3) return "WINTER";
  if (m <= 6) return "SPRING";
  if (m <= 9) return "SUMMER";
  return "FALL";
}

export async function fetchAnilistAnimeList(
  { sort, format = null, status = null, season = null, seasonYear = null },
  opts = {}
) {
  const romaji = isRomaji(opts);
  const query = `query($sort:[MediaSort],$format:MediaFormat,$status:MediaStatus,$season:MediaSeason,$seasonYear:Int,$isAdult:Boolean){Page(page:1,perPage:24){media(type:ANIME,sort:$sort,format:$format,status:$status,season:$season,seasonYear:$seasonYear,isAdult:$isAdult){idMal format title{romaji english native} description(asHtml:false) coverImage{extraLarge large} bannerImage startDate{year} averageScore meanScore}}}`;
  const variables = {
    sort: [sort],
    isAdult: opts.adult ? null : false,
  };
  if (format) variables.format = format;
  if (status) variables.status = status;
  if (season) variables.season = season;
  if (seasonYear) variables.seasonYear = seasonYear;

  const data = await anilistQuery(query, variables);
  return dedupe(
    (data?.data?.Page?.media || []).map((a) => normalizeAnilistAnime(a, romaji)).filter(Boolean)
  );
}

export async function getAnimeCatalogFromAnilist(opts = {}) {
  const year = new Date().getFullYear();
  const season = currentAnilistSeason();
  const defs = [
    ["a-top", "Anime popular", { sort: "POPULARITY_DESC" }],
    ["a-season", "Esta epoca", { sort: "POPULARITY_DESC", season, seasonYear: year }],
    ["a-airing", "A passar agora", { sort: "POPULARITY_DESC", status: "RELEASING" }],
    ["a-movies", "Filmes de anime", { sort: "POPULARITY_DESC", format: "MOVIE" }],
  ];

  const rows = [];
  for (const [id, title, params] of defs) {
    try {
      rows.push({ id, title, items: await fetchAnilistAnimeList(params, opts) });
    } catch {
      rows.push({ id, title, items: [] });
    }
  }
  return rows;
}

// Media da comunidade para varios anime de uma vez, via AniList (filtra por
// idMal_in, 50 por pedido). Devolve Map(malId -> nota 0-10). Best-effort.
// Usado como fallback do backfill quando a conta MAL nao esta ligada.
export async function getAnimeRatingsBatch(malIds) {
  const out = new Map();
  const ids = [...new Set(malIds.map(Number).filter(Boolean))];
  const query = `query($ids:[Int]){Page(perPage:50){media(idMal_in:$ids,type:ANIME){idMal averageScore meanScore}}}`;
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    try {
      const res = await netFetch(ANILIST_URL, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ query, variables: { ids: chunk } }),
      });
      const j = await res.json();
      for (const m of j?.data?.Page?.media || []) {
        const s = m.averageScore ?? m.meanScore;
        if (m.idMal && s != null) out.set(Number(m.idMal), Math.round(s) / 10);
      }
    } catch {
      /* ignora este lote; fica para a proxima carga */
    }
    await sleep(700); // respeita o rate limit do AniList
  }
  return out;
}

// AniList por id do MyAnimeList: id (alguns providers usam) + bannerImage (fundo
// widescreen do anime, muito melhor que o poster para o fundo dos detalhes).
//
// O banner pode mudar, por isso esse tem prazo; o id, nao.
const anilistMetaCache = new Map();
const ANILIST_META_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function getAnimeEpisodeStills(malId) {
  const id = Number(malId);
  if (!Number.isSafeInteger(id) || id < 1) return {};
  const chave = `anilist-episodios:${id}`;
  const cache = cacheGetTtl(chave, 24 * 60 * 60 * 1000);
  if (cache.found) return cache.value;
  if (!isOnline()) return {};
  try {
    // O prazo das miniaturas é curto. Atrasos nesta melhoria opcional não
    // devem marcar o resto da app como offline.
    const res = await fetch(ANILIST_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({
        query: "query($id:Int){Media(idMal:$id,type:ANIME){streamingEpisodes{title thumbnail}}}",
        variables: { id },
      }),
    });
    if (!res.ok) return {};
    const dados = await res.json();
    const episodios = dados?.data?.Media?.streamingEpisodes;
    if (!Array.isArray(episodios)) return {};
    const imagens = {};
    for (const ep of episodios) {
      const n = /^Episode\s+(\d+)\b/i.exec(ep?.title)?.[1];
      if (n && /^https:\/\//i.test(ep?.thumbnail)) imagens[Number(n)] ??= ep.thumbnail;
    }
    cacheSet(chave, imagens);
    return imagens;
  } catch {
    return {};
  }
}
// v5: os realizadores excluem Art Director, Director of Photography e
// Animation Director. A v4 ainda pode te-los guardado; ao ler como recurso, os
// realizadores sao filtrados outra vez.
// v4: a equipa traz todos os nomes da primeira pagina (25) e os argumentistas.
// A v3 tinha o elenco de vozes e a equipa limitada a 10; a v2 guardava o staff
// em `cast`.
const ANILIST_META_CACHE = "anilistmeta:v5:";
const ANILIST_META_V4 = "anilistmeta:v4:";
const ANILIST_META_V3 = "anilistmeta:v3:";
const ANILIST_META_V2 = "anilistmeta:v2:";
const ANILIST_META_ANTIGA = "anilistmeta:";
export async function getAnilistMeta(malId) {
  const key = Number(malId);
  if (anilistMetaCache.has(key)) return anilistMetaCache.get(key);
  let out = { id: null, banner: null, cast: [], crew: [], directors: [], writers: [], studios: [] };
  let fresco = false;
  try {
    const res = await netFetch(ANILIST_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        query:
          "query($m:Int){Media(idMal:$m,type:ANIME){id bannerImage staff(perPage:25,sort:[RELEVANCE,ID]){edges{role node{id name{full} image{large medium}}}} characters(perPage:10,sort:[ROLE,RELEVANCE,ID]){edges{role node{id name{full} image{large medium}} voiceActors(sort:[RELEVANCE,ID]){id name{full} image{large medium} languageV2}}} studios{edges{isMain node{id name}}}}}",
        variables: { m: key },
      }),
    });
    if (!res.ok) throw new Error(`AniList ${res.status}`);
    const j = await res.json();
    const media = j?.data?.Media;
    if (media) {
      out = {
        id: media.id || null,
        banner: media.bannerImage || null,
        ...normalizarCreditosAnilist(media),
      };
      fresco = Boolean(out.id);
    }
  } catch {
    /* sem AniList -> sem banner nem creditos */
  }
  if (fresco) {
    // O id: para sempre. O banner e os creditos: 30 dias.
    cacheSet("anilistid:" + key, out.id);
    cacheSet(ANILIST_META_CACHE + key, out);
    anilistMetaCache.set(key, out);
    return out;
  }
  // A AniList nao respondeu (ou nao devolveu um id). O id do disco serve na
  // mesma (e' imutavel); o banner e os creditos podem vir da cache nova ou, em
  // ultimo caso, so' o id. Este resultado de recurso NAO fica em memoria nem
  // no disco: o pedido seguinte volta a tentar a AniList.
  const emDisco = cacheGetTtl(ANILIST_META_CACHE + key, ANILIST_META_TTL_MS);
  if (emDisco.found && emDisco.value?.id) {
    out = {
      ...out,
      ...emDisco.value,
      directors: limparRealizadoresCache(emDisco.value.directors),
    };
  } else {
    // v4: equipa completa, mas os realizadores podem vir com cargos de arte,
    // fotografia ou animacao; aplica-se o filtro novo.
    const v4 = cacheGetTtl(ANILIST_META_V4 + key, ANILIST_META_TTL_MS);
    if (v4.found && v4.value?.id) {
      out = {
        ...out,
        ...v4.value,
        directors: limparRealizadoresCache(v4.value.directors),
      };
    } else {
      // v3: ainda tem elenco de vozes e equipa, mas so' 10 nomes e sem escritores.
      const v3 = cacheGetTtl(ANILIST_META_V3 + key, ANILIST_META_TTL_MS);
      if (v3.found && v3.value?.id) {
        out = {
          ...out,
          ...v3.value,
          writers: Array.isArray(v3.value.writers) ? v3.value.writers : [],
          directors: limparRealizadoresCache(v3.value.directors),
        };
      } else {
        // v2: o staff estava em `cast`; passa para `crew` e o elenco de vozes
        // fica vazio (a v2 nao o tinha).
        const v2 = cacheGetTtl(ANILIST_META_V2 + key, ANILIST_META_TTL_MS);
        if (v2.found && v2.value?.id) {
          out = {
            ...out,
            id: v2.value.id,
            banner: v2.value.banner || null,
            crew: Array.isArray(v2.value.cast)
              ? v2.value.cast
                  .map((p) => ({
                    id: p?.id ?? null,
                    name: p?.name || "",
                    role: p?.character ?? p?.role ?? null,
                    profile: p?.profile ?? null,
                  }))
                  .filter((p) => p.name)
              : [],
            directors: limparRealizadoresCache(v2.value.directors),
            studios: Array.isArray(v2.value.studios) ? v2.value.studios : [],
          };
        } else {
          const antiga = cacheGetTtl(ANILIST_META_ANTIGA + key, ANILIST_META_TTL_MS);
          if (antiga.found && antiga.value?.id) {
            out = { ...out, id: antiga.value.id, banner: antiga.value.banner || null };
          } else {
            const soId = cacheGet("anilistid:" + key);
            if (soId) out = { ...out, id: soId };
          }
        }
      }
    }
  }
  return out;
}

// Banners (imagem widescreen) do AniList para varios anime de uma vez, por idMal
// (50 por pedido). Devolve Map(malId -> URL). Usado para o slideshow do catalogo
// de anime, ja que o Jikan so da poster (sem backdrop). Best-effort.
export async function getAnimeBannersBatch(malIds) {
  const out = new Map();
  const ids = [...new Set(malIds.map(Number).filter(Boolean))];
  const query = `query($ids:[Int]){Page(perPage:50){media(idMal_in:$ids,type:ANIME){idMal bannerImage}}}`;
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    try {
      const res = await netFetch(ANILIST_URL, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ query, variables: { ids: chunk } }),
      });
      const j = await res.json();
      for (const m of j?.data?.Page?.media || []) {
        if (m.idMal && m.bannerImage) out.set(Number(m.idMal), m.bannerImage);
      }
    } catch {
      /* ignora este lote */
    }
    await sleep(700);
  }
  return out;
}

// Converte um id do MyAnimeList no id do AniList (alguns providers de anime
// usam AniList).
//
// Duas coisas importantes aqui, ambas corrigidas a 2026-10-09 depois de um
// utilizador relatar que um anime ficava sem fontes:
//
// 1. **Uma falha NAO pode ficar em cache para sempre.** A versao anterior fazia
//    `anilistCache.set(key, id)` mesmo quando `id` era `null`, e o `Map` nao tem
//    prazo. Uma falha da AniList — timeout, 500, ou um `{"errors":[...]}` com
//    HTTP 200 — deixava aquele titulo sem fontes ate o servidor reiniciar, mesmo
//    com a rede ja boa. Por isso so se guarda o id quando existe; a falha fica
//    uns 30 segundos e depois tenta de novo.
//
// 2. **A falha tem de aparecer no log.** O `catch` era mudo, e o unico sintoma
//    era um 400 "falta o parametro tmdb" na pagina — que nao diz nada sobre o
//    AniList e levou a uma investigacao inteira sem pistas.
const anilistCache = new Map();
// Quanto tempo uma falha fica guardada antes de se tentar de novo. Curto o
// suficiente para que a rede volte a ser notada, longo o suficiente para nao
// martelar a AniList com pedidos iguais enquanto ela esta a cair.
const FALHA_TTL_MS = 30000;
const agora = () => Date.now();

export async function malToAnilist(malId) {
  const key = Number(malId);
  if (!Number.isFinite(key) || key <= 0) return null;

  const guardado = anilistCache.get(key);
  if (guardado) {
    // `{ id }` para sempre, ou `{ id: null, ate }` para as falhas.
    if (guardado.id != null) return guardado.id;
    if (guardado.ate > agora()) return null;
    anilistCache.delete(key);
  }

  // **O id do AniList de um anime nao muda.** O cache em memoria perdia-se a
  // cada reinicio, e com a AniList em baixo o anime ficava sem fontes (e sao
  // **todos** os providers de anime que precisam deste id). O disco resolve.
  const emDisco = cacheGet("anilistid:" + key);
  if (emDisco) {
    anilistCache.set(key, { id: emDisco, ate: Infinity });
    return emDisco;
  }

  try {
    const res = await netFetch(ANILIST_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        query: "query($m:Int){Media(idMal:$m,type:ANIME){id}}",
        variables: { m: key },
      }),
    });
    if (!res.ok) throw new Error(`AniList respondeu HTTP ${res.status}`);
    const j = await res.json();
    // A AniList pode responder 200 com `errors` e `data: null`. Antes isso era
    // guardado como "sem id" para sempre.
    if (j?.errors?.length) throw new Error(j.errors[0]?.message || "erro da AniList");
    const id = j?.data?.Media?.id ?? null;
    if (id != null) {
      anilistCache.set(key, { id, ate: Infinity });
      cacheSet("anilistid:" + key, id);
      return id;
    }
    // Nem erro nem id: pode ser um id que a AniList nao conhece. Nao vale a pena
    // guardar — e mais barato voltar a perguntar do que guardar um "nao existe".
    log.warn("anilist", "AniList nao devolveu id para um anime do MyAnimeList", { malId: key });
    anilistCache.set(key, { id: null, ate: agora() + FALHA_TTL_MS });
    return null;
  } catch (e) {
    // Guarda a falha por pouco tempo, para a proxima pagina tentar de novo, e
    // deixa rasto. Sem este log o sintoma e' um 400 sem pistas.
    log.warn("anilist", "malToAnilist falhou", { malId: key, error: String(e?.message || e) });
    anilistCache.set(key, { id: null, ate: agora() + FALHA_TTL_MS });
    return null;
  }
}
