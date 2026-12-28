// O atalho global "o" da Library.
//
// Fica num gancho (e não na página) porque `Library.jsx` é um componente e a
// regra do `testar-solid` não deixa um `.jsx` chamar `addEventListener` na
// `window`; a parte que decide se a tecla é o atalho vive em `notaRapida.js`.
import { useEffect, useRef } from "react";
import { teclaNotaRapida } from "./notaRapida.js";

/**
 * @param {object} p
 * @param {{type:string, tmdbId:number}|null} p.ativo  cartão em foco (rato ou teclado)
 * @param {boolean} [p.bloqueado=false]  com um modal aberto o atalho fica calado
 * @param {() => void} p.onAbrir
 */
export function useAtalhoNotaRapida({ ativo, bloqueado = false, onAbrir }) {
  // O leitor guarda o que está atual: o ouvinte é montado uma vez e não pode
  // ficar preso ao primeiro `ativo` (que é `null`).
  const ref = useRef({ ativo, bloqueado, onAbrir });
  useEffect(() => {
    ref.current = { ativo, bloqueado, onAbrir };
  }, [ativo, bloqueado, onAbrir]);

  useEffect(() => {
    function onKey(e) {
      const est = ref.current;
      if (!est.onAbrir || est.bloqueado || !est.ativo) return;
      if (!teclaNotaRapida(e)) return;
      e.preventDefault();
      est.onAbrir();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
