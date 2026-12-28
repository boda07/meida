// Watch Party: sincroniza temporada/episodio/separador E a fonte escolhida.
// **O host e' a referencia:** so' ele envia `session` (ao mudar e em resposta
// a um `hello`); os convidados so' aplicam. Antes qualquer membro enviava a
// sessao — e um convidado a entrar podia trocar a fonte do host pela sua.
import { useEffect, useRef } from "react";

function inteiroOuNulo(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

// Dados da sessao ja' limpos (o servidor recusa tipos estranhos).
function sessaoDe(season, episode, mode, active) {
  return {
    season: inteiroOuNulo(season),
    episode: inteiroOuNulo(episode),
    mode: typeof mode === "string" && mode ? mode : null,
    provider: typeof active?.provider === "string" && active.provider ? active.provider : null,
  };
}

export function useWatchPartySync({
  party,
  season,
  episode,
  mode,
  active,
  embeds,
  wantedSourceRef,
  setSeason,
  setEpisode,
  setMode,
  setActive,
  setPlayerIndex,
}) {
  // Enquanto aplicamos um "session" recebido, nao o devolvemos ao host: senao
  // ficavam os dois a responder um ao outro.
  const applyingUntil = useRef(0);
  const isHost = Boolean(party?.isHost);

  useEffect(() => {
    if (!party?.active) return;
    const host = Boolean(party.isHost);
    return party.subscribe((p) => {
      if (p.kind === "hello") {
        // Membro novo entrou: o host manda a sessao onde esta agora.
        if (host) party.send("session", sessaoDe(season, episode, mode, active));
        return;
      }
      if (p.kind !== "session") return;
      // O host nao obedece a sessao de um convidado.
      if (host) return;
      applyingUntil.current = Date.now() + 400;
      const d = p.data || {};
      if (d.season != null) setSeason(d.season);
      if (d.episode != null) setEpisode(d.episode);
      if (d.mode) setMode(d.mode);
      if (d.provider) {
        // Guarda para aplicar quando as fontes carregarem; aplica ja se possivel.
        wantedSourceRef.current = d.provider;
        const match = embeds.find((e) => e.provider === d.provider);
        if (match) {
          setActive(match);
          setPlayerIndex(embeds.findIndex((e) => e.provider === d.provider));
        }
      }
    });
  }, [party, season, episode, mode, embeds, active, wantedSourceRef, setSeason, setEpisode, setMode, setActive, setPlayerIndex]);

  useEffect(() => {
    if (!party?.active || !isHost) return;
    if (Date.now() < applyingUntil.current) return;
    party.send("session", sessaoDe(season, episode, mode, active));
  }, [party, isHost, season, episode, mode, active]);
}
