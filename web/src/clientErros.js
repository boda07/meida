// Ligação do relator puro (`lib/errosCliente.js`) à API e à `window`.
//
// Ponto único para o arranque (`main.jsx`) e para os boundaries
// (`ErrorBoundary`, `LimiteAdiado`). O envio não leva Authorization nem
// cookies: o relatório é técnico e não precisa da sessão.
import { reportClientError } from "./api/client.js";
import { criarReportador } from "./lib/errosCliente.js";

let reportador = null;

function obterReportador() {
  if (!reportador) {
    reportador = criarReportador({
      janela: typeof window !== "undefined" ? window : null,
      enviar: reportClientError,
    });
  }
  return reportador;
}

/** Instala os ouvintes globais (error, unhandledrejection, vite:preloadError). */
export function instalarErrosCliente() {
  return obterReportador().instalar();
}

/** Envia um erro apanhado por um boundary ou por outro código. */
export function reportarErroCliente(erro, opcoes = {}) {
  return obterReportador().reportar(erro, opcoes);
}
