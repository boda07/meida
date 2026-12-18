import { useCallback, useEffect, useState } from "react";

// Temporizador de sono do player: conta o tempo de RELOGIO (nao o do video) e
// pausa o <video> quando chega ao fim. Nao persiste entre sessoes — um
// temporizador ligado por engano no dia seguinte era pior do que nao ter.
export const MINUTOS_SONO = [15, 30, 45, 60];

export function useTemporizadorSono(videoRef) {
  const [minutos, setMinutos] = useState(0); // 0 = desligado
  // O instante em que acaba (ms). E' um instante e nao um contador para o
  // tempo nao andar para tras se o browser atrasar o intervalo.
  const [fim, setFim] = useState(0);
  const [agora, setAgora] = useState(0);

  useEffect(() => {
    if (!fim) return undefined;
    setAgora(Date.now());
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [fim]);

  useEffect(() => {
    if (!fim || agora < fim) return;
    setFim(0);
    setMinutos(0);
    const video = videoRef.current;
    if (video) video.pause();
  }, [agora, fim, videoRef]);

  const definir = useCallback((m) => {
    const n = Number(m);
    if (!MINUTOS_SONO.includes(n)) {
      setMinutos(0);
      setFim(0);
      return;
    }
    const agoraMs = Date.now();
    setMinutos(n);
    setFim(agoraMs + n * 60_000);
    setAgora(agoraMs);
  }, []);

  const restante = fim ? Math.max(0, Math.ceil((fim - agora) / 1000)) : 0;
  return { minutos, restante, definir };
}
