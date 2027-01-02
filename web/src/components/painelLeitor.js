import { createContext, useLayoutEffect } from "react";

// A ficha coloca as opções técnicas neste ponto, mesmo em ecrã inteiro.
export const DestinoFontes = createContext(null);

export function usePainelVisivel(aberto, ref) {
  useLayoutEffect(() => {
    if (!aberto) return;
    const player = ref.current?.closest(".player");
    if (!player || document.fullscreenElement) return;
    const { top, bottom } = player.getBoundingClientRect();
    if (top < 96 || bottom > window.innerHeight - 12) {
      player.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }, [aberto, ref]);
}
