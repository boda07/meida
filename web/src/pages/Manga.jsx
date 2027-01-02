import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useSettings } from "../settings/SettingsContext.jsx";
import MangaCard from "../components/MangaCard.jsx";
import { GridSkeleton } from "../components/Skeletons.jsx";
import { useT } from "../i18n/I18nContext.jsx";

// Filtros client-side (a lista "Para ler" ja vem toda — filtra/ordena no browser).
const clientTypeMatch = (mediaType, types) => {
  if (!types.size) return true;
  const mt = String(mediaType || "").toLowerCase();
  for (const t of types) {
    if (t === "novel" ? mt.includes("novel") : mt.includes(t)) return true;
  }
  return false;
};
// mode: "and" = tem de ter todos os generos; "or" = basta ter um.
const clientGenreMatch = (genres, sel, mode = "and") => {
  if (!sel.size) return true;
  const set = new Set((genres || []).map((g) => g.toLowerCase()));
  if (mode === "or") {
    for (const g of sel) if (set.has(g.toLowerCase())) return true;
    return false;
  }
  for (const g of sel) if (!set.has(g.toLowerCase())) return false;
  return true;
};
// Id do estado (chip) -> texto contido no campo `status` do item.
const CLIENT_STATUS_TEXT = {
  complete: "finished",
  publishing: "publishing",
  hiatus: "on hiatus",
  discontinued: "discontinued",
};
const clientStatusMatch = (status, sel) => {
  if (!sel.size) return true;
  const st = String(status || "").toLowerCase();
  for (const s of sel) if (CLIENT_STATUS_TEXT[s] && st.includes(CLIENT_STATUS_TEXT[s])) return true;
  return false;
};

// Tipos (Jikan) — multi-seleção; vazio = todos.
const TYPES = [
  { id: "manhwa", label: "Manhwa" },
  { id: "manhua", label: "Manhua" },
  { id: "manga", label: "Mangá" },
  { id: "novel", label: "Novel" },
];

// Estado de publicacao (Jikan) — multi-seleção; vazio = qualquer.
const STATUSES = [
  { id: "complete", label: "Completo" },
  { id: "publishing", label: "A publicar" },
  { id: "hiatus", label: "Em pausa" },
  { id: "discontinued", label: "Descontinuado" },
];

const SORTS = [
  { id: "popularity", label: "Popularidade" },
  { id: "rating", label: "Nota" },
  { id: "recent", label: "Mais recentes" },
];

// Chips de multi-seleção (Set).
function MultiChips({ options, value, onToggle }) {
  // Os `label` chegam em portugues (o `options` vem de um array de nivel de
  // modulo, onde nao ha `useT()`); traduzem-se aqui, no momento de mostrar.
  const t = useT();
  return (
    <div className="lib-filters">
      {options.map((o) => (
        <button
          key={o.id}
          className={`tf-chip ${value.has(o.id) ? "active" : ""}`}
          onClick={() => onToggle(o.id)}
        >
          {t(o.label)}
        </button>
      ))}
    </div>
  );
}

