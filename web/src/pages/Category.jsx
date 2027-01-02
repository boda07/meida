import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api/client.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import MediaRow from "../components/MediaRow.jsx";
import MediaCard from "../components/MediaCard.jsx";
import Hero from "../components/Hero.jsx";
import { GridSkeleton, HeroSkeleton, RowsSkeleton } from "../components/Skeletons.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "../components/useFocoDialogo.js";
import { pickHeroes } from "../home/destaques.js";

// "Destaques" = as linhas curadas (estado inicial); as restantes usam /discover.
const SORTS = [
  { id: "featured", label: "Destaques" },
  { id: "popularity", label: "Popularidade" },
  { id: "rating", label: "Nota" },
  { id: "recent", label: "Mais recentes" },
];

// category (rota) -> type (discover/genres)
const TYPE_OF = { movies: "movie", tv: "tv", anime: "anime" };

export default function Category({ category, title }) {
  const t = useT();
  const { settings } = useSettings();
  const type = TYPE_OF[category] || "movie";

  // Linhas curadas (estado "Destaques").
  const [rows, setRows] = useState([]);
  const [heroes, setHeroes] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tentativa, setTentativa] = useState(0);

  // Controlos.
  const [sort, setSort] = useState("featured");
  const [dir, setDir] = useState("desc");
  const [allGenres, setAllGenres] = useState([]); // [{id,name}]
  const [genreSel, setGenreSel] = useState(() => new Set());
  const [genreOpen, setGenreOpen] = useState(false);
  const [draft, setDraft] = useState(genreSel);
  const genreRef = useRef(null);

  // Resultados do discover.
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [discLoading, setDiscLoading] = useState(false);

  const genreKey = useMemo(() => [...genreSel].sort().join(","), [genreSel]);
  const discoverActive = sort !== "featured" || genreSel.size > 0;

  const toggleGenre = (id) =>
    setDraft((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // Fecha o modal de géneros com Escape, prende o foco e devolve-o ao botão.
  useFocoDialogo(genreOpen, genreRef, () => setGenreOpen(false));

  // Carrega as linhas curadas.
  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .category(category)
      .then((d) => {
        setRows(d.rows);
        setHeroes(pickHeroes(d.rows));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [category, settings.titleLang, settings.overviewLang, settings.animeTitleLang, t.idioma, tentativa]);

  // Ao mudar de página/tipo, repoe os controlos e recarrega os géneros.
  useEffect(() => {
    setSort("featured");
    setDir("desc");
    setGenreSel(new Set());
    setAllGenres([]);
    api
      .genres(type)
      .then((d) => setAllGenres(d.genres || []))
      .catch(() => setAllGenres([]));
  }, [type]);

  // Corre o discover quando os filtros/ordenação mudam (página 1).
  useEffect(() => {
    if (!discoverActive) {
      setItems([]);
      setPage(1);
      setHasMore(false);
      return;
    }
    let cancel = false;
    // Filtro/ordenacao novos = resultados novos. Limpar no inicio do pedido
    // troca a grelha antiga pelo esqueleto; o "Carregar mais" nao passa aqui e
    // por isso continua a juntar a pagina seguinte por baixo dos resultados.
    setItems([]);
    setPage(1);
    setHasMore(false);
    setDiscLoading(true);
    const sortApi = sort === "featured" ? "popularity" : sort;
    api
      .discover({ type, genres: genreKey, sort: sortApi, dir, page: 1 })
      .then((d) => {
        if (cancel) return;
        setItems(d.items || []);
        setHasMore(Boolean(d.hasMore));
        setPage(1);
      })
      .catch(() => {
        if (cancel) return;
        setItems([]);
        setHasMore(false);
      })
      .finally(() => !cancel && setDiscLoading(false));
    return () => {
      cancel = true;
    };
  }, [discoverActive, type, sort, dir, genreKey, settings.titleLang, settings.animeTitleLang, t.idioma]);

  function loadMore() {
    const next = page + 1;
    setDiscLoading(true);
    const sortApi = sort === "featured" ? "popularity" : sort;
    api
      .discover({ type, genres: genreKey, sort: sortApi, dir, page: next })
      .then((d) => {
        setItems((prev) => [...prev, ...(d.items || [])]);
        setHasMore(Boolean(d.hasMore));
        setPage(next);
      })
      .catch(() => setHasMore(false))
      .finally(() => setDiscLoading(false));
  }

  if (error) return (
    <div className="status error">
      <p>{error}</p>
      <button type="button" className="btn ghost" onClick={() => setTentativa((n) => n + 1)}>{t("Tentar de novo")}</button>
    </div>
  );

  // Enquanto o hero carrega mostramos o esqueleto e mantemos o espaco de hero.
  // Sem isto, a pagina abria com `no-hero` e as filas subiam 104 px; quando os
  // dados chegassem, voltavam a descer.
  const temHero = !discoverActive && (loading || heroes.length > 0);

  return (
    <div className={`catalog-page ${temHero ? "" : "no-hero"}`}>
      {!discoverActive &&
        (loading ? <HeroSkeleton /> : heroes.length > 0 ? <Hero items={heroes} /> : null)}

      <div className="cat-controls">
        <div className="lib-sort">
          <label htmlFor="cat-sort">{t("Ordenar por")}</label>
          <select id="cat-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.label)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="lib-sort-dir"
            title={dir === "desc" ? t("Descendente") : t("Ascendente")}
            aria-label={dir === "desc" ? t("Descendente") : t("Ascendente")}
            disabled={sort === "featured"}
            onClick={() => setDir((d) => (d === "desc" ? "asc" : "desc"))}
          >
            {dir === "desc" ? "↓" : "↑"}
          </button>
        </div>
        {allGenres.length > 0 && (
          <button
            type="button"
            className={`tf-chip ${genreSel.size ? "active" : ""}`}
            aria-haspopup="dialog"
            aria-expanded={genreOpen}
            aria-pressed={genreSel.size > 0}
            onClick={() => { setDraft(genreSel); setGenreOpen(true); }}
          >
            {t("Género")}{genreSel.size ? ` (${genreSel.size})` : ""}
          </button>
        )}
      </div>

      {discoverActive ? (
        <>
          {items.length > 0 && (
            <div className="grid">
              {items.map((it) => (
                <MediaCard key={`${it.type}-${it.id}`} item={it} />
              ))}
            </div>
          )}
          {discLoading && <GridSkeleton count={items.length ? 6 : 12} />}
          {!discLoading && !items.length && (
            <p className="muted">{t("Nada encontrado com estes filtros.")}</p>
          )}
          {hasMore && !discLoading && (
            <div className="load-more-wrap">
              <button className="load-more" onClick={loadMore}>
                {t("Carregar mais")}
              </button>
            </div>
          )}
        </>
      ) : loading ? (
        <div className="rows">
          <RowsSkeleton
            count={2}
            label={t("A carregar {titulo}", { titulo: title })}
          />
        </div>
      ) : (
        <div className="rows">
          {rows.map((row) => (
            <MediaRow key={row.id} title={t(row.title)} items={row.items} href={`/all/${row.id}`} />
          ))}
        </div>
      )}

      {genreOpen && (
        <div className="modal-overlay" onClick={() => setGenreOpen(false)}>
          <div
            ref={genreRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-genre-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="category-genre-titulo">
                {type === "anime"
                  ? t("Filtrar por género/tema")
                  : t("Filtrar por género")}
              </h3>
              <button
                type="button"
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setGenreOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="lib-genre-tags">
              {allGenres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`tf-chip ${draft.has(g.id) ? "active" : ""}`}
                  aria-pressed={draft.has(g.id)}
                  onClick={() => toggleGenre(g.id)}
                >
                  {g.name}
                </button>
              ))}
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn ghost"
                disabled={!draft.size}
                onClick={() => setDraft(new Set())}
              >
                {t("Limpar{n}", { n: draft.size ? ` (${draft.size})` : "" })}
              </button>
              <button
                type="button"
                className="modal-btn"
                onClick={() => { setGenreSel(draft); setGenreOpen(false); }}
              >
                {t("Aplicar")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
