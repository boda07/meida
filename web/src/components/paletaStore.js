// O estado "aberta/fechada" da paleta de comandos, fora do React.
//
// Porque um store e nao um contexto: o atalho vive na window, o botao do
// cabecalho e a folha "Mais" do telefone abrem a mesma paleta. Com um contexto
// no App, cada tecla escrita na paleta voltava a desenhar o Header e o resto;
// aqui so' quem subscreve (a propria paleta) e' avisado, e o Header chama
// `abrirPaleta()` sem re-render nenhum.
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