const toggleInSet = (setter) => (id) =>
  setter((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

// `embedded`: renderizado dentro de outra página (ex.: "Escolhe algo para mim"),
// sem o invólucro/título próprios.
export default function Manga({ embedded = false }) {
  const t = useT();
  const { settings } = useSettings();
  const [tab, setTab] = useState("forYou"); // forYou | toRead | filters

  const body = (
    <>
      <div className="lib-filters" style={{ marginTop: 6 }}>
        <button
          className={`tf-chip ${tab === "forYou" ? "active" : ""}`}
          onClick={() => setTab("forYou")}
        >
          {t("Para ti")}
        </button>
        <button
          className={`tf-chip ${tab === "toRead" ? "active" : ""}`}
          onClick={() => setTab("toRead")}
        >
          {t("Para ler")}
        </button>
        <button
          className={`tf-chip ${tab === "filters" ? "active" : ""}`}
          onClick={() => setTab("filters")}
        >
          {t("Procurar por filtros")}
        </button>
      </div>

      {tab === "forYou" && <ForYou key={settings.genreLang} />}
      {tab === "toRead" && <ToRead key={settings.genreLang} />}
      {tab === "filters" && <Filters />}
    </>
  );

  if (embedded) return <div className="manga-page">{body}</div>;
  return (
    <div className="sub-page manga-page">
      <h2 className="row-title">{t("Mangá, Manhwa &amp; Manhua")}</h2>
      {body}
    </div>
  );
}

// --- Recomendacoes com base na lista do MAL ---
function ForYou() {
  const t = useT();
  const [types, setTypes] = useState(() => new Set());
  const [items, setItems] = useState([]);
  const [topGenres, setTopGenres] = useState([]);
  const [read, setRead] = useState(0);
  const [linked, setLinked] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true); // carga inicial / troca de tipo
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const seenRef = useRef(new Set()); // ids ja mostrados (para trazer novos)

  // Carga de raiz (1.ª vez ou ao mudar o tipo): limpa o que ja foi mostrado.
  async function loadFresh(typeSet) {
    setLoading(true);
    setError(null);
    seenRef.current = new Set();
    try {
      const d = await api.mangaRecommend({ types: [...typeSet].join(","), seen: "" });
      setLinked(d.linked !== false);
      setRead(d.read || 0);
      setTopGenres(d.topGenres || []);
      const its = d.items || [];
      its.forEach((i) => seenRef.current.add(i.id));
      setItems(its);
      setHasMore(Boolean(d.hasMore));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // "Mais recomendacoes": acrescenta titulos NOVOS (diz ao servidor o que ja viu).
  async function loadMore() {
    setLoadingMore(true);
    try {
      const d = await api.mangaRecommend({
        types: [...types].join(","),
        seen: [...seenRef.current].join(","),
      });
      const fresh = (d.items || []).filter((i) => !seenRef.current.has(i.id));
      fresh.forEach((i) => seenRef.current.add(i.id));
      setItems((prev) => [...prev, ...fresh]);
      setHasMore(Boolean(d.hasMore) && fresh.length > 0);
      if (d.topGenres?.length) setTopGenres(d.topGenres);
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    loadFresh(new Set());
  }, []);

  function onToggle(id) {
    setTypes((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      loadFresh(next);
      return next;
    });
  }

  if (loading && !items.length)
    return <GridSkeleton count={12} label={t("A ver o que andas a ler")} />;
  if (error) return <p className="status error">{error}</p>;

  if (!linked) {
    return (
      <div className="manga-empty">
        <p className="muted">
          {t("Liga a tua conta MyAnimeList para receberes recomendações com base no que lês (e já leste).")}
        </p>
        <Link className="pick-btn" to="/settings?tab=contas">
          {t("Ligar o MyAnimeList nas Definições")}
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="muted" style={{ marginTop: 14 }}>
        {t("Recomendações com base nas tags que mais lês na tua lista do MAL{analisados}. Nunca te recomendo nada que já tenhas na lista.", {
          analisados: read
            ? t(read === 1 ? "({n} título analisado)" : "({n} títulos analisados)", { n: read })
            : "",
        })}
      </p>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Tipo (vazio = todos)")}</label>
        <MultiChips options={TYPES} value={types} onToggle={onToggle} />
      </div>

      {topGenres.length ? (
        <div className="manga-toptags">
          <span className="muted">{t("Com base em:")}</span>
          {topGenres.map((g) => (
            <span key={g} className="genre-chip want">
              {g}
            </span>
          ))}
        </div>
      ) : null}

      {loading ? (
        <GridSkeleton count={12} label={t("A escolher recomendações")} />
      ) : items.length ? (
        <>
          <div className="grid" style={{ marginTop: 18 }}>
            {items.map((it) => (
              <MangaCard key={it.id} item={it} />
            ))}
          </div>
          {loadingMore && (
            <GridSkeleton count={6} label={t("A procura mais...")} />
          )}
          {hasMore && !loadingMore && (
            <div className="load-more-wrap">
              <button className="load-more" onClick={loadMore}>
                {t("Mais recomendações")}
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="muted" style={{ marginTop: 18 }}>
          {t("Não consegui recomendar nada com estes tipos. Tira alguns filtros, ou lê (e marca no MAL) títulos com géneros, e tenta de novo.")}
        </p>
      )}
    </>
  );
}

// --- "Para ler": a lista plan_to_read do MAL (filtrada/ordenada no browser) ---
const TOREAD_SORTS = [
  { id: "rating", label: "Nota" },
  { id: "title", label: "Título" },
];

function ToRead() {
  const t = useT();
  const [data, setData] = useState(null); // { linked, items }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [types, setTypes] = useState(() => new Set());
  const [statuses, setStatuses] = useState(() => new Set());
  const [genreSel, setGenreSel] = useState(() => new Set());
  const [genreMode, setGenreMode] = useState("and"); // "and" | "or"
  const [sort, setSort] = useState("rating");
  const [dir, setDir] = useState("desc");

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    api
      .mangaToRead()
      .then((d) => !cancel && setData(d))
      .catch((e) => !cancel && setError(e.message))
      .finally(() => !cancel && setLoading(false));
    return () => {
      cancel = true;
    };
  }, []);

  const all = useMemo(() => data?.items || [], [data]);

  // Géneros que de facto aparecem na lista, por frequência (so estes interessam).
  const availGenres = useMemo(() => {
    const counts = new Map();
    for (const it of all) for (const g of it.genres || []) counts.set(g, (counts.get(g) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);
  }, [all]);

  const shown = useMemo(() => {
    let list = all.filter(
      (it) =>
        clientTypeMatch(it.mediaType, types) &&
        clientStatusMatch(it.status, statuses) &&
        clientGenreMatch(it.genres, genreSel, genreMode)
    );
    const mul = dir === "asc" ? -1 : 1;
    list = [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title) * mul;
      // nota: em falta vai sempre para o fim
      if (a.rating == null && b.rating == null) return 0;
      if (a.rating == null) return 1;
      if (b.rating == null) return -1;
      return (b.rating - a.rating) * mul;
    });
    return list;
  }, [all, types, statuses, genreSel, genreMode, sort, dir]);

  const toggleType = toggleInSet(setTypes);
  const toggleStatus = toggleInSet(setStatuses);
  const toggleGenre = toggleInSet(setGenreSel);

  if (loading)
    return <GridSkeleton count={12} label={t("A carregar a tua lista")} />;
  if (error) return <p className="status error">{error}</p>;

  if (data && !data.linked) {
    return (
      <div className="manga-empty">
        <p className="muted">
          {t('Liga a tua conta MyAnimeList para veres aqui a tua lista de "para ler"')}
          (plan to read).
        </p>
        <Link className="pick-btn" to="/settings?tab=contas">
          {t("Ligar o MyAnimeList nas Definições")}
        </Link>
      </div>
    );
  }

  if (!all.length) {
    return (
      <p className="muted" style={{ marginTop: 14 }}>
        {t('A tua lista de "para ler" está vazia. Adiciona mangá ao plan to read no MAL.')}
      </p>
    );
  }

  return (
    <>
      <p className="muted" style={{ marginTop: 14 }}>
        {t('Os títulos que marcaste como "para ler" (plan to read) no MyAnimeList{n}.', {
          n: all.length ? ` (${all.length})` : "",
        })}
      </p>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Tipo (vazio = todos)")}</label>
        <MultiChips options={TYPES} value={types} onToggle={toggleType} />
      </div>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Estado (vazio = qualquer)")}</label>
        <MultiChips options={STATUSES} value={statuses} onToggle={toggleStatus} />
      </div>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Ordenar")}</label>
        <div className="lib-sort">
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {TOREAD_SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.label)}
              </option>
            ))}
          </select>
          <button
            className="lib-sort-dir"
            title={dir === "desc" ? "Decrescente" : "Crescente"}
            onClick={() => setDir((d) => (d === "desc" ? "asc" : "desc"))}
          >
            {dir === "desc" ? "↓" : "↑"}
          </button>
        </div>
      </div>

      {availGenres.length > 0 && (
        <div className="manga-filter-block">
          <label className="manga-filter-label">
            Géneros{genreSel.size ? ` (${genreSel.size})` : ""}
          </label>
          <div className="lib-filters" style={{ marginBottom: 8 }}>
            <button
              className={`tf-chip ${genreMode === "and" ? "active" : ""}`}
              onClick={() => setGenreMode("and")}
              title={t("Tem de ter todos os géneros escolhidos")}
            >
              Todos (E)
            </button>
            <button
              className={`tf-chip ${genreMode === "or" ? "active" : ""}`}
              onClick={() => setGenreMode("or")}
              title={t("Basta ter um dos géneros escolhidos")}
            >
              Qualquer (OU)
            </button>
          </div>
          <div className="genre-grid">
            {availGenres.map((g) => (
              <button
                key={g}
                className={`genre-chip ${genreSel.has(g) ? "want" : ""}`}
                onClick={() => toggleGenre(g)}
              >
                {genreSel.has(g) ? "+ " : ""}
                {g}
              </button>
            ))}
          </div>
        </div>
      )}

      {shown.length ? (
        <div className="grid" style={{ marginTop: 18 }}>
          {shown.map((it) => (
            <MangaCard key={it.id} item={it} />
          ))}
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 18 }}>
          {t("Nada na tua lista com estes filtros.")}
        </p>
      )}
    </>
  );
}

