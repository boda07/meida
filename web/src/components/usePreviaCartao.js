import { useEffect, useRef, useState } from "react";

const ATRASO = 500;
const MARGEM = 12;

export function usePreviaCartao() {
  const timer = useRef(null);
  const [anchor, setAnchor] = useState(null);
  const [armed, setArmed] = useState(false);

  function cancelar() {
    clearTimeout(timer.current);
  }

  function entrar(event) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    cancelar();
    setArmed(true);
    const card = event.currentTarget;
    timer.current = setTimeout(() => {
      const rect = card.getBoundingClientRect();
      const width = Math.min(Math.max(rect.width + 76, 292), 380, window.innerWidth - 2 * MARGEM);
      const left = Math.max(MARGEM, Math.min(
        rect.left + (rect.width - width) / 2,
        window.innerWidth - width - MARGEM
      ));
      setAnchor({ left, width, top: Math.max(MARGEM, rect.top), bottom: rect.bottom });
    }, ATRASO);
  }

  function sair() {
    cancelar();
    // Tempo para o rato passar do cartão para a própria pré-visualização.
    timer.current = setTimeout(() => {
      setAnchor(null);
      setArmed(false);
    }, 90);
  }

  useEffect(() => {
    if (!armed) return;
    function fechar() {
      clearTimeout(timer.current);
      setAnchor(null);
      setArmed(false);
    }
    function tecla(event) {
      if (event.key === "Escape") fechar();
    }
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    window.addEventListener("blur", fechar);
    window.addEventListener("keydown", tecla);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
      window.removeEventListener("blur", fechar);
      window.removeEventListener("keydown", tecla);
    };
  }, [armed]);

  return { anchor, entrar, sair, cancelar };
}
