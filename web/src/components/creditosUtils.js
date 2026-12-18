// Helpers partilhados pelos creditos (anime e filmes/series).
export function iniciais(nome) {
  return String(nome || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();
}
