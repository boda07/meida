// Regras puras do atalho "o" da Library: marcar visto e dar nota sem abrir a
// ficha. Sem React e sem DOM (recebe o evento), para o teste correr em Node.

export const NOTA_RAPIDA_MIN = 1;
export const NOTA_RAPIDA_MAX = 100;

/**
 * O evento é o atalho "o"? Ignora Ctrl/Cmd/Alt (para não roubar Ctrl+O) e
 * campos de texto (escrever "o" numa pesquisa ou num formulário não é atalho).
 */
export function teclaNotaRapida(e) {
  if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (String(e.key || "").toLowerCase() !== "o") return false;
  const alvo = e.target;
  const tag = alvo && alvo.tagName ? String(alvo.tagName).toUpperCase() : "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return false;
  if (alvo && alvo.isContentEditable) return false;
  return true;
}

/**
 * Lê a caixa da nota.
 * - vazio → `null` (só marcar como visto);
 * - 1 a 100 (inteiro) → o número;
 * - qualquer outra coisa → `NaN` (a página mostra a mensagem de erro).
 */
export function lerNotaRapida(texto) {
  const t = String(texto ?? "").trim();
  if (!t) return null;
  if (!/^\d+$/.test(t)) return NaN;
  const n = Number(t);
  if (n < NOTA_RAPIDA_MIN || n > NOTA_RAPIDA_MAX) return NaN;
  return n;
}

/**
 * O corpo do `POST /api/library` do painel "o": marca sempre como visto, tira
 * da watchlist, limpa "em pausa"/"abandonado" e grava a nota (ou null, se a
 * caixa ficar vazia). O servidor também trata "dar nota = visto"; mandar
 * `watched: true` explícito mantém isto correto mesmo que essa regra mude.
 */
export function corpoNotaRapida(item, nota) {
  return {
    tmdbId: item.tmdbId,
    type: item.type,
    title: item.title ?? null,
    poster: item.poster ?? null,
    genres: item.genres || [],
    rating: item.rating ?? null,
    watched: true,
    watchlist: false,
    status: null,
    score: nota,
  };
}
