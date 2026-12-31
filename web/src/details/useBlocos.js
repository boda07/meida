// Blocos de 100 episodios (animes longos, 1000+ eps): a lista inteira de uma
// vez nao da para usar.
import { useEffect, useMemo, useState } from "react";

export const EP_BLOCK = 100;

export function useBlocos(episodes, episode) {
  const [epStart, setEpStart] = useState(0);

  // Mantem o bloco visivel alinhado com o episodio atual/selecionado.
  useEffect(() => {
    // O anime pode usar numeracao global dentro de cada temporada.
    const index = episodes.findIndex((ep) => ep.episodeNumber === episode);
    setEpStart(Math.floor(Math.max(0, index) / EP_BLOCK) * EP_BLOCK);
  }, [episode, episodes]);

  const manyEps = episodes.length > EP_BLOCK;
  const epRanges = [];
  if (manyEps) {
    for (let i = 0; i < episodes.length; i += EP_BLOCK) epRanges.push(i);
  }
  const visibleEpisodes = useMemo(
    () => manyEps ? episodes.slice(epStart, epStart + EP_BLOCK) : episodes,
    [episodes, epStart, manyEps]
  );

  return { epStart, setEpStart, manyEps, epRanges, visibleEpisodes };
}
