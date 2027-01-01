import { useCallback, useEffect, useRef, useState } from "react";
import { destinoDoSalto, intervaloSalto } from "./tempoPlayer.js";

// Gestos no ecra tatil (o rato continua igual):
//   * duplo toque na metade esquerda/direita -> recua ou avança o intervalo configurado
//   * deslizar na vertical na metade esquerda -> brilho (veu preto por cima)
//   * deslizar na vertical na metade direita -> volume
//
// O toque simples continua a alternar play/pausa, mas com um pequeno atraso:
// sem ele, o primeiro toque de um duplo toque punha o video em pausa antes de
// se saber que vinha outro. O `onClick` do player ignora cliques sinteticos
// que chegam logo a seguir a um toque (`foiToque`).

const LIMITE_ARRASTO = 16;
const DUPLO_MS = 320;
const TOQUE_MS = 280;
const TAP_LONGO_MS = 450;
const BRILHO_MIN = 0.15;

export function usePlayerGestos({ videoRef, containerRef, ativo = true, saltoSegundos }) {
  const salto = intervaloSalto(saltoSegundos);
  const [aviso, setAviso] = useState(null);
  const [brilho, setBrilho] = useState(1);
  const brilhoRef = useRef(1);
  const toqueRef = useRef(0); // ultimo touchstart (para ignorar o click sintetico)
  const avisoTimerRef = useRef(null);
  const pendenteRef = useRef(null);

  const mostrarAviso = useCallback((dados) => {
    setAviso(dados);
    clearTimeout(avisoTimerRef.current);
    avisoTimerRef.current = setTimeout(() => setAviso(null), 800);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(avisoTimerRef.current);
      clearTimeout(pendenteRef.current);
    },
    []
  );

  useEffect(() => {
    if (!ativo) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;

    let toque = null;
    let ultimo = null; // ultimo toque simples: { x, y, t, lado }

    const ignorar = (alvo) =>
      alvo &&
      alvo.closest &&
      alvo.closest(
        "button, input, select, a, .pc-barra, .pc-pop, .player-proximo, .player-erro"
      );

    const aoIniciar = (e) => {
      if (e.touches.length !== 1 || ignorar(e.target)) {
        toque = null;
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      const t = e.touches[0];
      toqueRef.current = Date.now();
      // Se este e' o segundo toque de um duplo toque, o toque simples que
      // estava a espera nao pode disparar.
      if (ultimo && Date.now() - ultimo.t < DUPLO_MS) {
        clearTimeout(pendenteRef.current);
        pendenteRef.current = null;
      }
      const r = el.getBoundingClientRect();
      toque = {
        x: t.clientX,
        y: t.clientY,
        inicio: Date.now(),
        lado: t.clientX - r.left < r.width / 2 ? "esq" : "dir",
        mov: false,
        cancelado: false,
        volume: video.volume,
        brilho: brilhoRef.current,
        altura: r.height,
      };
    };

    const aoMover = (e) => {
      if (!toque || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - toque.x;
      const dy = t.clientY - toque.y;
      if (!toque.mov) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < LIMITE_ARRASTO) return;
        toque.mov = true;
        clearTimeout(pendenteRef.current);
        pendenteRef.current = null;
        // Deslizar na horizontal nao e' gesto nosso: cancela o toque para
        // nao alternar play/pausa no fim.
        if (Math.abs(dx) > Math.abs(dy)) {
          toque.cancelado = true;
          return;
        }
      }
      if (toque.cancelado) return;
      if (e.cancelable) e.preventDefault();
      const video = videoRef.current;
      if (!video) return;
      const delta = (toque.y - t.clientY) / Math.max(120, toque.altura * 0.6);
      if (toque.lado === "esq") {
        const novo = Math.min(1, Math.max(BRILHO_MIN, toque.brilho + delta * 0.85));
        brilhoRef.current = novo;
        setBrilho(novo);
        mostrarAviso({ tipo: "brilho", valor: Math.round(novo * 100) });
      } else {
        const novo = Math.min(1, Math.max(0, toque.volume + delta));
        video.volume = novo;
        if (novo > 0) video.muted = false;
        mostrarAviso({ tipo: "volume", valor: Math.round(novo * 100) });
      }
    };

    const aoTerminar = (e) => {
      const t = toque;
      toque = null;
      if (!t || t.mov) return;
      if (Date.now() - t.inicio > TAP_LONGO_MS) return;
      const ponto = e.changedTouches && e.changedTouches[0];
      const x = ponto ? ponto.clientX : t.x;
      const y = ponto ? ponto.clientY : t.y;
      const agora = Date.now();
      const mesmoSitio =
        ultimo && Math.abs(x - ultimo.x) < 70 && Math.abs(y - ultimo.y) < 70;
      if (
        ultimo &&
        agora - ultimo.t < DUPLO_MS &&
        t.lado === ultimo.lado &&
        mesmoSitio
      ) {
        clearTimeout(pendenteRef.current);
        pendenteRef.current = null;
        ultimo = null;
        const video = videoRef.current;
        if (!video) return;
        const delta = t.lado === "esq" ? -salto : salto;
        const destino = destinoDoSalto(video.currentTime, video.duration, delta);
        if (Number.isFinite(destino)) {
          video.currentTime = destino;
          // O Watch Party tem de saber deste seek (como no gancho dos atalhos).
          video.dispatchEvent(new Event("seeked"));
          mostrarAviso({ tipo: "seek", delta });
        }
        return;
      }
      ultimo = { x, y, t: agora, lado: t.lado };
      clearTimeout(pendenteRef.current);
      pendenteRef.current = setTimeout(() => {
        pendenteRef.current = null;
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      }, TOQUE_MS);
    };

    const aoCancelar = () => {
      toque = null;
    };

    el.addEventListener("touchstart", aoIniciar, { passive: true });
    el.addEventListener("touchmove", aoMover, { passive: false });
    el.addEventListener("touchend", aoTerminar);
    el.addEventListener("touchcancel", aoCancelar);
    return () => {
      el.removeEventListener("touchstart", aoIniciar);
      el.removeEventListener("touchmove", aoMover);
      el.removeEventListener("touchend", aoTerminar);
      el.removeEventListener("touchcancel", aoCancelar);
    };
  }, [ativo, containerRef, videoRef, mostrarAviso, salto]);

  const foiToque = useCallback(() => Date.now() - toqueRef.current < 800, []);

  return { aviso, brilho, foiToque };
}
