import { useEffect, useRef } from "react";
import { ligarEventosDeProgresso } from "./progressoVideo.js";

// Reporta a posicao do video periodicamente.
//
// Responsabilidade unica: ligar os eventos do <video> ao `onProgress` enquanto o
// elemento existir. A decisao de quando reportar (intervalo de 5s, pausa, fim e
// limpeza) vive em `progressoVideo.js`, que se testa com um video falso, sem
// React nem browser.
//
// O `videoRef` e' um objeto estavel: quando o elemento <video> e' recriado (o
// player muda de ramo, o mini-player troca de no, uma nova fonte remonta o
// video) nao ha render que acorde o efeito. Por isso o hook verifica de leve se
// `videoRef.current` mudou e religa os eventos ao elemento novo — sem isto os
// reportes ficavam presos no no que ja' saiu do DOM e o progresso parava.
//
// Devolve: nada (efeito colateral so).
export function useVideoProgress({ videoRef, onProgress }) {
  const videoLigadoRef = useRef(null);
  const limparRef = useRef(null);

  useEffect(() => {
    if (!onProgress) return undefined;

    const desligar = () => {
      limparRef.current?.();
      limparRef.current = null;
      videoLigadoRef.current = null;
    };

    const sincronizar = () => {
      const video = videoRef.current;
      if (video === videoLigadoRef.current) return;
      desligar();
      if (!video) return;
      videoLigadoRef.current = video;
      limparRef.current = ligarEventosDeProgresso({ video, onProgress });
    };

    sincronizar();
    const timer = setInterval(sincronizar, 300);
    return () => {
      clearInterval(timer);
      desligar();
    };
  }, [videoRef, onProgress]);
}
