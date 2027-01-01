// A ordem é a do servidor, a partir da fonte inicial escolhida.
export function indiceSeguinte(lista, atual, mortos, tentadas) {
  for (let passo = 1; passo <= lista.length; passo++) {
    const indice = (atual + passo) % lista.length;
    const { provider } = lista[indice];
    if (!mortos?.has(provider) && !tentadas.has(provider)) return indice;
  }
  return -1;
}

export function indiceInicial(lista, preferido, mortos, manual) {
  if (!lista.length) return 0;
  const inicial = lista[preferido] ? preferido : 0;
  if (manual || !mortos?.has(lista[inicial].provider)) return inicial;
  const alternativa = indiceSeguinte(lista, inicial, mortos, new Set());
  return alternativa === -1 ? inicial : alternativa;
}
