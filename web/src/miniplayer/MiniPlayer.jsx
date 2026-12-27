import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useMiniPlayer } from "./MiniPlayerContext.jsx";

// O HlsPlayer (com controlos, gestos e legendas) so' faz falta quando ha um
// video no mini-player. Em import estatico entrava no bundle principal e era
// descarregado na Home e na ficha sem nunca ser usado.
const HlsPlayer = lazy(() => import("../components/HlsPlayer.jsx"));

// Mini-player flutuante: aparece quando se sai de uma ficha com o video nativo
// a dar. Usa o mesmo HlsPlayer em modo `mini` (mesmo motor HLS, legendas e
// recuperacao de erros) e guarda a posicao para "Abrir na ficha" retomar no
// mesmo segundo (?s=&e=&t=).
export default function MiniPlayer() {
  const { mini, fechar } = useMiniPlayer();
  if (!mini) return null;
  return <MiniPlayerConteudo key={mini.idUnico} mini={mini} fechar={fechar} />;
}

function MiniPlayerConteudo({ mini, fechar }) {
  const t = useT();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [erro, setErro] = useState(false);
  const [key, setKey] = useState(0);
  const tempoRef = useRef(Number(mini.tempo) || 0);

  const titulo = mini.title || mini.titulo || t("Mini-player");

  const progresso = useCallback(
    (position, duration) => {
      tempoRef.current = position || 0;
      if (!user || !mini.tipo || mini.id == null) return;
      api
        .progressPosition({
          type: mini.tipo,
          tmdbId: mini.id,
          title: mini.title || mini.titulo || "",
          poster: mini.poster || null,
          season: mini.season ?? null,
          episode: mini.episode ?? null,
          position,
          duration,
          provider: mini.provider || null,
        })
        .catch(() => {});
    },
    [user, mini]
  );

  const abrirFicha = () => {
    const q = new URLSearchParams();
    if (mini.season != null) q.set("s", String(mini.season));
    if (mini.episode != null) q.set("e", String(mini.episode));
    if (tempoRef.current > 0) q.set("t", String(Math.floor(tempoRef.current)));
    fechar();
    const base =
      "/details/" +
      encodeURIComponent(mini.tipo || "movie") +
      "/" +
      encodeURIComponent(mini.id);
    const query = q.toString();
    navigate(query ? `${base}?${query}` : base);
  };

  return (
    <div className="mini-player" role="region" aria-label={t("Mini-player")}>
      <div className="mini-cabeca">
        <button
          type="button"
          className="mini-titulo"
          onClick={abrirFicha}
          title={t("Abrir na ficha")}
        >
          {titulo}
        </button>
        <button
          type="button"
          className="mini-fechar"
          onClick={fechar}
          title={t("Fechar")}
          aria-label={t("Fechar")}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <Suspense fallback={null}>
        <HlsPlayer
          key={key}
          mini
          sources={mini.sources}
          subtitles={mini.subtitles || []}
          startAt={tempoRef.current}
          fonte={mini.fonte || ""}
          tipo={mini.tipo || ""}
          id={mini.id ?? ""}
          season={mini.season ?? null}
          episode={mini.episode ?? null}
          titulo={mini.title || mini.titulo || ""}
          onProgress={progresso}
          onErro={() => setErro(true)}
          erro={erro ? mini.fonte || titulo : null}
          onTentar={() => {
            setErro(false);
            setKey((k) => k + 1);
          }}
        />
      </Suspense>
    </div>
  );
}
