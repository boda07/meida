// Pagina de uma colecao de filmes (\"Parte de X\" na ficha): nome, sinopse e
// os filmes que lhe pertencem, pela ordem do TMDB.
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, imageUrl } from "../api/client.js";
import MediaCard from "../components/MediaCard.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";

export default function Collection() {
  const { id } = useParams();
  const t = useT();
  const { settings } = useSettings();
  const [colecao, setColecao] = useState(null);
  const [erro, setErro] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true;
    setLoading(true);
    setErro(null);
    setColecao(null);
    api
      .collection(id)
      .then((d) => {
        if (vivo) setColecao(d);
      })
      .catch((e) => {
        if (vivo) setErro(e.message);
      })
      .finally(() => {
        if (vivo) setLoading(false);
      });
    return () => {
      vivo = false;
    };
  }, [id, tentativa, settings.titleLang, settings.overviewLang, t.idioma]);

  if (loading) return <LoadingStatus>{t("A carregar")}</LoadingStatus>;
  if (erro) {
    return (
      <div className="sub-page collection-page status error">
        <p>{t("Não consegui carregar esta coleção.")}</p>
        <button
          type="button"
          className="btn ghost"
          onClick={() => setTentativa((n) => n + 1)}
        >
          {t("Tentar de novo")}
        </button>
      </div>
    );
  }
  if (!colecao) return null;

  const backdrop = imageUrl(colecao.backdrop, "w1280");
  const poster = imageUrl(colecao.poster, "w342");
  const filmes = colecao.parts || [];

  return (
    <div className="sub-page collection-page">
      {backdrop && (
        <div
          className="collection-backdrop"
          style={{ backgroundImage: `url(${backdrop})` }}
          aria-hidden="true"
        />
      )}
      <header className="collection-head">
        {poster && <img className="collection-poster" src={poster} alt="" />}
        <div className="collection-info">
          <p className="collection-etiqueta">{t("Coleção")}</p>
          <h1 className="collection-nome">{colecao.name}</h1>
          {colecao.overview && <p className="collection-sinopse">{colecao.overview}</p>}
        </div>
      </header>

      <section className="collection-filmes" aria-label={t("Filmes da coleção")}>
        <h2 className="row-title">{t("Filmes da coleção")}</h2>
        {filmes.length > 0 ? (
          <div className="grid all-grid">
            {filmes.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="muted">{t("Esta coleção ainda não tem filmes.")}</p>
        )}
      </section>
    </div>
  );
}
