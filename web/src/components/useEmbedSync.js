import { useEffect, useRef } from "react";
import { useWatchParty } from "../watchparty/WatchPartyContext.jsx";
import {
  protocoloDoEmbed,
  origemDoEmbed,
  lerMensagemEmbed,
  comandosWatchParty,
  criarRegistadorProgresso,
} from "../lib/embedSync.js";

// Liga os eventos postMessage dos players em iframe (VidRift e VixSrc) ao
// progresso ("Continua a ver") e ao Watch Party.
//
// - Progresso: chama `onProgress(pos, dur)` a cada ~5 s, ao pausar, ao saltar
//   e no fim, tal como o player nativo.
// - Watch Party: **o host manda.** So' o host envia `playback` (eventos locais
//   e respostas a `sync-request`) e aplica os comandos recebidos; o convidado
//   aplica os comandos do host e, quando o iframe mexe sozinho (autoplay ao
//   entrar, pausa ou salto manuais), pede o estado com `sync-request`.
//   O VidRift aceita comandos (`vidrift:play`/`pause`/`resume`); o VixSrc so'
//   emite eventos, por isso nao recebe comandos remotos.
//
// Seguranca: so' aceita mensagens cujo `source` e' o iframe ativo e cujo
// `origin` e' exatamente o do URL desse iframe. As mensagens enviadas levam
// esse mesmo origin (nunca "*").
export function useEmbedSync({ iframeRef, active, startAt, onProgress, reloadKey = 0, montado = false }) {
  const party = useWatchParty();
  const protocolo = protocoloDoEmbed(active?.embedUrl);
  const origem = origemDoEmbed(active?.embedUrl);
  const partyActive = Boolean(party?.active);
  const partyIsHost = Boolean(party?.isHost);
  const send = party?.send;
  const subscribe = party?.subscribe;

  const tempoRef = useRef(null);
  const duracaoRef = useRef(null);
  const pausadoRef = useRef(null);
  const aplicarAteRef = useRef(0);
  const syncPendenteRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const startAtRef = useRef(startAt);
  startAtRef.current = startAt;
  const carregadoRef = useRef(false);
  // O efeito 1 nao depende de `partyActive`/`send`: entrar ou sair da sala nao
  // pode resetar o tempo/pausa que ja' conhecemos do iframe.
  const partyRef = useRef({ active: false, send: null, isHost: false });
  partyRef.current = { active: partyActive, send, isHost: partyIsHost };

  // Efeito 1: ouvir o iframe, guardar o estado local e reportar progresso.
  useEffect(() => {
    if (!protocolo || !origem || !montado) return undefined;
    const iframe = iframeRef.current;
    if (!iframe) return undefined;
    const alvo = iframe.contentWindow;
    carregadoRef.current = false;
    tempoRef.current = null;
    duracaoRef.current = null;
    pausadoRef.current = null;
    aplicarAteRef.current = 0;
    syncPendenteRef.current = 0;

    const registador = criarRegistadorProgresso((p, d) => onProgressRef.current?.(p, d));
    const enviar = (msg) => alvo?.postMessage(msg, origem);

    const aoCarregar = () => {
      carregadoRef.current = true;
      if (protocolo !== "vidrift") return;
      // Pede tempo/pausa e retoma no minuto guardado, se houver.
      enviar({ type: "vidrift:get-state" });
      const inicio = Number(startAtRef.current);
      if (Number.isFinite(inicio) && inicio > 1) {
        enviar({ type: "vidrift:resume", currentTime: inicio });
      }
    };
    // O `load` dispara sempre depois do efeito (o iframe foi criado neste
    // commit); enviar antes disso dava um aviso de origin (about:blank ainda
    // tem o origin da app), por isso so' se fala com o iframe no `load`.
    iframe.addEventListener("load", aoCarregar);

    // Emitir um evento local para o Watch Party (ignorando ecos de comandos
    // remotos que ainda estao a chegar do iframe).
    const emitirParty = (acao, tempo) => {
      const p = partyRef.current;
      if (!p.active || !p.send) return;
      if (Date.now() < aplicarAteRef.current) return;
      if (typeof tempo !== "number" || !Number.isFinite(tempo)) return;
      if (p.isHost) p.send("playback", { action: acao, time: tempo });
      // O convidado nao manda na reproducao: pergunta o estado ao host.
      else p.send("sync-request", {});
    };

    const aoReceber = (e) => {
      if (e.source !== alvo || e.origin !== origem) return;
      const ev = lerMensagemEmbed(protocolo, e.data);
      if (!ev) return;

      if (ev.tempo != null) tempoRef.current = ev.tempo;
      if (ev.duracao != null) duracaoRef.current = ev.duracao;

      if (ev.acao === "estado") {
        pausadoRef.current = ev.pausado;
        // Responde a um sync-request que ficou a espera deste estado.
        if (syncPendenteRef.current && Date.now() - syncPendenteRef.current < 5000) {
          syncPendenteRef.current = 0;
          const p = partyRef.current;
          if (p.isHost && p.active && p.send && tempoRef.current != null) {
            p.send("playback", {
              action: ev.pausado ? "pause" : "play",
              time: tempoRef.current,
            });
          }
        }
        return;
      }

      if (ev.acao === "play") pausadoRef.current = false;
      else if (ev.acao === "pause") pausadoRef.current = true;

      if (ev.acao === "progresso") {
        registador.ver(ev.tempo, ev.duracao ?? duracaoRef.current, false);
      } else if (ev.acao === "pause" || ev.acao === "seek") {
        registador.ver(ev.tempo ?? tempoRef.current, ev.duracao ?? duracaoRef.current, true);
      } else if (ev.acao === "fim") {
        const pos = ev.tempo ?? tempoRef.current ?? ev.duracao ?? duracaoRef.current;
        registador.ver(pos, ev.duracao ?? duracaoRef.current ?? pos, true);
      }

      if (ev.acao === "play" || ev.acao === "pause" || ev.acao === "seek") {
        const tempo = ev.tempo ?? tempoRef.current ?? (ev.acao === "play" ? 0 : null);
        emitirParty(ev.acao, tempo);
      }
    };
    window.addEventListener("message", aoReceber);

    return () => {
      window.removeEventListener("message", aoReceber);
      iframe.removeEventListener("load", aoCarregar);
      carregadoRef.current = false;
      // Sair da ficha a meio: guarda a ultima posicao conhecida.
      registador.finalizar();
    };
  }, [protocolo, origem, montado, reloadKey, iframeRef]);

  // Efeito 2: quando o `startAt` chega depois do iframe montado, retoma no
  // VidRift. (O VixSrc leva `startAt` no próprio URL, ver `adicionarInicioNoEmbed`.)
  useEffect(() => {
    if (protocolo !== "vidrift" || !origem || !montado || !carregadoRef.current) return;
    const inicio = Number(startAt);
    if (!Number.isFinite(inicio) || inicio <= 1) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: "vidrift:resume", currentTime: inicio },
      origem
    );
  }, [protocolo, origem, startAt, montado, reloadKey, iframeRef]);

  // Efeito 3: Watch Party — o host responde a `sync-request` e aplica os seus
  // proprios eventos (efeito 1); o convidado aplica os comandos do host no
  // VidRift e pede o estado quando entra ou quando o iframe mexe sozinho.
  useEffect(() => {
    if (!protocolo || !origem || !partyActive || !send || !subscribe) return undefined;
    const enviar = (msg) => iframeRef.current?.contentWindow?.postMessage(msg, origem);

    const off = subscribe((payload) => {
      if (!payload) return;
      if (payload.kind === "sync-request") {
        // So' o host responde com o estado conhecido: e' a referencia da sala.
        if (!partyIsHost) return;
        if (tempoRef.current != null && typeof pausadoRef.current === "boolean") {
          send("playback", {
            action: pausadoRef.current ? "pause" : "play",
            time: tempoRef.current,
          });
        } else if (protocolo === "vidrift") {
          syncPendenteRef.current = Date.now();
          enviar({ type: "vidrift:get-state" });
        }
        return;
      }
      if (payload.kind !== "playback") return;
      // O host e' a referencia: nao obedece a comandos de convidados.
      if (partyIsHost) return;
      if (protocolo !== "vidrift") return; // o VixSrc nao tem comandos de entrada
      const { action, time } = payload.data || {};
      const cmds = comandosWatchParty(protocolo, action, time, tempoRef.current);
      if (!cmds.length) return;
      aplicarAteRef.current = Date.now() + 500;
      const t = Number(time);
      if (Number.isFinite(t)) tempoRef.current = t;
      if (action === "play") pausadoRef.current = false;
      else if (action === "pause") pausadoRef.current = true;
      for (const msg of cmds) enviar(msg);
    });

    // Herdou o papel de host (o anterior saiu) ou entrou como host com o
    // estado ja' conhecido: publica-o para os convidados alinharem com este
    // player. O VixSrc nao reporta estado (`tempoRef.current` fica null), por
    // isso so' o VidRift publica aqui.
    if (partyIsHost && tempoRef.current != null && typeof pausadoRef.current === "boolean") {
      send("playback", {
        action: pausadoRef.current ? "pause" : "play",
        time: tempoRef.current,
      });
    }

    // O convidado pergunta o estado ao host (varias vezes, porque o player do
    // host pode ainda nao estar montado). Igual ao `useVideoSync`.
    const timers = [];
    if (!partyIsHost) {
      for (const ms of [0, 600, 1500, 3000]) {
        timers.push(setTimeout(() => send("sync-request", {}), ms));
      }
    }

    return () => {
      timers.forEach(clearTimeout);
      off?.();
    };
  }, [protocolo, origem, partyActive, partyIsHost, send, subscribe, iframeRef]);
}
