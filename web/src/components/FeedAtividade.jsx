// A lista do feed social. Componente burro: recebe os eventos e desenha.
//
// Usa as classes da atividade (avatar, linha, cartaz, tempo) para o feed novo
// nao parecer outra app. O que muda e' o texto (fraseDoEvento) e o comentario,
// que ganha uma citacao por baixo.
import { Link } from "react-router-dom";
import { imageUrl } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import { haQuanto, quandoCompleto } from "../lib/tempo.js";
import { linkDoEvento } from "../lib/feed.js";
import { fraseDoEvento } from "../activity/fraseEvento.jsx";
import Avatar from "./Avatar.jsx";
import LoadingStatus from "./LoadingStatus.jsx";

export default function FeedAtividade({ items, loading, error, empty }) {
  const t = useT();

  if (loading) return <LoadingStatus>{t("A carregar o feed")}</LoadingStatus>;
  if (error) {
    return (
      <p className="status error">
        {t("Não foi possível carregar o feed: {erro}", { erro: error })}
      </p>
    );
  }
  if (!items || items.length === 0) {
    return empty || <p className="muted">{t("Ainda não há atividade.")}</p>;
  }

  return (
    <ol className="activity-list">
      {items.map((it) => {
        const poster = imageUrl(it.poster, "w154");
        const href = linkDoEvento(it);
        const comentario = it.event === "comment" ? it.comment?.body : null;
        return (
          <li
            key={it.id}
            className={`activity-item ${it.event === "comment" ? "activity-item-comment" : ""}`}
          >
            <Link
              className="activity-avatar"
              to={`/u/${encodeURIComponent(it.user?.username || "")}`}
              aria-hidden="true"
              tabIndex={-1}
            >
              <Avatar
                avatar={it.user?.avatar}
                name={it.user?.username || "?"}
                size={40}
                userId={it.user?.id}
              />
            </Link>

            <div className="activity-body">
              <p className="activity-line">{fraseDoEvento(it, t)}</p>
              {comentario ? (
                <Link className="activity-comment" to={href}>
                  “{comentario}”
                </Link>
              ) : null}
              <time
                className="activity-time"
                dateTime={it.at || undefined}
                title={quandoCompleto(it.at)}
              >
                {haQuanto(it.at)}
              </time>
            </div>

            <Link
              className={`activity-poster ${poster ? "" : "activity-poster-empty"}`}
              to={href}
              aria-hidden="true"
              tabIndex={-1}
            >
              {poster ? (
                <img src={poster} alt="" loading="lazy" />
              ) : (
                <span>{(it.title || "?").slice(0, 1).toUpperCase()}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
