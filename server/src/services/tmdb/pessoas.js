// Pagina de pessoa (filmes/series): ficha e filmografia via TMDB.
//
// A mesma pagina serve TMDB e AniList; a fonte vem no pedido (`source`). Aqui
// normaliza-se a resposta do TMDB para o formato comum da pagina: nome, foto,
// biografia, nascimento, local, funcoes e filmografia (cartoes dos titulos).
import { langsFrom, tmdbFetch } from "./base.js";

function anoDe(c) {
  return String(c?.release_date || c?.first_air_date || "").slice(0, 4);
}

function erroNaoEncontrada() {
  const err = new Error("Pessoa nao encontrada.");
  err.status = 404;
  return err;
}

/**
 * Normaliza a resposta de `/person/{id}` do TMDB (com `combined_credits`).
 * Puro, para poder ser testado sem rede.
 */
export function normalizarPessoaTmdb(data) {
  const porChave = new Map();

  function juntar(lista, campoPapel, tipoCredito) {
    for (const c of Array.isArray(lista) ? lista : []) {
      const tipo = c?.media_type;
      if (tipo !== "movie" && tipo !== "tv") continue;
      const id = Number(c?.id);
      if (!Number.isFinite(id) || id <= 0) continue;
      const titulo = String(c?.title || c?.name || "").trim();
      if (!titulo) continue;
      const papel = String(c?.[campoPapel] || "").trim();
      const chave = `${tipo}-${id}`;
      const existente = porChave.get(chave);
      if (existente) {
        // O mesmo titulo pode aparecer como ator e como equipa tecnica.
        if (papel && !existente.papeis.includes(papel)) existente.papeis.push(papel);
        if (!existente.creditTypes.includes(tipoCredito)) existente.creditTypes.push(tipoCredito);
        continue;
      }
      porChave.set(chave, {
        id,
        type: tipo,
        title: titulo,
        poster: c?.poster_path || null,
        year: anoDe(c),
        rating: c?.vote_average ? Math.round(c.vote_average * 10) / 10 : null,
        popularity: Number(c?.popularity) || 0,
        papeis: papel ? [papel] : [],
        creditTypes: [tipoCredito],
      });
    }
  }

  juntar(data?.combined_credits?.cast, "character", "cast");
  juntar(data?.combined_credits?.crew, "job", "crew");

  // A lista vai completa; a pagina de pessoa filtra e mostra aos poucos com
  // "Ver mais", para nao cortar titulos importantes num limite fixo.
  const filmography = [...porChave.values()]
    .sort(
      (a, b) =>
        b.popularity - a.popularity ||
        Number(b.year || 0) - Number(a.year || 0) ||
        a.title.localeCompare(b.title)
    )
    .map(({ popularity: _popularity, papeis, ...item }) => ({
      ...item,
      role: papeis.join(" · ") || null,
    }));

  const departamento = String(data?.known_for_department || "").trim();

  return {
    source: "tmdb",
    id: Number(data?.id) || null,
    name: String(data?.name || "").trim(),
    image: data?.profile_path || null,
    biography:
      String(data?.biography || "")
        .replace(/\r\n/g, "\n")
        .trim() || null,
    birthday: data?.birthday || null,
    placeOfBirth: String(data?.place_of_birth || "").trim() || null,
    roles: departamento ? [departamento] : [],
    filmography,
  };
}

export async function getPersonTmdb(id, opts = {}) {
  const pid = Number(id);
  if (!Number.isFinite(pid) || pid <= 0) {
    const err = new Error("id invalido");
    err.status = 400;
    throw err;
  }

  const { overview } = langsFrom(opts);
  let data;
  try {
    data = await tmdbFetch(`/person/${pid}`, { append_to_response: "combined_credits" }, overview);
  } catch (err) {
    if (/TMDB 404\b/.test(String(err?.message || ""))) throw erroNaoEncontrada();
    throw err;
  }

  // A biografia em pt-PT pode nao existir; nesse caso tenta a inglesa.
  if (!String(data?.biography || "").trim() && overview !== "en-US") {
    try {
      const en = await tmdbFetch(`/person/${pid}`, {}, "en-US");
      if (en?.biography) data = { ...data, biography: en.biography };
    } catch {
      /* fica sem biografia */
    }
  }

  return normalizarPessoaTmdb({ ...(data || {}), id: data?.id ?? pid });
}
