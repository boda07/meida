import { useEffect, useRef, useState } from "react";

export function useLarguraGrafico(visivel) {
  const figuraRef = useRef(null);
  const [largura, setLargura] = useState(600);

  useEffect(() => {
    const figura = figuraRef.current;
    if (!figura) return;
    const medir = () => setLargura(Math.max(240, figura.clientWidth));
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(medir);
    observer.observe(figura);
    return () => observer.disconnect();
  }, [visivel]);

  return [figuraRef, largura];
}
