// Escolha e ordem das fontes (embeds) no seletor.
//
// As fontes mortas ficam no FIM da lista, depois das vivas: continuam
// clicaveis (o health-check pode estar desactualizado), mas nao ficam no meio
// das que estao a dar nem roubam o primeiro lugar.
export function ordenarFontes(embeds, deadIds) {
  const lista = Array.isArray(embeds) ? embeds : [];
  const vivas = [];
  const mortas = [];
  for (const e of lista) {
    if (deadIds?.has(e.provider)) mortas.push(e);
    else vivas.push(e);
  }
  return [...vivas, ...mortas];
}

// Fonte inicial: a guardada nas Definicoes se ainda existir e nao estiver
// morta; senao a primeira viva; senao a primeira (mesmo morta).
export function fonteAtivaInicial(embeds, { savedSource, deadIds } = {}) {
  const lista = Array.isArray(embeds) ? embeds : [];
  const vivas = lista.filter((e) => !deadIds?.has(e.provider));
  const salva = savedSource ? vivas.find((e) => e.provider === savedSource) : null;
  return salva || vivas[0] || lista[0] || null;
}
