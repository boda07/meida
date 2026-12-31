// Ouve um evento global da janela sem espalhar `window.addEventListener` pelos
// componentes (DIP). O handler fica num ref para nao voltar a registar o
// listener a cada render.
import { useEffect, useRef } from "react";

export function useEventoGlobal(nome, aoOcorrer, active = true) {
  const ref = useRef(aoOcorrer);
  ref.current = aoOcorrer;

  useEffect(() => {
    if (!active) return undefined;
    const ouvir = (evento) => ref.current?.(evento);
    window.addEventListener(nome, ouvir);
    return () => window.removeEventListener(nome, ouvir);
  }, [nome, active]);
}
