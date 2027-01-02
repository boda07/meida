import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import MediaRow from "../components/MediaRow.jsx";
import { RowsSkeleton } from "../components/Skeletons.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { guardarPesquisa, lerPesquisasRecentes, limparPesquisasRecentes } from "../storage/pesquisasRecentes.js";

const ATRASO_PESQUISA = 250;

const TYPE_FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "movie", label: "Filmes" },
  { id: "tv", label: "Séries" },
  { id: "anime", label: "Anime" },
];

export default function Search({ conta }) {
  const t = useT();
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const { settings } = useSettings();
  const texto = params.get("q") || "";
  const q = texto.trim();
  const [resposta, setResposta] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  const [recentes, setRecentes] = useState(() => lerPesquisasRecentes(conta));
  const [typeFilter, setTypeFilter] = useState("all");
  const inputRef = useRef(null);
  const atual = resposta?.q === q ? resposta : null;
  const results = atual?.results || [];
  const loading = Boolean(q && !atual);
  const error = atual?.error;

  useEffect(() => {
    if (state?.focarPesquisa) inputRef.current?.focus();
  }, [state]);

  useEffect(() => {
    setResposta(null);
    if (!q) {
      setRecentes(lerPesquisasRecentes(conta));
      return;
    }
    const pedido = new AbortController();
    const timer = setTimeout(() => {
      api
        .search(q, pedido.signal)
        .then(({ results }) => {
          if (!pedido.signal.aborted) setResposta({ q, results });
        })
        .catch(() => {
          if (!pedido.signal.aborted) setResposta({ q, error: true });
        });
    }, ATRASO_PESQUISA);
    return () => {
      clearTimeout(timer);
      pedido.abort();
    };
  }, [conta, q, tentativa, settings.titleLang, settings.overviewLang, settings.animeTitleLang, t.idioma]);

  function atualizarConsulta(value) {
    setParams(value ? { q: value } : {}, { replace: true });
  }

  function lembrar(termo) {
    setRecentes(guardarPesquisa(termo, conta));
  }

  function submeter(e) {
    e.preventDefault();
    lembrar(q);
    atualizarConsulta(q);
  }

  // Agrupa por tipo (estilo Stremio): Filmes / Séries / Anime.
  const exato = (item) => item.title?.trim().toLowerCase() === q.toLowerCase() ? 1 : 0;
  const destaques = typeFilter === "all" ? results.filter(exato) : [];
  const restantes = destaques.length ? results.filter((r) => !exato(r)) : results;
  const porTitulo = (a, b) => exato(b) - exato(a);
  const groups = [
    { type: "movie", label: "Filmes" },
    { type: "tv", label: "Séries" },
    { type: "anime", label: "Anime" },
  ]
    .filter((g) => typeFilter === "all" || typeFilter === g.type)
    .map((g) => ({ ...g, items: restantes.filter((r) => r.type === g.type).sort(porTitulo) }))
    .filter((g) => g.items.length)
    .sort((a, b) => porTitulo(a.items[0], b.items[0]));
  if (destaques.length) groups.unshift({ type: "exact", label: "Título exato", items: destaques });
  return (
    <div className="sub-page search-page">
      <h2 className="row-title">{t("Pesquisar")}</h2>
      <form className="search-page-form" role="search" onSubmit={submeter}>
        <input
          id="pesquisa-titulos"
          ref={inputRef}
          type="search"
          value={texto}
          onChange={(e) => atualizarConsulta(e.target.value)}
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
        recentes.length ? (
          <section className="search-recentes" aria-labelledby="pesquisas-recentes">
            <div className="row-header">
              <h2 className="row-title" id="pesquisas-recentes">{t("Pesquisas recentes")}</h2>
              <button type="button" className="btn ghost" onClick={() => {
                limparPesquisasRecentes(conta);
                setRecentes([]);
                inputRef.current?.focus();
              }}>{t("Limpar pesquisas")}</button>
            </div>
            <ul className="search-recentes-lista">
              {recentes.map((termo) => (
                <li key={termo}>
                  <button type="button" className="tf-chip" onClick={() => {
                    lembrar(termo);
                    atualizarConsulta(termo);
                    inputRef.current?.focus();
                  }}>{termo}</button>
                </li>
              ))}
            </ul>
          </section>
        ) : <p className="status muted">{t("Escreve algo na pesquisa.")}</p>
      ) : error ? (
        <div className="status error">
          <p role="status">{t("Não foi possível carregar os resultados.")}</p>
          <button type="button" className="btn ghost" onClick={() => setTentativa((n) => n + 1)}>
            {t("Tentar de novo")}
          </button>
        </div>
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
          ) : !groups.length ? (
            <p className="status muted" role="status">
              {t('Sem resultados para "{q}".', { q })}
              <button type="button" className="btn ghost" onClick={() => {
                if (typeFilter === "all") atualizarConsulta("");
                setTypeFilter("all");
                inputRef.current?.focus();
              }}>{typeFilter === "all" ? t("Limpar") : t("Todos")}</button>
            </p>
          ) : (
            <div className="rows" onClickCapture={(event) => {
              if (!event.target.closest("button") && event.target.closest("a[href^='/details/']")) lembrar(q);
            }}>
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
