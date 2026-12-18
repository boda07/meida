// Escolhe os destaques do slideshow do topo.
//
// A Home e as paginas de categoria usavam a MESMA copia desta funcao, uma em
// cada ficheiro. Fica aqui uma so', pura e testavel sem React.
//
// Baralha a lista para o topo da app nao mostrar sempre os mesmos titulos, e so'
// aceita quem tem `backdrop`: sem imagem de fundo o slide ficava preto.
export function pickHeroes(rows, n = 6) {
  const seen = new Set();
  const pool = (rows || [])
    .flatMap((r) => r.items || [])
    .filter((i) => i && i.backdrop && (seen.has(i.id) ? false : seen.add(i.id)));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}
