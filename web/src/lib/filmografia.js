// Junta lotes da filmografia AniList sem duplicar títulos.
//
// O mesmo anime pode aparecer num lote como voz e noutro como equipa técnica;
// nesse caso junta os papéis e os creditTypes na mesma entrada.
function papeisDe(item) {
  return String(item?.role || "")
    .split(" · ")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function juntarFilmografia(atual = [], novos = []) {
  const porChave = new Map();
  const ordem = [];

  function juntar(item) {
    if (!item || item.id == null) return;
    const chave = `${item.type}-${item.id}`;
    const existente = porChave.get(chave);
    if (!existente) {
      const entrada = {
        ...item,
        creditTypes: Array.isArray(item.creditTypes) ? [...item.creditTypes] : [],
        papeis: papeisDe(item),
      };
      porChave.set(chave, entrada);
      ordem.push(entrada);
      return;
    }
    for (const papel of papeisDe(item)) {
      if (!existente.papeis.includes(papel)) existente.papeis.push(papel);
    }
    for (const tipo of Array.isArray(item.creditTypes) ? item.creditTypes : []) {
      if (!existente.creditTypes.includes(tipo)) existente.creditTypes.push(tipo);
    }
  }

  for (const item of Array.isArray(atual) ? atual : []) juntar(item);
  for (const item of Array.isArray(novos) ? novos : []) juntar(item);

  return ordem.map(({ papeis, ...item }) => ({
    ...item,
    role: papeis.join(" · ") || null,
  }));
}
