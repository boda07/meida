// Fusao de uma lista importada (MAL, AniList, Letterboxd) com a biblioteca.
// Funcao pura: nao toca na base de dados, por isso pode ser testada sozinha.
//
// Regras:
//  - um valor vazio da fonte (null, "", [] ou undefined) NUNCA apaga o local;
//  - uma flag diferente (visto / watchlist) e' uma diferenca real e escreve-se;
//  - so' se devolvem os campos que mudam;
//  - datas (updated_at, watched_at, rated_at) nunca saem daqui.

// Normaliza um ano para numero, ou null se nao der.
export function anoDe(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  // 1870 e 2100 sao limites folgados de proposito: um anime antigo e' mais
  // antigo que isso e para a frente nao interessa. O que se quer e' rejeitar
  // "" e lixo, nao ser um validador de datas.
  return Number.isFinite(n) && n >= 1870 && n <= 2100 ? Math.trunc(n) : null;
}

function vazio(v) {
  if (v === null || v === undefined) return true;
  if (typeof v === "string") return v.trim() === "";
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

function numero(v) {
  if (vazio(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function generos(v) {
  if (!Array.isArray(v) || !v.length) return null;
  const out = v.map((g) => String(g).trim()).filter(Boolean);
  return out.length ? out : null;
}

function mesmaLista(a, b) {
  if (a.length !== b.length) return false;
  const x = [...a].sort();
  const y = [...b].sort();
  return x.every((v, i) => v === y[i]);
}

const TEXTOS = ["title", "titleEn", "titleRomaji", "poster", "status"];

/**
 * Compara uma entrada importada com a linha atual (no formato de
 * `getLibraryItem`) e devolve so' os campos que mudam. Objeto vazio = igual.
 */
export function camposMudados(atual, entrada) {
  const mudancas = {};
  if (!atual || !entrada) return mudancas;

  for (const campo of TEXTOS) {
    if (vazio(entrada[campo])) continue;
    const novo = String(entrada[campo]).trim();
    if ((atual[campo] ?? null) !== novo) mudancas[campo] = novo;
  }

  const ano = anoDe(entrada.year);
  if (ano !== null && atual.year !== ano) mudancas.year = ano;

  const g = generos(entrada.genres);
  if (g && !mesmaLista(g, atual.genres || [])) mudancas.genres = g;

  // Nota 0 nao existe (a escala e' 0-100 mas a nota comeca em 1): vem das
  // fontes como "sem nota" e nao pode apagar a nota local.
  const score = numero(entrada.score);
  if (score !== null && score > 0 && atual.score !== score) mudancas.score = score;

  const rating = numero(entrada.rating);
  if (rating !== null && rating > 0 && atual.rating !== rating) mudancas.rating = rating;

  for (const flag of ["watched", "watchlist"]) {
    if (entrada[flag] === undefined || entrada[flag] === null) continue;
    const novo = entrada[flag] ? 1 : 0;
    if ((atual[flag] ? 1 : 0) !== novo) mudancas[flag] = novo;
  }

  // Visto manda sobre "em pausa" e "abandonado": os estados sao exclusivos
  // (ver `estadoDe`), por isso um visto vindo da fonte limpa o estado local.
  if (entrada.watched && atual.status != null) mudancas.status = null;

  return mudancas;
}
