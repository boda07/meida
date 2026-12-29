import { useEffect } from "react";
import { useWatchParty } from "./WatchPartyContext.jsx";

// Sincroniza um elemento <video> com a sala (play/pause/seek).
// **O host manda:** o play/pause/seek dele chega aos outros e para/retoma o
// video de todos. Os convidados nao emitem comandos: quando o video deles mexe
// sem ser por um evento do host (autoplay ao entrar, pausa ou salto manuais)
// pedem o estado (`sync-request`) e voltam ao ponto do host.
// Liga aos players NOSSOS (HLS/torrent) — nos iframes (providers) não e possível
// (o VidRift tem o seu proprio gancho, `useEmbedSync`).
export function useVideoSync(videoRef) {
  const party = useWatchParty();
  const active = party?.active;
  const isHost = Boolean(party?.isHost);
  const send = party?.send;
  const subscribe = party?.subscribe;

  useEffect(() => {
    if (!active || !send || !subscribe) return;
    const video = videoRef.current;
    if (!video) return;

    // Enquanto aplicamos um evento remoto, não reemitimos (evita loops).
    let applying = false;
    // Estado que a sala quer (null = ainda nao sabemos). Serve para arrancar a
    // reproducao assim que o video ficar pronto, se "play" chegou antes disso.
    let wantPlaying = null;
    const guard = (fn) => {
      applying = true;
      try {
        fn();
      } finally {
        // Liberta depois dos eventos play/pause/seeked dispararem.
        setTimeout(() => {
          applying = false;
        }, 120);
      }
    };

    const emit = (action) => {
      if (applying) return;
      if (isHost) {
        // O host e' a referencia da sala: o que ele faz vai para todos.
        send("playback", { action, time: video.currentTime });
      } else {
        // O convidado nao manda parar/continuar ninguem: pergunta ao host
        // para voltar ao ritmo dele.
        send("sync-request", {});
      }
    };
    const onPlay = () => emit("play");
    const onPause = () => emit("pause");
    const onSeeked = () => emit("seek");
    // O video so ficou pronto agora: se a sala estava a reproduzir, arranca.
    // (O play remoto pode ter chegado enquanto o torrent ainda ligava.)
    const onCanPlay = () => {
      if (wantPlaying === true && video.paused) {
        guard(() => video.play().catch(() => {}));
      }
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("loadeddata", onCanPlay);

    const applyState = (action, time) => {
      guard(() => {
        if (typeof time === "number" && Math.abs(video.currentTime - time) > 0.7) {
          video.currentTime = time;
        }
        if (action === "play") {
          wantPlaying = true;
          // Se falhar (ainda a carregar), o onCanPlay volta a tentar.
          video.play().catch(() => {});
        } else if (action === "pause") {
          wantPlaying = false;
          video.pause();
        }
      });
    };

    const off = subscribe((payload) => {
      if (payload.kind === "sync-request") {
        // So' o host responde com o estado atual: e' a referencia da sala.
        if (!isHost) return;
        send("playback", {
          action: video.paused ? "pause" : "play",
          time: video.currentTime,
        });
        return;
      }
      if (payload.kind !== "playback") return;
      // O host nao obedece a comandos de reproducao de convidados.
      if (isHost) return;
      const { action, time } = payload.data || {};
      applyState(action, time);
    });

    // Chegou a ser host (criou a sala, ou herdou o papel quando o anterior
    // saiu): publica o estado atual para os convidados alinharem com este
    // video. So' com o video carregado — antes disso o tempo ainda e' 0 e
    // isso mandava-os para o inicio. Sem isto, o novo host so' responderia
    // no proximo `sync-request`.
    if (isHost && video.readyState >= 1) {
      send("playback", {
        action: video.paused ? "pause" : "play",
        time: video.currentTime,
      });
    }

    // O convidado pede o estado atual ao host. Varias vezes, porque o player do
    // host pode ainda nao estar montado quando entramos (o pedido perder-se-ia).
    const reqTimers = [];
    if (!isHost) {
      for (const ms of [0, 600, 1500, 3000]) {
        reqTimers.push(setTimeout(() => send("sync-request", {}), ms));
      }
    }

    return () => {
      reqTimers.forEach(clearTimeout);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("loadeddata", onCanPlay);
      off?.();
    };
  }, [active, isHost, send, subscribe, videoRef]);
}
