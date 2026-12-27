// Conversao dos generos escolhidos no onboarding para o parametro de
// `/api/discover?genres=...`.
//
// Fica num modulo proprio (e nao em `components/onboarding.js`) porque a App
// precisa desta funcao no arranque, mas o resto do onboarding (passos, opcoes,
// lista de generos) so' faz falta a quem abre o wizard. Assim o bundle inicial
// leva so' esta funcao e o onboarding inteiro vai para um chunk adiado.
/**
 * Onde param os generos escolhidos.
 *
 * O consumidor **ja existe**: `/api/discover?genres=27,35` devolve uma linha do
 * catalogo com esses generos, e a Home mostra-a como a primeira.
 *
 * **O `/api/discover` quer IDs, nao nomes.** Medido: `?genres=Terror` devolve
 * **0 itens** e `?genres=27` devolve **20** — a rota passa o valor directo para
 * o `with_genres` do TMDB, que e' uma lista de ids numericos. Por isso aqui se
 * guardam os **ids**, e o nome e' so para mostrar.
 *
 * (Um nome passa pelo TMDB sem erro nenhum: devolve uma lista vazia, e a linha
 * desaparece em silencio. Foi assim que se descobriu — a Home ficava igual,
 * como se nao houver generos escolhidos.)
 *
 * @param {{ id: number|string }[]} escolhidos
 * @returns {string} o valor de `genres` para o `/api/discover`, ou ""
 */
export function generosParaDiscover(escolhidos) {
  const lista = Array.isArray(escolhidos) ? escolhidos : [];
  return lista
    .map((g) => {
      // Aceita o objeto `{ id }` ou o id solto, para o chamador nao ter de
      // saber em que forma estao guardados.
      const bruto = g && typeof g === "object" ? g.id : g;
      const n = Number(bruto);
      return Number.isFinite(n) && n > 0 ? String(Math.trunc(n)) : "";
    })
    .filter(Boolean)
    .join(",");
}
