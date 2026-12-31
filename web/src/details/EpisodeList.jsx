import ImagemCapa from "../components/ImagemCapa.jsx";
import { PlayIcon } from "../components/icons.jsx";
import ProgressoVisual from "../components/ProgressoVisual.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { nomeEpisodio } from "./nomes.js";

export default function EpisodeList({ episodes, selected, audioByEpisode, progress, onSelect }) {
  const t = useT();
  return (
    <div className="episode-list">
      {episodes.map((ep) => {
        const n = ep.episodeNumber;
        const audio = audioByEpisode?.get(Number(n));
        const audioLabel = [audio?.sub && "SUB", audio?.dub && "DUB"].filter(Boolean).join(" · ");
        const state = progress.get(n);
        const runtime = ep.runtime > 0 ? ep.runtime : Math.ceil(state?.duration / 60);
        return (
          <button
            type="button"
            key={n}
            className={`episode-btn ${n === selected ? "active" : ""}`}
            aria-pressed={n === selected}
            onClick={() => onSelect(n)}
          >
            <span className="ep-thumb">
              <PlayIcon />
              <ImagemCapa path={ep.still} formato="episodio" sizes="(max-width: 600px) 28vw, 160px" />
              <ProgressoVisual
                position={state?.position}
                duration={state?.duration > 0 ? state.duration : runtime * 60}
                completed={state?.completed}
              />
            </span>
            <span className="ep-copy">
              <span className="ep-heading">
                <span className="ep-num">{n}.</span>
                <span className="ep-name">{nomeEpisodio(ep.name, t) || t("Episódio {n}", { n })}</span>
                {runtime > 0 && <span className="ep-runtime">{t("{n} min", { n: runtime })}</span>}
                {audioLabel && <span className="ep-audio">{audioLabel}</span>}
              </span>
              {ep.overview && <span className="ep-overview">{ep.overview}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
