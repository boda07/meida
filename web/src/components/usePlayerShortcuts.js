import { useEffect, useRef } from "react";
import { ecraInteiro } from "./ecraInteiro.js";
import { intervaloSalto } from "./tempoPlayer.js";

// Atalhos de teclado para os players HTML5 próprios (torrent/HLS).
// Ativos quando o rato está por cima do player, quando o player tem foco
// (ex.: depois de clicar no vídeo) ou em ecrã inteiro — para não interferir
// com a navegação da página (ex.: setas a fazer scroll).
//   Espaco / K  -> reproduzir / pausar
//   Setas < >   -> saltar o intervalo configurado
//   Setas ^ v   -> volume
//   M           -> mudo
//   F           -> ecra inteiro
//   [ / ]       -> atraso das legendas (- / + 0,5 s)
//   \           -> repoe o atraso a zero
//
// As teclas do atraso so' existem quando o player as pede (`onAtraso`): um
// player sem legendas nao ganha teclas que nao fazem nada.
export function usePlayerShortcuts(videoRef, containerRef, { onAtraso, saltoSegundos } = {}) {
  const salto = intervaloSalto(saltoSegundos);
  const activeRef = useRef(false);
  // O callback vive num ref porque o `useEffect` abaixo monta o listener UMA
  // vez: sem isto ficava com o `onAtraso` da primeira renderizacao (e com o
  // atraso de entao) para sempre.
  const ajustarRef = useRef(null);
  useEffect(() => {
    ajustarRef.current = onAtraso || null;
  }, [onAtraso]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const setActive = (v) => (activeRef.current = v);
    const onEnter = () => setActive(true);
    const onLeave = () => setActive(false);
    const onFocusIn = (e) => {
      if (container.contains(e.target)) setActive(true);
    };
    const onFocusOut = (e) => {
      if (!container.contains(e.relatedTarget)) setActive(false);
    };
    const onFullscreenChange = () => {
      setActive(document.fullscreenElement === container);
    };

    container.addEventListener("mouseenter", onEnter);
    container.addEventListener("mouseleave", onLeave);
    container.addEventListener("focusin", onFocusIn);
    container.addEventListener("focusout", onFocusOut);
    document.addEventListener("fullscreenchange", onFullscreenChange);

    const onKeyDown = (e) => {
      const t = e.target;
      // Não interfere enquanto o utilizador escreve (pesquisa, etc.).
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === " " && t?.closest?.("button, select, [role='button']")) return;
      const active = activeRef.current || document.fullscreenElement === container;
      if (!active) return;
      const video = videoRef.current;
      if (!video) return;

      // Ignora combinações do browser (Ctrl+F, Alt+←, etc.). Com uma excepcao:
      // no teclado portugues `[` e `]` sao AltGr+8/9, e o AltGr chega ao
      // browser como ctrlKey+altKey — sem isto as teclas do atraso nunca
      // chegavam aqui.
      const altGr = e.ctrlKey && e.altKey;
      if (!altGr && (e.ctrlKey || e.metaKey || e.altKey)) return;

      // Teclas de alternância (play/pausa, mudo, ecrã inteiro) não repetem:
      // segurar a tecla não deve ciclar o estado.
      const naoRepete = e.repeat && (e.key === " " || e.key === "k" || e.key === "K" || e.key === "m" || e.key === "M" || e.key === "f" || e.key === "F");
      if (naoRepete) return;

      const seek = (delta) => {
        const t0 = video.currentTime || 0;
        const dur = Number.isFinite(video.duration) ? video.duration : Infinity;
        video.currentTime = Math.max(0, Math.min(dur, t0 + delta));
      };

      switch (e.key) {
        case " ":
        case "k":
        case "K":
          e.preventDefault();
          if (video.paused) video.play().catch(() => {});
          else video.pause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          seek(-salto);
          break;
        case "ArrowRight":
          e.preventDefault();
          seek(salto);
          break;
        case "ArrowUp":
          e.preventDefault();
          video.volume = Math.min(1, (video.volume || 0) + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          video.volume = Math.max(0, (video.volume || 0) - 0.1);
          break;
        case "[":
        case "]":
        case "\\": {
          const aoAjustar = ajustarRef.current;
          if (!aoAjustar) break;
          e.preventDefault();
          // `]` atrasa mais, `[` atrasa menos (como andar para a direita e para
          // a esquerda na linha do tempo) e `\` repoe. As teclas repetem de
          // proposito: e' a forma de andar varios passos de uma vez.
          aoAjustar(e.key === "]" ? 1 : e.key === "[" ? -1 : 0);
          break;
        }
        case "m":
        case "M":
          e.preventDefault();
          video.muted = !video.muted;
          break;
        case "f":
        case "F":
          e.preventDefault();
          // Pelo modulo: o pedido de ecra inteiro e' recusado com uma promessa
          // rejeitada, e sem `catch` isso e' indistinguivel de "o atalho nao
          // faz nada". Ver `components/ecraInteiro.js`.
          ecraInteiro(container);
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      container.removeEventListener("mouseenter", onEnter);
      container.removeEventListener("mouseleave", onLeave);
      container.removeEventListener("focusin", onFocusIn);
      container.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [videoRef, containerRef, salto]);
}
