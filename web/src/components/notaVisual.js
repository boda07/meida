// A barra de nota dos cartões: a largura e a cor seguem a nota pessoal (1-100).
//
// Puro e sem React para o teste correr em Node e para a Library, os cartões do
// catálogo e o perfil público verem exatamente a mesma escala.
//
// A escala de cor vai do vermelho (1) ao verde (100), passando pelo amarelo
// (~50): `hsl(0)` é vermelho, `hsl(60)` amarelo e `hsl(120)` verde. O brilho
// fica fixo (36%→54% no gradiente) para a barra ler bem sobre o cartaz escuro.

export const NOTA_MINIMA_COR = 1;
export const NOTA_MAXIMA_COR = 100;

/** Nota limitada a 0-100 (0 para ausente, inválida ou negativa). */
export function limitarNota(nota) {
  const n = Number(nota);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(NOTA_MAXIMA_COR, Math.round(n));
}

/** Matiz (0-120) da nota: 1 → vermelho, 50 → amarelo, 100 → verde. */
export function matizDaNota(nota) {
  return Math.round((limitarNota(nota) / NOTA_MAXIMA_COR) * 120);
}

/** Cor sólida da nota (para o badge ou um ponto da escala). */
export function corDaNota(nota) {
  // i18n: e' um valor CSS, nao texto de interface
  return `hsl(${matizDaNota(nota)} 70% 48%)`;
}

/** Fundo em gradiente da barra, na matiz da nota. */
export function fundoDaNota(nota) {
  const h = matizDaNota(nota);
  // i18n: e' um valor CSS, nao texto de interface
  return `linear-gradient(90deg, hsl(${h} 65% 36%), hsl(${h} 78% 54%))`;
}

/**
 * O que a barra precisa de desenhar, ou `null` quando não há nota.
 * `largura` é a percentagem (0-100); `fundo` é o gradiente; `cor` é a sólida.
 */
export function dadosBarraNota(nota) {
  const n = Number(nota);
  if (!Number.isFinite(n) || n <= 0) return null;
  return {
    largura: limitarNota(n),
    fundo: fundoDaNota(n),
    cor: corDaNota(n),
  };
}
