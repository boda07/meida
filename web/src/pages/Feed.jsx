// O feed da rede: o que as pessoas que segues viram, avaliaram e comentaram.
//
// A Home mostra um resumo so' de visionamentos. Esta pagina e' a lista completa
// (com paginacao) e junta as tres accoes que fazem a rede parecer viva.
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useAtividade } from "../activity/useAtividade.js";
import FeedAtividade from "../components/FeedAtividade.jsx";

export default function Feed() {
  const t = useT();
  const { user } = useAuth();
  const { items, loading, loadingMore, error, hasMore, carregarMais } = useAtividade({
    social: true,
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="feed-page">
        <header className="feed-head">
          <div>
            <p className="feed-eyebrow">{t("A tua rede")}</p>
            <h1 className="feed-title">{t("O que andam a fazer")}</h1>
          </div>
          <Link className="feed-people-link" to="/users">
            {t("Descobrir pessoas")}
          </Link>
        </header>
        <p className="muted">
          {t("Entra para ver o que as pessoas que segues andam a ver.")}
        </p>
        <Link className="modal-btn" to="/login">
          {t("Entrar")}
        </Link>
      </div>
    );
  }

  const empty = (
    <div className="feed-empty">
      <p>{t("Ainda não há atividade de quem segues.")}</p>
      <p className="muted">
        {t("Segue pessoas para veres o que andam a ver, avaliar e comentar.")}
      </p>
      <Link className="modal-btn" to="/users">
        {t("Descobrir pessoas")}
      </Link>
    </div>
  );

  return (
    <div className="feed-page">
      <header className="feed-head">
        <div>
          <p className="feed-eyebrow">{t("A tua rede")}</p>
          <h1 className="feed-title">{t("O que andam a fazer")}</h1>
          <p className="feed-sub">
            {t("O que as pessoas que segues viram, avaliaram e comentaram.")}
          </p>
        </div>
        {items?.length > 0 && (
          <Link className="feed-people-link" to="/users">
            {t("Descobrir pessoas")}
          </Link>
        )}
      </header>

      <FeedAtividade items={items} loading={loading} error={error} empty={empty} />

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
    </div>
  );
}
