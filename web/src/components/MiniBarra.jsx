import { useT } from "../i18n/I18nContext.jsx";
import { useVideoState } from "./useVideoState.js";

// Barra minima do mini-player: play/pausa, progresso e tempo atual. O resto
// (titulo, fechar, abrir a ficha) vive no MiniPlayer.
function tempo(s) {
  const total = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const seg = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(seg).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

export default function MiniBarra({ videoRef }) {
  const t = useT();
  const { segundo, duracao, buffering } = useVideoState(videoRef);
  const video = videoRef.current;
  const pausado = video ? video.paused : true;
  const pct = duracao > 0 ? Math.min(100, Math.max(0, (segundo / duracao) * 100)) : 0;

  const alternar = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div className="mini-barra" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="mini-btn-play"
        onClick={alternar}
        aria-label={pausado ? t("Reproduzir") : t("Pausar vídeo")}
        title={pausado ? t("Reproduzir") : t("Pausar vídeo")}
      >
        {pausado ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        )}
      </button>
      <div className="mini-progresso" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="mini-tempo">{tempo(segundo)}</span>
      {buffering && <span className="mini-buffer" aria-hidden="true" />}
    </div>
  );
}
