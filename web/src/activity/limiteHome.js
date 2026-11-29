// Quantas atividades a Home mostra antes de mandar para o perfil.
//
// A Home e' a porta de entrada da app: a lista completa (ate' 20, mais o
// "Carregar mais") empurrava o catalogo para fora do ecra e a pagina parecia
// so' o feed. O perfil continua a mostrar a lista toda — e' la' que se quer
// ver o historico.
//
// Funcao pura de proposito: a regra e' testavel sem React e sem rede.
export const LIMITE_HOME = 4;

export function cortarParaHome(items, home) {
  const lista = Array.isArray(items) ? items : [];
  return home ? lista.slice(0, LIMITE_HOME) : lista;
}
