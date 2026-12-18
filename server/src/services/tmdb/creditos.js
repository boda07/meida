// Equipa técnica dos filmes/séries (TMDB): realizadores, criadores, argumentistas,
// crew e estúdios.
//
// O TMDB devolve `credits.crew` com todos os departamentos (por vezes 200+
// pessoas e várias entradas da mesma pessoa). Aqui ficam as pessoas únicas
// para os cartões da ficha: os realizadores (job Director/Co-Director), os
// criadores da série (`created_by`), os argumentistas (departamento Writing),
// a equipa completa e as produtoras/estúdios (`production_companies`).
const LIMITE_REALIZADORES = 4;
const LIMITE_CRIADORES = 4;
const LIMITE_ARGUMENTISTAS = 6;
const LIMITE_ESTUDIOS = 4;

function pessoaTmdb(p, role) {
  const nome = String(p?.name || "").trim();
  if (!nome) return null;
  const id = Number(p?.id);
  return {
    id: Number.isFinite(id) && id > 0 ? id : null,
    name: nome,
    role: String(role || "").trim() || null,
    profile: p?.profile_path || null,
  };
}

/**
 * Normaliza a equipa técnica de `/movie/{id}` ou `/tv/{id}` do TMDB.
 * Puro, para poder ser testado sem rede.
 */
export function normalizarEquipaTmdb(data) {
  const crew = [];
  const directors = [];
  const creators = [];
  const writers = [];
  const studios = [];
  const vistosEquipa = new Set();
  const vistosRealizadores = new Set();
  const vistosCriadores = new Set();
  const vistosArgumentistas = new Set();
  const vistosEstudios = new Set();

  for (const c of Array.isArray(data?.credits?.crew) ? data.credits.crew : []) {
    const job = String(c?.job || "").trim();
    const departamento = String(c?.department || "").trim();
    const p = pessoaTmdb(c, job);
    if (!p) continue;
    const chave = p.id ?? p.name;

    if (!vistosEquipa.has(chave)) {
      vistosEquipa.add(chave);
      crew.push(p);
    }
    if (
      /^(co-)?director$/i.test(job) &&
      !vistosRealizadores.has(chave) &&
      directors.length < LIMITE_REALIZADORES
    ) {
      vistosRealizadores.add(chave);
      directors.push(p);
    }
    if (
      (/^writing$/i.test(departamento) || /\b(writer|screenplay|teleplay|story)\b/i.test(job)) &&
      !vistosArgumentistas.has(chave) &&
      writers.length < LIMITE_ARGUMENTISTAS
    ) {
      vistosArgumentistas.add(chave);
      writers.push(p);
    }
  }

  for (const c of Array.isArray(data?.created_by) ? data.created_by : []) {
    const p = pessoaTmdb(c, null);
    if (!p) continue;
    const chave = p.id ?? p.name;
    if (vistosCriadores.has(chave)) continue;
    vistosCriadores.add(chave);
    creators.push(p);
    if (creators.length >= LIMITE_CRIADORES) break;
  }

  for (const c of Array.isArray(data?.production_companies) ? data.production_companies : []) {
    const nome = String(c?.name || "").trim();
    if (!nome || vistosEstudios.has(nome)) continue;
    vistosEstudios.add(nome);
    studios.push(nome);
    if (studios.length >= LIMITE_ESTUDIOS) break;
  }

  return { crew, directors, creators, writers, studios };
}
