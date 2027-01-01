// Para onde vai um salto para trás ou para a frente no player.
// Funcao pura: os limites (0 e a duracao) sao a parte que se engana facil,
// por isso vive fora do componente e testa-se sozinha.
//
// `duracao` pode ainda nao ser conhecida (NaN/Infinity): nesse caso o teto de
// cima e' infinito e o browser trata do resto.
export function destinoDoSalto(tempo, duracao, delta) {
  const t = Number.isFinite(Number(tempo)) ? Number(tempo) : 0;
  const d = Number(duracao);
  const alvo = t + Number(delta || 0);
  const teto = Number.isFinite(d) && d > 0 ? d : Infinity;
  return Math.max(0, Math.min(teto, alvo));
}
export const INTERVALOS_SALTO = [5, 10, 15, 30];

export function intervaloSalto(valor) {
  const segundos = Number(valor);
  return INTERVALOS_SALTO.includes(segundos) ? segundos : 10;
}
