import LinkFicha from "./LinkFicha.jsx";
import { useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";
import ImagemCapa from "./ImagemCapa.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { resumeLink } from "../details/retomaLink.js";
import { PlayIcon } from "./icons.jsx";
import ProgressoVisual from "./ProgressoVisual.jsx";

function posLabel(it, t) {
  if (it.episode == null) return it.type === "movie" ? t("Filme") : "";
  if (it.season != null) return t("T{s} E{e}", { s: it.season, e: it.episode });
  return t("Ep. {n}", { n: it.episode });
}

function ContinueWatchingCard({ item, onRemove, overviewLang }) {
  const t = useT();
  const cardRef = useRef(null);
  const [metadata, setMetadata] = useState(null);
  const { type, tmdbId, season, episode } = item;

  useEffect(() => {
    let active = true;
    const load = async () => {
      const episodio = type === "tv" && season != null && episode != null
        ? await api.season(tmdbId, season)
          .then(({ episodes }) => episodes.find((ep) => ep.episodeNumber === episode))
          .catch(() => null)
        : null;
      if (!active) return;
      const ficha = episodio?.still ? null : await api.details(type, tmdbId).catch(() => null);
      if (active) setMetadata({ season, episode, data: episodio, backdrop: ficha?.backdrop });
    };
    // Só pede metadados para cartões próximos da área visível.
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        load();
      }, { rootMargin: "200px" })
      : null;
    if (observer) observer.observe(cardRef.current);
    else load();
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [type, tmdbId, season, episode, overviewLang]);

  const atual = metadata?.season === season && metadata?.episode === episode ? metadata : null;
  const data = atual?.data;
  const duration = item.duration > 0 ? item.duration : data?.runtime * 60;
  const remaining = Math.ceil((duration - (item.position ?? 0)) / 60);
  const caption = [
    posLabel(item, t),
    remaining === 1 ? t("Falta 1 min") : remaining > 1 ? t("Faltam {n} min", { n: remaining }) : "",
  ].filter(Boolean).join(" · ");

  return (
    <article className="card cw-card" ref={cardRef}>
      <LinkFicha to={resumeLink(item)} className="cw-link">
        <div className="card-poster" onLoadCapture={({ target, currentTarget }) => {
          if (target.tagName !== "IMG") return;
          const ratio = target.naturalWidth / target.naturalHeight;
          currentTarget.style.setProperty("--cw-fundo", ratio > 1.9 || ratio < 1.6
            ? `url(${JSON.stringify(target.currentSrc)})` : "none");
        }}>
          <ImagemCapa
            path={data?.still || atual?.backdrop}
            alternativo={item.poster}
            formato="horizontal"
            sizes="(max-width: 538px) 226px, (max-width: 761px) 42vw, 320px"
          />
          <div className="card-scrim" />
          <div className="cw-caption">
            <span className="cw-play"><PlayIcon /></span>
            <div className="cw-copy">
              <h3 className="card-title">{item.title || t("Sem título")}</h3>
              {caption && <p className="cw-meta">{caption}</p>}
            </div>
          </div>
          <ProgressoVisual position={item.position} duration={duration} />
        </div>
      </LinkFicha>
      <button
        type="button"
        className="cw-remove"
        onClick={() => onRemove(item)}
        title={t("Remover")}
        aria-label={t("Remover de Continua a ver")}
      >
        <span aria-hidden="true">×</span>
      </button>
    </article>
  );
}

export default function ContinueWatching() {
  const t = useT();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    let active = true;
    api
      .progress()
      .then((d) => {
        if (active) setItems((d.items || []).filter((i) => i.status === "watching"));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user, settings.titleLang, t.idioma]);

  if (!user || !items.length) return null;

  function remove(it) {
    setItems((prev) => prev.filter((x) => !(x.type === it.type && x.tmdbId === it.tmdbId)));
    api.progressRemove(it.type, it.tmdbId).catch(() => {});
  }

  return (
    <section className="row">
      <div className="row-header">
        <h2 className="row-title">{t("Continua a ver")}</h2>
      </div>
      <div className="row-scroll">
        {items.map((it) => (
          <ContinueWatchingCard
            key={`${it.type}-${it.tmdbId}`}
            item={it}
            onRemove={remove}
            overviewLang={settings.overviewLang || t.idioma}
          />
        ))}
      </div>
    </section>
  );
}
