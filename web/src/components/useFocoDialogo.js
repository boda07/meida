import { useEffect, useRef } from "react";

// Seletores que recebem foco por Tab dentro de um dialogo.
const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Prende o foco dentro de um dialogo modal, fecha com Escape e devolve o foco
 * ao elemento que o abriu.
 *
 * @param aberto    true enquanto o dialogo esta' montado/visivel
 * @param caixaRef  ref do elemento com `role="dialog"`
 * @param onFechar  chamado quando a pessoa carrega em Escape
 */
export function useFocoDialogo(aberto, caixaRef, onFechar) {
  const fecharRef = useRef(onFechar);
  useEffect(() => {
    fecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto) return undefined;
    const anterior = document.activeElement;

    // O React pode já ter focado um `autoFocus` dentro do dialogo (campos de
    // texto). Nesse caso não lhe roubamos o foco; só focamos o primeiro
    // controlo quando o foco ainda está fora.
    const temporizador = setTimeout(() => {
      const caixa = caixaRef.current;
      if (!caixa) return;
      if (caixa.contains(document.activeElement) && document.activeElement !== document.body) {
        return;
      }
      const primeiro = caixa.querySelector(FOCAVEIS);
      (primeiro || caixa).focus({ preventScroll: true });
    }, 0);

    function onKeyDown(e) {
      const caixa = caixaRef.current;
      if (!caixa) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        fecharRef.current?.();
        return;
      }
      if (e.key !== "Tab") return;
      const itens = [...caixa.querySelectorAll(FOCAVEIS)].filter(
        (el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0
      );
      if (!itens.length) {
        e.preventDefault();
        caixa.focus({ preventScroll: true });
        return;
      }
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      const atual = document.activeElement;
      if (e.shiftKey && (atual === primeiro || !caixa.contains(atual))) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (atual === ultimo || !caixa.contains(atual))) {
        e.preventDefault();
        primeiro.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      clearTimeout(temporizador);
      document.removeEventListener("keydown", onKeyDown, true);
      if (anterior && typeof anterior.focus === "function") {
        anterior.focus({ preventScroll: true });
      }
    };
  }, [aberto, caixaRef]);
}
