// Diario: marcar como visto (filme) / concluir o episodio (serie e anime).
import { useState } from "react";
import { api } from "../api/client.js";
import { useLibrary } from "../library/LibraryContext.jsx";

export function useDiario({ details, season, episode, t, nextEpisodePos }) {
  const lib = useLibrary();
  const [finishing, setFinishing] = useState(false);
  const [finishMsg, setFinishMsg] = useState(null);
  const isMovieLike = details?.isMovie || details?.type === "movie";

  // Marca como acabado (filme) / conclui o episodio atual (serie/anime).
  async function markFinished() {
    if (!details || finishing) return;
    setFinishing(true);
    setFinishMsg(null);
    try {
      if (isMovieLike) {
        await api.progressFinish({
          type: details.type,
          tmdbId: details.id,
          title: details.title,
          poster: details.poster,
        });
        // Filme de anime: o `type` e' "anime", e' este campo que diz ao
        // servidor que e' um filme (para o feed nao dizer "viu a serie").
        // Pelo mapa partilhado (`saveEntry`) para a ficha e o menu do player
        // verem o visto sem recarregar; uma falha aqui nao estraga o diario.
        await lib.saveEntry(details, { watched: true }).catch(() => {});
      } else {
        // `next` e' { season, episode } (avancar), { fim: true } (ultimo
        // episodio) ou null (lista ainda por carregar). O caso null fica no
        // MESMO episodio, a ver: sem episodio seguinte o servidor fechava a
        // serie e o titulo saia do "Continua a ver". Nao saber nao e' acabar.
        const next = nextEpisodePos();
        const avancar = next && next.fim !== true;
        const incerto = next === null;
        await api.progressFinish({
          type: details.type,
          tmdbId: details.id,
          title: details.title,
          poster: details.poster,
          season: details.type === "tv" ? season : null,
          episode,
          nextSeason: avancar
            ? next.season
            : incerto && details.type === "tv"
              ? season
              : null,
          nextEpisode: avancar ? next.episode : incerto ? episode : null,
        });
        if (details.isAnime && details.malId) {
          api.malScrobble(details.malId, episode).catch(() => {});
          // Se o MAL nao esta ligado, marca no AniList (quando este estiver ligado).
          api.anilistScrobble(details.malId, episode).catch(() => {});
        }
      }
      setFinishMsg(t("Guardado no diário."));
      return true;
    } catch {
      setFinishMsg(t("Não foi possível guardar."));
      return false;
    } finally {
      setFinishing(false);
    }
  }

  return { finishing, finishMsg, isMovieLike, markFinished };
}