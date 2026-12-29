// Perfil de gostos e montagem das sugestoes ("Podias gostar").
//
// Puro e sem rede nem base de dados, para o teste correr em Node sem ambiente.
// A parte que fala com o TMDB/Jikan vive em `recomendacoes.js`.

// Nota minima para um titulo contar como "nota alta" (1-100). 80 e' o que a
// barra de nota dos cartoes ja' pinta de verde.
export const NOTA_ALTA = 80;
// Com um so' titulo ainda nao ha' perfil: a linha so' aparece a partir de 2.
export const MIN_NOTAS_ALTAS = 2;
// Quantos generos entram no cruzamento (E) de cada tipo.
export const MAX_GENEROS = 2;
// Quantos titulos a linha mostra no total.
export const LIMITE = 18;

const TIPOS = ["movie", "tv", "anime"];

/**
 * Perfil de generos a partir dos titulos com notas altas.
 *
 * Cada genero pesa pela nota do titulo (80 -> 1, 100 -> 21), para os titulos
 * de que a pessoa gostou mais pesarem mais. Os generos ficam agrupados por
 * tipo (filme, serie, anime): os de um filme nao vao buscar anime e vice-versa.
 *
 * @returns {{ baseadoEm: number, pesos: { movie: [string, number][], tv: [string, number][], anime: [string, number][] } } | null}
 *   `null` quando ha' menos de `minimo` notas altas ou nenhum titulo tem generos.
 */
export function perfilDeGostos(itens, { limiar = NOTA_ALTA, minimo = MIN_NOTAS_ALTAS } = {}) {
  const altas = (Array.isArray(itens) ? itens : []).filter((it) => {
    if (!TIPOS.includes(it?.type)) return false;
    const nota = Number(it?.score);
    return Number.isFinite(nota) && nota >= limiar;
  });
  if (altas.length < minimo) return null;

  const porTipo = { movie: new Map(), tv: new Map(), anime: new Map() };
  let comGeneros = 0;
  for (const it of altas) {
    const mapa = porTipo[it.type];
    const vistos = new Set();
    for (const g of Array.isArray(it.genres) ? it.genres : []) {
      const nome = String(g || "").trim().toLowerCase();
      if (!nome || vistos.has(nome)) continue;
      vistos.add(nome);
      mapa.set(nome, (mapa.get(nome) || 0) + (Number(it.score) - (limiar - 1)));
    }
    if (vistos.size) comGeneros++;
  }
  if (!comGeneros) return null;

  const pesos = {};
  for (const tipo of TIPOS) {
    pesos[tipo] = [...porTipo[tipo].entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    );
  }
  return { baseadoEm: altas.length, pesos };
}

/**
 * Nomes de genero (por ordem de peso) -> ids, no maximo `max` e sem repetir.
 * Nomes que o mapa nao conhece (ex.: um tema do MAL que o TMDB nao tem) ficam
 * de fora; dois nomes diferentes que dao o mesmo id contam uma vez so'.
 */
export function idsDeGeneros(pesos, mapa, max = MAX_GENEROS) {
  const ids = [];
  if (!Array.isArray(pesos) || !mapa || typeof mapa.get !== "function") return ids;
  for (const entrada of pesos) {
    const nome = Array.isArray(entrada) ? entrada[0] : entrada;
    const id = mapa.get(nome);
    if (id == null) continue;
    const chave = String(id);
    if (ids.some((x) => String(x) === chave)) continue;
    ids.push(id);
    if (ids.length >= max) break;
  }
  return ids;
}

/** Chaves `tipo:id` de tudo o que ja' esta' na biblioteca (para excluir). */
export function chavesDaBiblioteca(itens) {
  const chaves = new Set();
  for (const it of Array.isArray(itens) ? itens : []) {
    if (it?.type && it?.tmdbId != null) chaves.add(`${it.type}:${it.tmdbId}`);
  }
  return chaves;
}

/** Junta varias listas alternadamente (um de cada por volta), ate' `limite`. */
export function intercalar(listas, limite = LIMITE) {
  const out = [];
  const validas = (Array.isArray(listas) ? listas : []).filter(Array.isArray);
  const max = Math.max(0, ...validas.map((l) => l.length));
  for (let i = 0; i < max && out.length < limite; i++) {
    for (const lista of validas) {
      if (out.length >= limite) break;
      if (lista[i] != null) out.push(lista[i]);
    }
  }
  return out;
}

/**
 * Mapa nome->id do MAL a partir da lista do Jikan. Inclui o nome em ingles e a
 * traducao PT (a biblioteca guarda o nome no idioma em que foi preenchida).
 */
export function mapaDeGenerosAnime(lista, traducaoPt = {}) {
  const mapa = new Map();
  for (const g of Array.isArray(lista) ? lista : []) {
    if (!g || g.id == null || !g.name) continue;
    const en = String(g.name).trim().toLowerCase();
    if (en && !mapa.has(en)) mapa.set(en, g.id);
    const pt = traducaoPt[g.name];
    if (pt) {
      const chave = String(pt).trim().toLowerCase();
      if (chave && !mapa.has(chave)) mapa.set(chave, g.id);
    }
  }
  return mapa;
}
