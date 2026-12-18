import { useCallback, useEffect, useState } from "react";

// Aspeto da imagem no player: encaixe (original / preencher / esticar) e
// brilho. Cada um tem a sua chave no localStorage; os dois aplicam-se ao
// <video> (o object-fit e o filter) sem tocar no resto do player — as <track>
// e os controlos ficam por fora.
const CHAVE_ASPETO = "meida:aspeto";
const CHAVE_BRILHO = "meida:brilho";

export const ASPETOS_PLAYER = ["original", "preencher", "esticar"];
export const BRILHO_MIN = 50;
export const BRILHO_MAX = 150;

// `original` nao escreve object-fit: fica o que o CSS manda (contain).
const OBJETO = { original: "", preencher: "cover", esticar: "fill" };

function lerAspeto() {
  try {
    const v = localStorage.getItem(CHAVE_ASPETO);
    if (ASPETOS_PLAYER.includes(v)) return v;
  } catch {
    /* ignora */
  }
  return "original";
}

function lerBrilho() {
  try {
    const n = Number(localStorage.getItem(CHAVE_BRILHO));
    if (Number.isFinite(n) && n >= BRILHO_MIN && n <= BRILHO_MAX) return n;
  } catch {
    /* ignora */
  }
  return 100;
}

export function useAspeto(videoRef) {
  const [aspeto, setAspeto] = useState(lerAspeto);
  const [brilho, setBrilho] = useState(lerBrilho);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.style.objectFit = OBJETO[aspeto] || "";
  }, [aspeto, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.style.filter = brilho === 100 ? "" : `brightness(${brilho / 100})`;
  }, [brilho, videoRef]);

  const mudarAspeto = useCallback((id) => {
    if (!ASPETOS_PLAYER.includes(id)) return;
    setAspeto(id);
    try {
      localStorage.setItem(CHAVE_ASPETO, id);
    } catch {
      /* ignora */
    }
  }, []);

  const mudarBrilho = useCallback((v) => {
    const n = Math.max(BRILHO_MIN, Math.min(BRILHO_MAX, Math.round(Number(v) || 100)));
    setBrilho(n);
    try {
      localStorage.setItem(CHAVE_BRILHO, String(n));
    } catch {
      /* ignora */
    }
  }, []);

  return { aspeto, mudarAspeto, brilho, mudarBrilho };
}
