// Página de pessoa: TMDB para filmes/séries, AniList para anime.
// Mostra foto, nome, funções, nascimento, biografia e filmografia.
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api, imageUrl } from "../api/client.js";
import FilmografiaPessoa from "../components/FilmografiaPessoa.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { iniciais } from "../components/creditosUtils.js";
import { lerOrigemPessoa } from "../lib/origemPessoa.js";
import { useT } from "../i18n/I18nContext.jsx";

function formatarData(iso, idioma) {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat(idioma === "en" ? "en-GB" : "pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export default function Person() {
  const t = useT();
  const { source, id } = useParams();
  const location = useLocation();
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true;
    setLoading(true);
    setError(null);
    setPerson(null);
    api.person(source, id)
      .then((d) => {
        if (vivo) setPerson(d);
      })
      .catch((e) => {
        if (vivo) setError(e.message);
      })
      .finally(() => {
        if (vivo) setLoading(false);
      });
    return () => {
      vivo = false;
    };
  }, [source, id, tentativa]);

  if (loading) return <LoadingStatus>{t("A carregar a pessoa")}</LoadingStatus>;
  if (error) return (
    <div className="status error">
      <p>{t("Não consegui carregar esta pessoa.")}</p>
      <button type="button" className="btn ghost" onClick={() => setTentativa((n) => n + 1)}>{t("Tentar de novo")}</button>
    </div>
  );
  if (!person) return null;

  const foto = imageUrl(person.image, "h632");
  const nascimento = formatarData(person.birthday, t.idioma);
  const bio = String(person.biography || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const filmografia = person.filmography || [];
  const origem = lerOrigemPessoa(location.state);
  const textoVoltar = origem ? t("Voltar a {titulo}", { titulo: origem.titulo }) : "";

  return (
    <div className="sub-page person-page">
      {origem && (
        <Link className="btn ghost person-voltar" to={origem.path} title={textoVoltar}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span className="person-voltar-texto">{textoVoltar}</span>
        </Link>
      )}
      <header className="person-header">
        {foto ? (
          <img className="person-foto" src={foto} alt={person.name} />
        ) : (
          <div className="person-foto person-foto-vazia" aria-hidden="true">
            {iniciais(person.name)}
          </div>
        )}
        <div className="person-info">
          <h1 className="person-nome">{person.name}</h1>
          {person.roles?.length > 0 && (
            <p className="person-funcoes">{person.roles.join(" · ")}</p>
          )}
          {(nascimento || person.placeOfBirth) && (
            <dl className="person-dados">
              {nascimento && (
                <div className="person-dado">
                  <dt>{t("Nascimento")}</dt>
                  <dd>{nascimento}</dd>
                </div>
              )}
              {person.placeOfBirth && (
                <div className="person-dado">
                  <dt>{t("Local de nascimento")}</dt>
                  <dd>{person.placeOfBirth}</dd>
                </div>
              )}
            </dl>
          )}
          <section className="person-biografia" aria-label={t("Biografia")}>
            <h2 className="person-secao-titulo">{t("Biografia")}</h2>
            {bio.length > 0 ? (
              <div className="person-bio">
                {bio.map((par, i) => (
                  <p key={i}>{par}</p>
                ))}
              </div>
            ) : (
              <p className="muted">{t("Sem biografia.")}</p>
            )}
          </section>
        </div>
      </header>

      <section className="person-filmografia" aria-label={t("Filmografia")}>
        <h2 className="row-title">{t("Filmografia")}</h2>
        {filmografia.length > 0 ? (
          <FilmografiaPessoa
            key={`${person.source}-${person.id}`}
            source={person.source}
            id={person.id}
            itens={filmografia}
            nextPage={person.filmographyNextPage ?? null}
          />
        ) : (
          <p className="muted">{t("Sem filmografia.")}</p>
        )}
      </section>
    </div>
  );
}
