// O Wrapped aparece na Home em dezembro e no início de janeiro.
export const JANEIRO_ATE = 7;

export function wrappedVisivel(data = new Date()) {
  const mes = data.getMonth();
  return mes === 11 || (mes === 0 && data.getDate() <= JANEIRO_ATE);
}

// Em janeiro, o Wrapped abre no ano que acabou.
export function anoInicialWrapped(primeiroAno, data = new Date()) {
  const ano = data.getFullYear();
  return Math.max(primeiroAno, data.getMonth() === 0 ? ano - 1 : ano);
}
