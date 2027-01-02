// Retomar a meio e contar tempo de visionamento.
//
// Duas coisas diferentes com o mesmo nome de dominio:
//   * `saved`/`startAt` — onde e' que ficaste (servidor + "Continua a ver");
//   * o diário — "comecaste a ver" ao fim de 5 minutos com uma fonte aberta.
import { useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";
import { proximoEpisodio } from "./proximoEpisodio.js";

export function useProgresso({
  user,
  details,
  season,
  episode,
  active,
  activeProviderRef,
  embeds,
  wantedSourceRef,
  setActive,
  setPlayerIndex,
  animeSeasons,
  episodes,
  resumeAtRef,
}) {
  // Retomar a meio: posicao guardada no servidor para este titulo (com o
  // episodio a que pertence, para so retomar no mesmo episodio).
  const [saved, setSaved] = useState(null); // { position, duration, season, episode }
  // Posicao do EPISODIO (tabela `episode_progress`). O `saved` so' sabe do
  // episodio atual; este sobrevive quando o progresso avanca para o 13.
  const [salvoEp, setSalvoEp] = useState(null);
  const [startAt, setStartAt] = useState(null); // passado aos players (seg.)

  // Restaura o provider guardado apenas na 1a entrada do titulo (nao volta a
  // impor ao mudar de episodio/audio durante a sessao — deixaria o user na mao).
  const restoreProviderDone = useRef(null);
  useEffect(() => {
    restoreProviderDone.current = details ? `${details.type}:${details.id}` : null;
  }, [details]);

  // startAt = posicao do "Continua a ver" (?t=) ou a guardada, mas so quando o
  // episodio atual e' o mesmo em que estivemos. Limpa ao trocar de episodio.
  useEffect(() => {
    // Sem detalhes ainda nao ha' episodio para comparar: esperar em vez de
    // consumir ja' o `?t=` (senao a retoma da URL perdia-se no primeiro render).
    if (!details) return;
    const fromUrl = resumeAtRef.current;
    resumeAtRef.current = null; // so vale na primeira abertura
    const curSeason = details?.type === "tv" ? season : null;
    const curEpisode = details?.type === "anime" || details?.type === "tv" ? episode : null;
    const matchTitulo =
      saved && (details?.type === "movie" || (saved.season === curSeason && saved.episode === curEpisode));
    // A posicao do episodio ganha a' do titulo: e' a unica que sobrevive quando
    // se passa ao episodio seguinte. A comparacao com `paraEpisodio` evita usar
    // a posicao antiga durante o render em que o episodio ja' mudou.
    const matchEpisodio =
      salvoEp &&
      salvoEp.paraEpisodio === curEpisode &&
      salvoEp.paraTemporada === curSeason &&
      salvoEp.position != null;
    const posicao = matchEpisodio ? salvoEp.position : matchTitulo ? saved.position : null;
    const dur = matchEpisodio ? salvoEp.duration ?? null : matchTitulo ? saved.duration : null;
    // Retoma a meio so se vale a pena (nao logo no inicio nem quase no fim).
    const worth = posicao != null && posicao > 20 && (dur == null || dur - posicao > 30);
    setStartAt(fromUrl || (worth ? posicao : null));
  }, [details, season, episode, saved, salvoEp, resumeAtRef]);

  // Le o progresso guardado (posicao + provider). Tem de correr depois de
  // `embeds`/`wantedSourceRef` estarem declarados (usam-nos no corpo e nas deps).
  useEffect(() => {
    if (!user || !details) {
      setSaved(null);
      return;
    }
    let cancelado = false;
    api
      .progressItem(details.type, details.id)
      .then((d) => {
        if (cancelado) return;
        const it = d.item;
        setSaved(
          it
            ? {
                status: it.status,
                position: it.position,
                duration: it.duration ?? null,
                season: details.type === "tv" ? it.season : null,
                episode: it.episode ?? null,
              }
            : null
        );
        // Restaura a fonte (provider) em que o user estava, para o "Continua a
        // ver" abrir na mesma e nao no 1o provider vivo. So na 1a entrada.
        if (it?.provider && restoreProviderDone.current === `${details.type}:${details.id}`) {
          restoreProviderDone.current = false;
          wantedSourceRef.current = it.provider;
          const match = embeds.find((e) => e.provider === it.provider);
          if (match) {
            setActive(match);
            setPlayerIndex(embeds.findIndex((e) => e.provider === it.provider));
          }
        }
      })
      .catch(() => {});
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, details, embeds]);

  // Posicao do episodio escolhido. Corre quando o episodio muda, e nao a cada
  // render: o player so' precisa dela ao abrir o video.
  useEffect(() => {
    if (!user || !details) {
      setSalvoEp(null);
      return undefined;
    }
    const curSeason = details.type === "tv" ? season : null;
    const curEpisode = details.type === "anime" || details.type === "tv" ? episode : null;
    if (curEpisode == null) {
      setSalvoEp(null);
      return undefined;
    }
    let vivo = true;
    api
      .episodeProgress(details.type, details.id, curSeason, curEpisode)
      .then((d) => {
        if (!vivo) return;
        setSalvoEp(
          d.item
            ? { ...d.item, paraEpisodio: curEpisode, paraTemporada: curSeason }
            : null
        );
      })
      .catch(() => vivo && setSalvoEp(null));
    return () => {
      vivo = false;
    };
  }, [user, details, season, episode]);

  // Diario: so considera que estas a ver depois de 5 MINUTOS com uma fonte
  // aberta (assim abrir e fechar logo nao conta). 1x por episodio/sessao. O
  // contador nao reinicia ao trocar de fonte (depende so de haver fonte ativa,
  // nao de qual).
  const startedRef = useRef(new Set());
  const hasSource = Boolean(active);
  useEffect(() => {
    if (!user || !details || !hasSource) return;
    const ep = details.isMovie ? null : episode;
    const s = details.type === "tv" ? season : null;
    const key = `${details.type}:${details.id}:${s}:${ep}`;
    if (startedRef.current.has(key)) return;
    const t = setTimeout(() => {
      startedRef.current.add(key);
      api
        .progressStart({
          type: details.type,
          tmdbId: details.id,
          title: details.title,
          poster: details.poster,
          provider: activeProviderRef.current,
          season: s,
          episode: ep,
        })
        .catch(() => {});
    }, 5 * 60 * 1000);
    return () => clearTimeout(t);
  }, [user, details, hasSource, season, episode, activeProviderRef]);

  // Proxima posicao (para avancar o "continua a ver" ao concluir um episodio).
  // A decisao vive em `proximoEpisodio.js`; `null` quer dizer "ainda nao se
  // sabe" (a lista de episodios por carregar), e nao "acabou".
  function nextEpisodePos() {
    return proximoEpisodio({
      type: details.type,
      season,
      episode,
      episodes,
      animeSeasons,
      seasons: details.seasons || [],
    });
  }

  return { saved, startAt, nextEpisodePos };
}
