// Escolhe os destaques do slideshow do topo.
//
// A Home e as paginas de categoria usavam a MESMA copia desta funcao, uma em
// cada ficheiro. Fica aqui uma so', pura e testavel sem React.
//
// Baralha a lista para o topo da app nao mostrar sempre os mesmos titulos, e so'
// aceita quem tem `backdrop` e uma nota minima: sem imagem de fundo o slide
// ficava preto, e um titulo com nota 4 no topo passava ma imagem. A nota e' a
// escala 0-10 do TMDB/Jikan (7 = 70/100).
export const NOTA_MINIMA_DESTAQUE = 7;

export function pickHeroes(rows, n = 6) {
  const seen = new Set();
  const pool = (rows || [])
    .flatMap((r) => r.items || [])
    .filter((i) => {
      if (!i || !i.backdrop) return false;
      const nota = Number(i.rating);
      if (!Number.isFinite(nota) || nota < NOTA_MINIMA_DESTAQUE) return false;
      return seen.has(i.id) ? false : seen.add(i.id);
    });
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}
