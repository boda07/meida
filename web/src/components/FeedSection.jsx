// O feed de atividade com o seu proprio estado e cabecalho.
//
// Usado em dois sitios:
//   * Home, como conteudo principal (`showHeader`);
//   * perfil, dentro da aba "Atividade" (`username`).
//
// A lista em si e' `ActivityList` (sem estado); este componente so' liga o
// gancho ao desenho.
import { Link } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";
import { useAtividade } from "../activity/useAtividade.js";
import { cortarParaHome } from "../activity/limiteHome.js";
import ActivityList from "./ActivityList.jsx";

/**
 * @param {object} p
 * @param {string|null} [p.username]  perfil a mostrar (null = feed da Home)
 * @param {boolean} [p.showHeader]  cabecalho grande + lista curta (Home)
 * @param {string} [p.perfil]  username de quem esta' a ver, para o "Ver toda a
 *   atividade" levar ao proprio perfil
 */
export default function FeedSection({ username = null, showHeader = false, perfil = "" }) {
  const t = useT();
  const { items, loading, loadingMore, error, hasMore, carregarMais } = useAtividade({
    username,
  });
  const visiveis = cortarParaHome(items, showHeader);
  const haMais = (items || []).length > visiveis.length || hasMore;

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
    <section className={`feed ${showHeader ? "feed-home" : "feed-profile"}`}>
      {showHeader && (
        <header className="feed-head">
          <div>
            <p className="feed-eyebrow">{t("A tua rede")}</p>
            <h1 className="feed-title">{t("O que andam a ver")}</h1>
            <p className="feed-sub">{t("A atividade recente de quem segues.")}</p>
          </div>
          <Link className="feed-people-link" to="/users">
            {t("Descobrir pessoas")}
          </Link>
        </header>
      )}

      <ActivityList
        items={visiveis}
        loading={loading}
        error={error}
        empty={empty}
        tamanhoAvatar={showHeader ? 32 : 40}
      />

      {/* Na Home a lista e' curta (4): quem quer o historico vai ao perfil, que
          tem a lista toda e o "Carregar mais". */}
      {showHeader && haMais && perfil ? (
        <div className="feed-more">
          <Link className="feed-ver-tudo" to={`/u/${encodeURIComponent(perfil)}`}>
            {t("Ver toda a atividade")}
          </Link>
        </div>
      ) : null}

      {!showHeader && hasMore && !loading && !error && (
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
