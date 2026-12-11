import { useEffect, useState } from "react";
import { api } from "../api/client.js";

// Sub/dub por episodio (anime).
//
// Vem do catalogo do Anikoto, que ja' guarda `{ sub, dub }` por episodio. A
// rota e' publica e cacheia no servidor; aqui so' se faz o pedido uma vez por
// titulo e transforma-se a lista num mapa por numero de episodio.
//
// Devolve `null` enquanto nao se sabe (nao e' o mesmo que "nao tem audio") e
// um Map quando a resposta chega. Um erro deixa `null`: sem etiquetas, a lista
// continua a funcionar.
export function useAudiosAnime(details) {
  const [porEpisodio, setPorEpisodio] = useState(null);
  const mal = details?.isAnime && !details.isMovie ? details.malId : null;

  useEffect(() => {
    setPorEpisodio(null);
    if (!mal) return undefined;
    let vivo = true;
    api
      .animeAudios(mal)
      .then((d) => {
        if (!vivo) return;
        const mapa = new Map();
        for (const e of d.episodios || []) {
          const n = Number(e.episode);
          if (Number.isFinite(n)) mapa.set(n, { sub: Boolean(e.sub), dub: Boolean(e.dub) });
        }
        setPorEpisodio(mapa);
      })
      .catch(() => {
        if (vivo) setPorEpisodio(null);
      });
    return () => {
      vivo = false;
    };
  }, [mal]);

  return porEpisodio;
}
