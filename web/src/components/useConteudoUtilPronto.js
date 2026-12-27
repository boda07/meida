import { useEffect, useState } from "react";

// Decide quando o conteudo util da pagina esta' visivel no <main>: nada de
// esqueletos (`.skeleton-*`) nem indicadores de carregamento
// (`.loading-status`), e texto suficiente para nao ser um ecra vazio.
//
// Usado por quem nao pode competir com o arranque: a changelog e o CSS nao
// critico. O `load` sozinho nao chega — em 3G lento o `load` dispara antes de
// a API do catalogo responder, por isso espera-se tambem pelo <main>.
function conteudoUtilPronto() {
  const main = document.querySelector("main");
  if (!main) return false;
  if (main.querySelector(".skeleton-status, .skeleton-row, .skeleton-grid, .loading-status")) {
    return false;
  }
  return (main.innerText || "").trim().length >= 20;
}

/**
 * `true` quando o `load` ja' disparou e o <main> tem conteudo util.
 *
 * Limites de seguranca: `esperaMaximaMs` depois do `load` (para paginas sem
 * texto utilizavel) e `limiteMs` desde o arranque (nunca fica esquecido).
 */
export function useConteudoUtilPronto({ limiteMs = 10000, esperaMaximaMs = 5000 } = {}) {
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    let vivo = true;
    let idle = null;
    let observador = null;
    let timerLimite = null;
    let timerEspera = null;

    const agendarMontagem = () => {
      if (!vivo) return;
      if (observador) {
        observador.disconnect();
        observador = null;
      }
      clearTimeout(timerEspera);
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(
          () => {
            if (vivo) setPronto(true);
          },
          { timeout: 2000 }
        );
      } else {
        timerEspera = setTimeout(() => {
          if (vivo) setPronto(true);
        }, 500);
      }
    };

    const esperarConteudo = () => {
      if (!vivo) return;
      if (conteudoUtilPronto()) {
        agendarMontagem();
        return;
      }
      if (typeof MutationObserver === "function") {
        observador = new MutationObserver(() => {
          if (vivo && conteudoUtilPronto()) agendarMontagem();
        });
        observador.observe(document.querySelector("main") || document.body, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
      timerEspera = setTimeout(agendarMontagem, esperaMaximaMs);
    };

    const comecar = () => {
      if (!vivo) return;
      esperarConteudo();
    };

    if (document.readyState === "complete") comecar();
    else window.addEventListener("load", comecar, { once: true });
    timerLimite = setTimeout(() => {
      if (vivo) setPronto(true);
    }, limiteMs);

    return () => {
      vivo = false;
      window.removeEventListener("load", comecar);
      if (observador) observador.disconnect();
      if (idle != null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idle);
      }
      clearTimeout(timerLimite);
      clearTimeout(timerEspera);
    };
  }, [limiteMs, esperaMaximaMs]);

  return pronto;
}
