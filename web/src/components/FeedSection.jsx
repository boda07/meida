// O feed de visionamentos dentro do perfil.
import { Link } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";
import { useAtividade } from "../activity/useAtividade.js";
import ActivityList from "./ActivityList.jsx";

/**
 * @param {object} p
 * @param {string} p.username perfil a mostrar
 */
export default function FeedSection({ username = null }) {
  const t = useT();
  const { items, loading, loadingMore, error, hasMore, carregarMais } = useAtividade({
    username,
  });

  const empty = username ? (
    <p className="muted">
      {t("Ainda não há atividade. Marca um episódio ou um filme como visto e aparece aqui.")}
    </p>
  ) : (
    <div className="feed-empty">
      <p>{t("Ainda não há atividade por aqui.")}</p>
      <p className="muted">
        {t("Segue pessoas para veres o que andam a ver.")}
      </p>
      <Link className="modal-btn" to="/users">
        {t("Descobrir pessoas")}
      </Link>
    </div>
  );

  return (
    <section className="feed feed-profile">
      <ActivityList
        items={items}
        loading={loading}
        error={error}
        empty={empty}
      />

      {/* Na Home a lista e' curta (4). O link aparece sempre — mesmo sem
          visionamentos, pode haver notas e comentarios no feed completo. */}
      {hasMore && !loading && !error && (
        <div className="feed-more">
          <button
            className="lib-pager-btn"
            onClick={carregarMais}
            disabled={loadingMore}
          >
            {loadingMore ? t("A carregar...") : t("Carregar mais")}
          </button>
        </div>
      )}
    </section>
  );
}