// --- Procura por filtros ---
function Filters() {
  const t = useT();
  const { settings } = useSettings();
  const [types, setTypes] = useState(() => new Set(["manhwa"]));
  const [statuses, setStatuses] = useState(() => new Set());
  const [notInList, setNotInList] = useState(false);
  const [sort, setSort] = useState("popularity");
  const [dir, setDir] = useState("desc");
  const [allGenres, setAllGenres] = useState([]);
  const [genreSel, setGenreSel] = useState(() => new Set());
  const [genreFilter, setGenreFilter] = useState("");

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    api
      .mangaGenres()
      .then((d) => setAllGenres(d.genres || []))
      .catch(() => setAllGenres([]));
  }, [settings.genreLang, settings.overviewLang]);

  const toggleType = toggleInSet(setTypes);
  const toggleStatus = toggleInSet(setStatuses);
  const toggleGenre = toggleInSet(setGenreSel);

  async function search(p = 1) {
    setLoading(true);
    setSearched(true);
    try {
      const d = await api.mangaDiscover({
        types: [...types].join(","),
        statuses: [...statuses].join(","),
        genres: [...genreSel].join(","),
        notInList: notInList ? "1" : "",
        sort,
        dir,
        page: p,
      });
      setItems((prev) => (p === 1 ? d.items || [] : [...prev, ...(d.items || [])]));
      setHasMore(Boolean(d.hasMore));
      setPage(p);
    } catch {
      if (p === 1) setItems([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }

  const shown = allGenres.filter((g) =>
    g.name.toLowerCase().includes(genreFilter.trim().toLowerCase())
  );

  return (
    <>
      <p className="muted" style={{ marginTop: 14 }}>
        {t("Escolhe um ou mais tipos, um ou mais estados e os géneros/temas (ex.: Romance, Viagem no tempo) — eu trago títulos com essas tags.")}
      </p>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Tipo (vazio = todos)")}</label>
        <MultiChips options={TYPES} value={types} onToggle={toggleType} />
      </div>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Estado (vazio = qualquer)")}</label>
        <MultiChips options={STATUSES} value={statuses} onToggle={toggleStatus} />
      </div>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Ordenar")}</label>
        <div className="lib-sort">
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.label)}
              </option>
            ))}
          </select>
          <button
            className="lib-sort-dir"
            title={dir === "desc" ? "Decrescente" : "Crescente"}
            onClick={() => setDir((d) => (d === "desc" ? "asc" : "desc"))}
          >
            {dir === "desc" ? "↓" : "↑"}
          </button>
        </div>
      </div>

      <div className="manga-filter-block">
        <label className="manga-filter-label">{t("Opções")}</label>
        <div className="lib-filters">
          <button
            className={`tf-chip ${notInList ? "active" : ""}`}
            onClick={() => setNotInList((v) => !v)}
            title={t("Precisa de teres o MyAnimeList ligado")}
          >
            {notInList ? "✓ " : ""}
            {t("Esconder o que já tenho na lista")}
          </button>
        </div>
      </div>

      <div className="manga-filter-block">
        <label className="manga-filter-label">
          Géneros &amp; temas{genreSel.size ? ` (${genreSel.size})` : ""}
        </label>
        <input
          className="manga-genre-search"
          type="text"
          placeholder={t("Procurar género/tema (ex.: time travel)")}
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
        />
        <div className="genre-grid">
          {shown.map((g) => (
            <button
              key={g.id}
              className={`genre-chip ${genreSel.has(g.id) ? "want" : ""}`}
              onClick={() => toggleGenre(g.id)}
            >
              {genreSel.has(g.id) ? "+ " : ""}
              {g.name}
            </button>
          ))}
          {!allGenres.length && <p className="muted">{t("A carregar géneros...")}</p>}
        </div>
      </div>

      <button className="pick-btn" onClick={() => search(1)} disabled={loading}>
        {loading ? t("A procurar...") : t("📚 Recomendar")}
      </button>

      {searched && !loading && !items.length && (
        <p className="muted" style={{ marginTop: 16 }}>
          {t("Nada encontrado com esses filtros. Tira alguns e tenta de novo.")}
        </p>
      )}

      {items.length > 0 && (
        <div className="grid" style={{ marginTop: 18 }}>
          {items.map((it) => (
            <MangaCard key={it.id} item={it} />
          ))}
        </div>
      )}

      {loading && (
        <GridSkeleton
          count={items.length ? 6 : 12}
          label={t("A procurar...")}
        />
      )}

      {hasMore && !loading && (
        <div className="load-more-wrap">
          <button className="load-more" onClick={() => search(page + 1)}>
            {t("Carregar mais")}
          </button>
        </div>
      )}
    </>
  );
}
