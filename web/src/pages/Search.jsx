import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import MediaRow from "../components/MediaRow.jsx";
import { RowsSkeleton } from "../components/Skeletons.jsx";
import { useT } from "../i18n/I18nContext.jsx";

const TYPE_FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "movie", label: "Filmes" },
  { id: "tv", label: "Séries" },
  { id: "anime", label: "Anime" },
];

export default function Search() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const { settings } = useSettings();
  const q = (params.get("q") || "").trim();
  const [texto, setTexto] = useState(q);
  const [results, setResults] = useState([]);
  // Com uma pesquisa no URL, o primeiro desenho ja' e' o esqueleto: evita o
  // instante de "Sem resultados" antes de o efeito marcar o carregamento.
  const [loading, setLoading] = useState(Boolean(q));
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState("all");

  useEffect(() => {
    setTexto(q);
  }, [q]);

  useEffect(() => {
    if (!q) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      api
        .search(q)
        .then((d) => setResults(d.results))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [q, settings.titleLang, settings.overviewLang, t.idioma]);

  function submeter(e) {
    e.preventDefault();
    const termo = texto.trim();
    if (termo) setParams({ q: termo });
    else setParams({});
  }

  // Agrupa por tipo (estilo Stremio): Filmes / Séries / Anime.
  const groups = [
    { type: "movie", label: "Filmes" },
    { type: "tv", label: "Séries" },
    { type: "anime", label: "Anime" },
  ]
    .filter((g) => typeFilter === "all" || typeFilter === g.type)
    .map((g) => ({ ...g, items: results.filter((r) => r.type === g.type) }))
    .filter((g) => g.items.length);

  return (
    <div className="sub-page search-page">
      <h2 className="row-title">{t("Pesquisar")}</h2>
      <form className="search-page-form" role="search" onSubmit={submeter}>
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={t("Títulos, pessoas, géneros")}
          aria-label={t("Títulos, pessoas, géneros")}
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="submit" className="btn">
          {t("Pesquisar")}
        </button>
      </form>

      {!q ? (
        <p className="status muted">{t("Escreve algo na pesquisa.")}</p>
      ) : error ? (
        <p className="status error">{error}</p>
      ) : (
        <>
          <h2 className="row-title">{t('Resultados para "{q}"', { q })}</h2>
          <div
            className="lib-filters"
            role="group"
            aria-label={t("Filtrar por tipo")}
          >
            {TYPE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`tf-chip ${typeFilter === f.id ? "active" : ""}`}
                aria-pressed={typeFilter === f.id}
                onClick={() => setTypeFilter(f.id)}
              >
                {t(f.label)}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="rows">
              <RowsSkeleton count={3} label={t('A procurar "{q}"', { q })} />
            </div>
          ) : !results.length ? (
            <p className="status muted" role="status">
              {t('Sem resultados para "{q}".', { q })}
            </p>
          ) : (
            <div className="rows">
              {groups.map((g) => (
                <MediaRow
                  key={g.type}
                  title={t("{r} ({n})", { r: t(g.label), n: g.items.length })}
                  items={g.items}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
