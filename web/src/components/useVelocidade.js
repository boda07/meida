import { useCallback, useEffect, useState } from "react";

// Velocidade de reproducao do player.
//
// Responsabilidade unica: guardar a escolha, aplica-la ao <video> e lembra-la
// entre episodios (localStorage). A lista tem as classicas do botao da barra
// mais os passos intermédios que o painel de definicoes mostra.
const CHAVE = "meida:velocidade";
export const VELOCIDADES_PLAYER = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function ler() {
  try {
    const n = Number(localStorage.getItem(CHAVE));
    if (VELOCIDADES_PLAYER.includes(n)) return n;
  } catch {
    /* localStorage indisponivel (modo privado, etc.): fica 1x */
  }
  return 1;
}

export function useVelocidade(videoRef) {
  const [velocidade, setVelocidade] = useState(ler);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const aplicar = () => {
      if (video.playbackRate !== velocidade) video.playbackRate = velocidade;
    };
    aplicar();
    // Uma fonte nova pode repor a velocidade no browser; volta a aplica-la.
    video.addEventListener("loadedmetadata", aplicar);
    return () => video.removeEventListener("loadedmetadata", aplicar);
  }, [velocidade, videoRef]);

  const definir = useCallback((v) => {
    const n = Number(v);
    if (!VELOCIDADES_PLAYER.includes(n)) return;
    setVelocidade(n);
    try {
      localStorage.setItem(CHAVE, String(n));
    } catch {
      /* a escolha fica so' para esta sessao */
    }
  }, []);

  return { velocidade, definir };
}
