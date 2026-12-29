// O estado "aberta/fechada" da paleta de comandos, fora do React.
//
// Porque um store e nao um contexto: o atalho vive na window e e' a unica porta
// da paleta (nao ha botao no cabecalho nem entrada no menu). Com um contexto
// no App, cada tecla escrita na paleta voltava a desenhar o Header e o resto;
// aqui so' quem subscreve (a propria paleta) e' avisado, e o atalho chama
// `alternarPaleta()` sem re-render nenhum do Header.
let aberta = false;
const ouvintes = new Set();

function emitir() {
  for (const ouvinte of [...ouvintes]) {
    try {
      ouvinte();
    } catch {
      /* um ouvinte partido nao pode deixar os outros sem aviso */
    }
  }
}

export function paletaAberta() {
  return aberta;
}

export function abrirPaleta() {
  if (aberta) return;
  aberta = true;
  emitir();
}

export function fecharPaleta() {
  if (!aberta) return;
  aberta = false;
  emitir();
}

export function alternarPaleta() {
  aberta = !aberta;
  emitir();
}

/** Devolve a funcao que desliga a subscricao. */
export function subscreverPaleta(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}
