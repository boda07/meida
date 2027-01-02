import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { api, imageUrl } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import { PlayIcon } from "./icons.jsx";
import { abrirComTransicaoCapa } from "../details/transicaoCapa.js";

export default function PreviaCartao({ item, rank, path, anchor, quickAction, quickLabel, onEnter, onLeave }) {
  const t = useT();
  const navigate = useNavigate();
  const panel = useRef(null);
  const [details, setDetails] = useState(null);
  const [top, setTop] = useState(anchor.top);
  const [brokenImage, setBrokenImage] = useState(null);
  const genreNames = details?.genres?.length ? details.genres : item.genres;
  const genres = Array.isArray(genreNames)
    ? genreNames.filter((name) => typeof name === "string" && name.trim()).slice(0, 3)
    : [];
  const image = imageUrl(details?.backdrop || item.backdrop, "w500");
  const poster = imageUrl(item.poster || details?.poster, "w342");
  const src = brokenImage === image || !image ? poster : image;
  const abrirFicha = (event) => abrirComTransicaoCapa(
    event, navigate, path, item.title, panel.current?.querySelector(".card-preview-image img")
  );

  useEffect(() => {
    if (item.backdrop && Array.isArray(item.genres) && item.genres.some((name) => typeof name === "string")) return;
    let active = true;
    api.details(item.type, item.id).then((data) => {
      if (active) setDetails(data);
    }).catch(() => {});
    return () => { active = false; };
  }, [item.backdrop, item.genres, item.type, item.id]);

  useLayoutEffect(() => {
    const height = panel.current.offsetHeight;
    setTop(Math.max(12, Math.min(anchor.bottom - height, window.innerHeight - height - 12)));
  }, [anchor.bottom, genres.length]);

  return createPortal(
    <aside
      className="card-preview"
      ref={panel}
      style={{ left: anchor.left, top, width: anchor.width }}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      <Link to={path} className="card-preview-image" aria-label={t("Ver detalhes")} onClick={abrirFicha}>
        {src && <img key={src} src={src} alt="" onError={() => setBrokenImage(src)} hidden={brokenImage === src} />}
        {rank && <strong className="preview-rank">#{rank}</strong>}
      </Link>
      <div className="card-preview-info">
        <h3>{item.title}</h3>
        {genres.length > 0 && <p>{genres.join(" · ")}</p>}
        <div className="card-preview-actions">
          <Link className="btn-play" to={{ pathname: path, search: "?play=1&resume=1" }}>
            <PlayIcon />
            {t("Reproduzir")}
          </Link>
          <Link className="btn-info" to={path} onClick={abrirFicha}>{t("Ver detalhes")}</Link>
          {quickAction && (
            <button type="button" className="btn-info" onClick={quickAction} title={quickLabel} aria-label={quickLabel}>
              <span aria-hidden="true">{quickLabel === t("Marcar como visto") ? "✓" : "+"}</span>
            </button>
          )}
        </div>
      </div>
    </aside>,
    document.body
  );
}
