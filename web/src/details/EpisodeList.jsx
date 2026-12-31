import { useEffect, useRef, useState } from "react";
import ImagemCapa from "../components/ImagemCapa.jsx";
import { CheckIcon, PlayIcon } from "../components/icons.jsx";
import ProgressoVisual from "../components/ProgressoVisual.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { nomeEpisodio } from "./nomes.js";

export default function EpisodeList({
  episodes, selected, audioByEpisode, progress, onSelect, fallbackImage,
  fallbackRuntime, headingId, seasonPicker, loading, children,
}) {
  const t = useT();
  const fila = useRef(null);
  const atual = useRef(null);
  const [scroll, setScroll] = useState({ esquerda: false, direita: false });

  function mostrarSelecionado(el, botao) {
    if (!botao) return;
    const limites = el.getBoundingClientRect();
    const item = botao.getBoundingClientRect();
    if (item.left < limites.left || item.right > limites.right) {
      el.scrollLeft += item.left - limites.left - 4;
    }
  }

  function medirFila(el) {
    const esquerda = el.scrollLeft > 2;
    const direita = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setScroll((anterior) => anterior.esquerda === esquerda && anterior.direita === direita
      ? anterior
      : { esquerda, direita });
  }

  useEffect(() => {
    const el = fila.current;
    if (!el) return;
    medirFila(el);
    const observer = new ResizeObserver(() => {
      mostrarSelecionado(el, atual.current);
      medirFila(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [episodes, loading]);

  useEffect(() => {
    const el = fila.current;
    const botao = atual.current;
    if (!el) return;
    if (!botao) {
      el.scrollLeft = 0;
      return;
    }
    mostrarSelecionado(el, botao);
  }, [episodes, selected, loading]);
  function mover(direcao) {
    const el = fila.current;
    if (!el || !(direcao < 0 ? scroll.esquerda : scroll.direita)) return;
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direcao * el.clientWidth * 0.85, behavior: suave ? "smooth" : "auto" });
  }
  return (
    <div className="episode-strip">
      <header className="ficha-section-head">
        <h2 id={headingId}>{t("Episódios")}</h2>
        <div className="episode-tools">
          {seasonPicker}
          {(scroll.esquerda || scroll.direita) && !loading && episodes.length > 0 && (
            <div className="episode-arrows">
              <button type="button" className="icon-btn" onClick={() => mover(-1)} aria-disabled={!scroll.esquerda} aria-label={t("Scroll esquerda")}>‹</button>
              <button type="button" className="icon-btn" onClick={() => mover(1)} aria-disabled={!scroll.direita} aria-label={t("Scroll direita")}>›</button>
            </div>
          )}
        </div>
      </header>
      {children}
      {loading ? (
        <p className="episode-placeholder" role="status">{t("A carregar episódios…")}</p>
      ) : episodes.length === 0 ? (
        <p className="episode-placeholder">{t("Sem episódios disponíveis.")}</p>
      ) : (
      <div className="episode-list" ref={fila} onScroll={(event) => medirFila(event.currentTarget)}>
        {episodes.map((ep) => {
          const n = ep.episodeNumber;
          const audio = audioByEpisode?.get(Number(n));
          const audioLabel = [audio?.sub && "SUB", audio?.dub && "DUB"].filter(Boolean).join(" · ");
          const state = progress.get(n);
          const runtime = ep.runtime > 0 ? ep.runtime : Math.ceil(state?.duration / 60) || fallbackRuntime;
          return (
            <button
              type="button"
              key={n}
              ref={n === selected ? atual : null}
              className={`episode-btn ${n === selected ? "active" : ""}`}
              aria-pressed={n === selected}
              onClick={() => onSelect(n)}
            >
              <span className="ep-thumb">
                <span className="ep-placeholder-icon" aria-hidden="true"><PlayIcon /></span>
                <ImagemCapa
                  path={ep.still}
                  alternativo={fallbackImage}
                  formato="episodio"
                  formatoAlternativo="horizontal"
                  sizes="(max-width: 700px) clamp(185px, 71vw, 320px), (max-width: 1050px) 30vw, min(350px, 23vw)"
                />
                <span className="ep-num">E{n}</span>
                {state?.completed && <span className="ep-visto" title={t("Episódio visto")}><CheckIcon /></span>}
                {runtime > 0 && <span className="ep-runtime">{t("{n} min", { n: runtime })}</span>}
                {!state?.completed && (
                  <ProgressoVisual
                    position={state?.position}
                    duration={state?.duration > 0 ? state.duration : runtime * 60}
                  />
                )}
              </span>
              <span className="ep-copy">
                <span className="ep-heading">
                  <span className="ep-name">{nomeEpisodio(ep.name, t) || t("Episódio {n}", { n })}</span>
                  {audioLabel && <span className="ep-audio">{audioLabel}</span>}
                </span>
                {ep.overview && <span className="ep-overview">{ep.overview}</span>}
              </span>
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
}
