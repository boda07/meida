import LinkFicha from "../components/LinkFicha.jsx";
import Timeline from "../components/Timeline.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import NavBiblioteca from "../components/NavBiblioteca.jsx";
import { api } from "../api/client.js";
import ImagemCapa from "../components/ImagemCapa.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { GridSkeleton } from "../components/Skeletons.jsx";
import { CheckIcon } from "../components/icons.jsx";
import { estadoDe } from "../components/profileStats.js";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "../components/useFocoDialogo.js";
import { useLibraryUrl } from "../library/useLibraryUrl.js";
import { NOTAS_MINIMAS } from "../library/urlLibrary.js";
import { useAtalhoNotaRapida } from "../library/useAtalhoNotaRapida.js";
import { lerNotaRapida, corpoNotaRapida } from "../library/notaRapida.js";
import Field from "../components/Field.jsx";

const FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "watchlist", label: "Watchlist" },
  { id: "watched", label: "Vistos" },
  { id: "paused", label: "Em pausa" },
  { id: "dropped", label: "Abandonados" },
];

const TYPE_FILTERS = [
  { id: "all", label: "Todos" },
  { id: "movie", label: "Filmes" },
  { id: "tv", label: "Séries" },
  { id: "anime", label: "Anime" },
];

const SORTS = [
  { id: "recent", label: "Adicionados" },
  { id: "title", label: "Título" },
  { id: "rating", label: "Nota da comunidade" },
];

// Título a mostrar: para anime respeita a opção ingles/romaji.
function displayTitle(it, romaji) {
  if (it.type === "anime") {
    return romaji
      ? it.titleRomaji || it.title
      : it.titleEn || it.title;
  }
  return it.title;
}

export default function Library() {
  const t = useT();
  const { user, ready } = useAuth();
  const { settings } = useSettings();
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  // Filtros, ordenação e vista vivem na URL (partilhável e sobrevive ao voltar).
  // "grade" e a grelha de cartazes; "timeline" sao as linhas cronologicas.
  // Sao DUAS vistas da MESMA lista filtrada. A timeline nunca reordena por
  // titulo ou nota — deixaria de ser cronologica — por isso nao usa o `sort`.
  const {
    filter,
    typeFilter,
    sort,
    dir,
    vista,
    genreSel,
    minScore,
    setFilter,
    setTypeFilter,
    setSort,
    setDir,
    setVista,
    setMinScore,
    toggleGenre,
    limparGeneros,
  } = useLibraryUrl();
  const [genreOpen, setGenreOpen] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const filtrosAtivos = [filter !== "all", typeFilter !== "all", minScore > 0, genreSel.size > 0].filter(Boolean).length;
  const [wlOpen, setWlOpen] = useState(false); // modal "limpar watchlist"
  const [clearing, setClearing] = useState(false);
  const [page, setPage] = useState(1);
  const PER_PAGE = 60;
  // Atalho "o": o cartão em foco (rato ou teclado) e o painel que o atalho abre
  // para marcar visto e dar nota sem sair da lista.
  const [cartaoAtivo, setCartaoAtivo] = useState(null); // { type, tmdbId }
  const [notaItem, setNotaItem] = useState(null); // item aberto no painel
  const [notaTexto, setNotaTexto] = useState("");
  const [notaFalha, setNotaFalha] = useState(null);
  const [notaBusy, setNotaBusy] = useState(false);

  // Listas personalizadas: todas (menu), a selecionada, e gestao (criar/apagar).
  const [lists, setLists] = useState([]);
  const [selList, setSelList] = useState(null); // id da lista aberta (null = tudo)
  const [listItems, setListItems] = useState([]);
  const [_listError, setListError] = useState(null);
  const [listModal, setListModal] = useState(null); // { action, id?, name? } | null
  const [listName, setListName] = useState("");
  const [listBusy, setListBusy] = useState(false);
  const listModalRef = useRef(null);
  const wlRef = useRef(null);
  const genreRef = useRef(null);
  const notaRef = useRef(null);

  function loadLists() {
    return api.lists().then((d) => setLists(d.lists));
  }

  // Ao selecionar uma lista, carrega os titulos dela.
  useEffect(() => {
    if (!user || selList == null) {
      setListItems([]);
      setListError(null);
      return;
    }
    api
      .listTitles(selList)
      .then((d) => setListItems(d.list.items))
      .catch((e) => setListError(e.message));
  }, [user, selList]);

  // Já re-fetched uma vez após resposta com `pending` (evita loop).
  const refetched = useRef(false);
  const load = useCallback(() => {
    return api
      .library()
      .then((d) => {
        setItems(d.items);
        setOffline(d.online === false);
        if (d.pending && d.online !== false && !refetched.current) {
          // Notas/idiomas ainda a ser apanhados em background no servidor:
          // volta a pedir uma vez daqui a pouco (silencioso, sem loading).
          // Offline não: sem rede não há backfill, só voltaria a pedir à toa.
          refetched.current = true;
          setTimeout(load, 8000);
        }
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    Promise.all([load(), loadLists()]).finally(() => setLoading(false));
  }, [user, load]);

  async function clearWatchlist(type) {
    setClearing(true);
    try {
      await api.clearWatchlist(type);
      await load();
      setWlOpen(false);
    } catch {
      /* ignora */
    } finally {
      setClearing(false);
    }
  }

  function openListModal(action, id, name) {
    setListName(name || "");
    setListModal({ action, id });
  }

  async function submitListModal() {
    const name = listName.trim();
    if (!name) return;
    setListBusy(true);
    try {
      if (listModal.action === "create") {
        const { list } = await api.createList(name);
        setLists((prev) => [list, ...prev]);
        setSelList(list.id);
      } else if (listModal.action === "rename") {
        await api.renameList(listModal.id, name);
        setLists((prev) =>
          prev.map((l) => (l.id === listModal.id ? { ...l, name } : l))
        );
      }
      setListModal(null);
    } catch {
      /* ignora */
    } finally {
      setListBusy(false);
    }
  }

  async function confirmDeleteList() {
    setListBusy(true);
    try {
      await api.deleteList(listModal.id);
      setLists((prev) => prev.filter((l) => l.id !== listModal.id));
      if (selList === listModal.id) setSelList(null);
      setListModal(null);
    } catch {
      /* ignora */
    } finally {
      setListBusy(false);
    }
  }

  async function removeFromList(it) {
    try {
      await api.removeListTitle(selList, it.tmdbId, it.type);
      setListItems((prev) => prev.filter((x) => !(x.tmdbId === it.tmdbId && x.type === it.type)));
      setLists((prev) =>
        prev.map((l) => (l.id === selList ? { ...l, count: l.count - 1 } : l))
      );
    } catch {
      /* ignora */
    }
  }

  // Géneros/temas disponiveis na lista, agrupados por tipo (filmes/series/anime),
  // para os mostrar em seccoes separadas no modal de filtro.
  const genreGroups = useMemo(() => {
    const sets = { movie: new Set(), tv: new Set(), anime: new Set() };
    for (const i of items) {
      if (!sets[i.type]) continue;
      for (const g of i.genres || []) sets[i.type].add(g);
    }
    const sort = (s) => [...s].sort((a, b) => a.localeCompare(b));
    return [
      { id: "movie", label: "Filmes", genres: sort(sets.movie) },
      { id: "tv", label: "Séries", genres: sort(sets.tv) },
      { id: "anime", label: "Anime", genres: sort(sets.anime) },
    ].filter((g) => g.genres.length);
  }, [items]);

  // Existe pelo menos um genero em alguma categoria?
  const hasGenres = genreGroups.length > 0;
  const temWatchlist = useMemo(() => items.some((i) => i.watchlist), [items]);

  const shown = useMemo(() => {
    // Lista personalizada aberta: mostra so os titulos dela.
    let arr = selList != null ? listItems : items;
    if (selList == null) {
      if (filter === "watchlist") arr = arr.filter((i) => i.watchlist);
      else if (filter === "watched") arr = arr.filter((i) => i.watched);
      else if (filter === "paused") arr = arr.filter((i) => estadoDe(i) === "paused");
      else if (filter === "dropped") arr = arr.filter((i) => estadoDe(i) === "dropped");
      if (typeFilter !== "all") arr = arr.filter((i) => i.type === typeFilter);
      if (genreSel.size)
        arr = arr.filter((i) => {
          const g = i.genres || [];
          for (const sel of genreSel) if (!g.includes(sel)) return false;
          return true;
        });
      // Nota minima (a TUA nota): "80+" esconde o que nao tem nota ou tem
      // menos. Sem nota fica de fora de proposito — "80+" e' uma pergunta
      // sobre a nota, e um titulo sem nota nao a responde.
      if (minScore > 0) {
        arr = arr.filter((i) => i.score != null && Number(i.score) >= minScore);
      }
    }
    // Ordenação. Comparador base (ascendente); a direção inverte no fim.
    const romaji = settings.animeTitleLang === "romaji";
    let cmp;
    if (sort === "title") {
      cmp = (a, b) => displayTitle(a, romaji).localeCompare(displayTitle(b, romaji));
    } else if (sort === "rating") {
      // Sem nota da comunidade -> sempre no fim, independente da direção.
      cmp = (a, b) => {
        const ra = a.rating,
          rb = b.rating;
        if (ra == null && rb == null) return 0;
        if (ra == null) return 1 * sign;
        if (rb == null) return -1 * sign;
        return ra - rb;
      };
    } else {
      // recentes: pela data de atualizacao (nas listas, a de adicao).
      const date = (i) => i.updatedAt || i.addedAt || "";
      cmp = (a, b) => date(a).localeCompare(date(b));
    }
    const sign = dir === "asc" ? 1 : -1;
    arr = [...arr].sort((a, b) => cmp(a, b) * sign);
    return arr;
  }, [items, listItems, selList, filter, typeFilter, genreSel, minScore, sort, dir, settings.animeTitleLang]);

  // Paginacao: volta a página 1 sempre que a lista filtrada/ordenada muda.
  useEffect(() => {
    setPage(1);
  }, [filter, typeFilter, genreSel, minScore, sort, dir]);

  const pageCount = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const safePage = Math.min(page, pageCount);
  const paged = useMemo(
    () => shown.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
    [shown, safePage]
  );

  function abrirNotaRapida() {
    if (!cartaoAtivo) return;
    const it = shown.find(
      (x) => x.type === cartaoAtivo.type && x.tmdbId === cartaoAtivo.tmdbId
    );
    if (!it) return;
    setNotaItem(it);
    setNotaTexto(it.score != null ? String(it.score) : "");
    setNotaFalha(null);
  }

  function fecharNotaRapida() {
    if (notaBusy) return;
    setNotaItem(null);
    setNotaFalha(null);
  }

  async function guardarNotaRapida() {
    if (!notaItem || notaBusy) return;
    const nota = lerNotaRapida(notaTexto);
    if (Number.isNaN(nota)) {
      setNotaFalha(t("Nota tem de ser um número de 1 a 100."));
      return;
    }
    setNotaBusy(true);
    setNotaFalha(null);
    try {
      const r = await api.saveLibrary(corpoNotaRapida(notaItem, nota));
      const novo = r?.item;
      if (novo) {
        // O servidor devolve o item já normalizado (visto, watchlist, nota):
        // o cartão, o badge e a barra atualizam-se sem recarregar a lista.
        setItems((prev) =>
          prev.map((x) =>
            x.tmdbId === notaItem.tmdbId && x.type === notaItem.type
              ? { ...x, ...novo }
              : x
          )
        );
      } else {
        load();
      }
      setNotaItem(null);
    } catch (e) {
      setNotaFalha(e?.message || t("Não foi possível guardar."));
    } finally {
      setNotaBusy(false);
    }
  }

  // O atalho "o" só vale na grelha e com um cartão em foco; com um modal aberto
  // fica calado para não abrir o painel por cima de outro.
  useAtalhoNotaRapida({
    ativo: vista === "grade" ? cartaoAtivo : null,
    bloqueado: Boolean(notaItem || listModal || wlOpen || genreOpen),
    onAbrir: abrirNotaRapida,
  });
  useFocoDialogo(Boolean(listModal), listModalRef, () => setListModal(null));
  useFocoDialogo(wlOpen, wlRef, () => setWlOpen(false));
  useFocoDialogo(genreOpen, genreRef, () => setGenreOpen(false));
  useFocoDialogo(Boolean(notaItem), notaRef, fecharNotaRapida);

  // Qualquer mudanca de filtro, ordem, tipo ou genero volta a pagina 1.
  //
  // Sem isto, estar na pagina 9 e carregar em "Em pausa" saltava para a pagina 9
  // de uma lista que so' tem 2 — ou seja, para o fim dela. A pessoa pedia o
  // inicio e-lhe davam um qualquer troco do meio, sem nenhum aviso. E o
  // `safePage` de cima esconde o problema: limita a pagina, mas limita para a
  // ultima, que nao e' o que se quer ver depois de filtrar.
  //
  // Nota: ao mudar de filtro a pagina volta a 1 e o efeito de fazer scroll (em
  // baixo) dispara tambem, porque a `safePage` mudou. Nao se nota muito — quem
  // mexe nos filtros ja esta no alto da pagina, ao lado dos botoes — e subir e'
  // o comportamento certo depois de a lista encolher.
  useEffect(() => {
    setPage(1);
  }, [filter, typeFilter, genreSel, minScore, sort, dir, selList]);

  // Sobe ao topo ao trocar de página (mais agradavel em listas grandes).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [safePage]);

  if (ready && !user)
    return (
      <p className="status muted">
        <Link to="/login">{t("Entra")}</Link> {t("para veres a tua lista.")}
      </p>
    );
  if (loading)
    return (
      <div className="sub-page">
        <GridSkeleton count={12} label={t("A carregar a tua lista")} />
      </div>
    );
  if (error) return <p className="status error">{error}</p>;

  const tituloNota = notaItem
    ? displayTitle(notaItem, settings.animeTitleLang === "romaji")
    : "";

  return (
    <div className="sub-page">
      <NavBiblioteca />
      <h1 className="page-title">{t("Biblioteca")}</h1>
      {offline && (
        <p className="lib-offline" role="status">
          {t("Sem internet — a mostrar os dados guardados.")}
        </p>
      )}
      {items.length > 0 && (
        <div className="lib-header">
          <button
            type="button"
            className="lib-filtros-toggle lib-vista"
            aria-expanded={filtrosAbertos}
            aria-controls="lib-filtros"
            onClick={() => setFiltrosAbertos((abertos) => !abertos)}
          >
            {filtrosAbertos ? t("Ocultar filtros") : t("Filtros e ordenação")}
            {filtrosAtivos > 0 && ` (${filtrosAtivos})`}
          </button>
          {!filtrosAbertos && filtrosAtivos > 0 && (
            <p className="muted lib-resumo">{[
              filter !== "all" && t(FILTERS.find((f) => f.id === filter)?.label),
              typeFilter !== "all" && t(TYPE_FILTERS.find((f) => f.id === typeFilter)?.label),
              minScore > 0 && t("{n} ou mais", { n: minScore }), ...genreSel,
            ].filter(Boolean).join(" · ")}</p>
          )}
          <div id="lib-filtros" className={filtrosAbertos ? "lib-filtros abertos" : "lib-filtros"}>
            <div className="lib-toolbar">
              <div className="lib-sort">
                <label htmlFor="lib-sort-sel">{t("Ordenar por")}</label>
                <select
                  id="lib-sort-sel"
                  value={sort}
                  disabled={vista === "timeline"}
                  onChange={(e) => setSort(e.target.value)}
                >
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {t(s.label)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="lib-sort-dir"
                  disabled={vista === "timeline"}
                  title={dir === "desc" ? t("Descendente") : t("Ascendente")}
                  aria-label={dir === "desc" ? t("Descendente") : t("Ascendente")}
                  onClick={() => setDir(dir === "desc" ? "asc" : "desc")}
                >
                  {dir === "desc" ? "↓" : "↑"}
                </button>
              </div>

              {/* Filtro por nota minima: vive na URL como os outros (`?nota=80`),
                  para a vista filtrada voltar igual e poder ser partilhada. */}
              <div className="lib-sort lib-nota">
                <label htmlFor="lib-nota-sel">{t("Nota mínima")}</label>
                <select
                  id="lib-nota-sel"
                  value={minScore}
                  onChange={(e) => setMinScore(Number(e.target.value))}
                >
                  <option value={0}>{t("Qualquer nota")}</option>
                  {NOTAS_MINIMAS.map((n) => (
                    <option key={n} value={n}>
                      {t("{n} ou mais", { n })}
                    </option>
                  ))}
                </select>
              </div>

              {/* Duas vistas da MESMA lista. Na timeline o `sort` nao se aplica, e o
                  botao desliga-se: sem isso quem clicasse em "Titulo" veria a lista
                  continuar cronologica, sem nenhuma explicacao. */}
              <button
                type="button"
                className={"lib-vista" + (vista === "timeline" ? " on" : "")}
                aria-pressed={vista === "timeline"}
                onClick={() => setVista(vista === "grade" ? "timeline" : "grade")}
              >
                {vista === "timeline" ? t("Ver em grelha") : t("Ver por data")}
              </button>
            </div>

            <div className="lib-filtros-grupos">
              <div className="lib-grupo" role="group" aria-label={t("Estado")}>
                <span className="lib-grupo-rot">{t("Estado")}</span>
                <div className="lib-filters">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`tf-chip ${filter === f.id ? "active" : ""}`}
                      aria-pressed={filter === f.id}
                      onClick={() => setFilter(f.id)}
                    >
                      {t(f.label)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lib-grupo" role="group" aria-label={t("Tipo")}>
                <span className="lib-grupo-rot">{t("Tipo")}</span>
                <div className="lib-filters">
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
              </div>

              {hasGenres && (
                <div className="lib-grupo" role="group" aria-label={t("Género")}>
                  <span className="lib-grupo-rot">{t("Género")}</span>
                  <div className="lib-filters">
                    <button
                      type="button"
                      className={`tf-chip ${genreSel.size ? "active" : ""}`}
                      aria-haspopup="dialog"
                      aria-expanded={genreOpen}
                      aria-pressed={genreSel.size > 0}
                      onClick={() => setGenreOpen(true)}
                    >
                      {t("Filtrar por género")}{genreSel.size ? ` (${genreSel.size})` : ""}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {temWatchlist && filter === "watchlist" && selList == null && (
              <details className="lib-acoes-secundarias">
                <summary>{t("Gerir watchlist")}</summary>
                <button
                  type="button"
                  className="btn ghost danger lib-wl-clear"
                  onClick={() => setWlOpen(true)}
                >
                  {t("Limpar watchlist")}
                </button>
              </details>
            )}
          </div>
        </div>
      )}

      {/* Listas personalizadas: "Tudo" + cada lista, com gestao (criar/renomear/apagar). */}
      {items.length > 0 && (
        <div
          className="lib-grupo lib-grupo-listas"
          role="group"
          aria-label={t("Listas")}
        >
          <span className="lib-grupo-rot">{t("Listas")}</span>
          <div className="lib-lists">
            <button
              type="button"
              className={`tf-chip ${selList == null ? "active" : ""}`}
              aria-pressed={selList == null}
              onClick={() => setSelList(null)}
            >
              {t("Tudo")}
            </button>
            {lists.map((l) => (
              <span
                key={l.id}
                className={`lib-list-chip ${selList === l.id ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="lib-list-open"
                  aria-pressed={selList === l.id}
                  title={t("Abrir lista {nome}", { nome: l.name })}
                  onClick={() => setSelList(l.id)}
                >
                  {l.name} <span className="muted">{l.count}</span>
                  {l.mine === false && l.owner?.username && (
                    <span className="muted lib-list-owner">@{l.owner.username}</span>
                  )}
                </button>
                {selList === l.id && l.mine !== false && (
                  <span className="lib-list-actions">
                    <button
                      type="button"
                      className="lib-list-btn"
                      title={t("Renomear")}
                      aria-label={t("Renomear lista {nome}", { nome: l.name })}
                      onClick={() => openListModal("rename", l.id, l.name)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="lib-list-btn danger"
                      title={t("Apagar lista")}
                      aria-label={t("Apagar lista {nome}", { nome: l.name })}
                      onClick={() => openListModal("delete", l.id)}
                    >
                      ✕
                    </button>
                  </span>
                )}
              </span>
            ))}
            <button
              type="button"
              className="tf-chip lib-list-new"
              onClick={() => openListModal("create")}
            >
              {t("+ Nova lista")}
            </button>
          </div>
        </div>
      )}

      {vista === "grade" && shown.length > 0 && (
        <p className="lib-dica-o muted">
          {t("Dica: passa o rato ou foca um título e carrega em «o» para marcar visto e dar nota.")}
        </p>
      )}

      {listModal && (
        <div className="modal-overlay" onClick={() => setListModal(null)}>
          <div
            ref={listModalRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lib-lista-modal-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="lib-lista-modal-titulo">
                {listModal.action === "delete"
                  ? t("Apagar lista")
                  : listModal.action === "rename"
                  ? t("Renomear lista")
                  : t("Nova lista")}
              </h3>
              <button
                type="button"
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setListModal(null)}
              >
                ✕
              </button>
            </div>
            {listModal.action === "delete" ? (
              <>
                <p className="muted" style={{ padding: "0 20px" }}>
                  {t("Apagar esta lista? Os títulos continuam na biblioteca, só saem da lista.")}
                </p>
                <div className="modal-actions">
                  <button
                    className="modal-btn ghost"
                    disabled={listBusy}
                    onClick={() => setListModal(null)}
                  >
                    {t("Cancelar")}
                  </button>
                  <button
                    className="modal-btn danger"
                    disabled={listBusy}
                    onClick={confirmDeleteList}
                  >
                    {t("Apagar")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div style={{ padding: "0 20px" }}>
                  <Field label={t("Nome da lista:")}>
                    <input
                      value={listName}
                      maxLength={60}
                      autoFocus
                      onChange={(e) => setListName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && submitListModal()}
                      placeholder={t("Ex.: Para ver com amigos")}
                    />
                  </Field>
                </div>
                <div className="modal-actions">
                  <button
                    className="modal-btn ghost"
                    disabled={listBusy}
                    onClick={() => setListModal(null)}
                  >
                    {t("Cancelar")}
                  </button>
                  <button
                    className="modal-btn"
                    disabled={listBusy || !listName.trim()}
                    onClick={submitListModal}
                  >
                    {listModal.action === "rename" ? t("Guardar") : t("Criar")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {wlOpen && (
        <div className="modal-overlay" onClick={() => setWlOpen(false)}>
          <div
            ref={wlRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lib-wl-modal-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="lib-wl-modal-titulo">{t("Limpar watchlist")}</h3>
              <button
                type="button"
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setWlOpen(false)}
              >
                ✕
              </button>
            </div>
            <p className="muted" style={{ padding: "0 20px" }}>
              {t("Remove os títulos da watchlist (os que já viste ou avaliaste ficam, só perdem a marca de watchlist). Que watchlist queres apagar?")}
            </p>
            <div className="wl-clear-opts">
              {[
                { id: "movie", label: "Filmes" },
                { id: "tv", label: "Séries" },
                { id: "anime", label: "Anime" },
                { id: "all", label: "Todos" },
              ].map((o) => (
                <button
                  key={o.id}
                  className={`modal-btn ${o.id === "all" ? "" : "ghost"}`}
                  disabled={clearing}
                  onClick={() => clearWatchlist(o.id)}
                >
                  {t(o.label)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {genreOpen && (
        <div className="modal-overlay" onClick={() => setGenreOpen(false)}>
          <div
            ref={genreRef}
            className="modal lib-genre-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lib-genre-modal-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="lib-genre-modal-titulo">{t("Filtrar por género/tema")}</h3>
              <button
                type="button"
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setGenreOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="lib-genre-groups">
              {genreGroups.map((grp) => (
                <div key={grp.id} className="lib-genre-group">
                  <h4 className="lib-genre-group-title">{t(grp.label)}</h4>
                  <div className="lib-genre-tags">
                    {grp.genres.map((g) => (
                        <button
                        key={g}
                        type="button"
                        className={`tf-chip ${genreSel.has(g) ? "active" : ""}`}
                        aria-pressed={genreSel.has(g)}
                        onClick={() => toggleGenre(g)}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-actions">
            <button
                type="button"
                className="modal-btn ghost"
                disabled={!genreSel.size}
                onClick={limparGeneros}
              >
                {t("Limpar{n}", { n: genreSel.size ? ` (${genreSel.size})` : "" })}
              </button>
              <button
                type="button"
                className="modal-btn"
                onClick={() => setGenreOpen(false)}
              >
                {t("Aplicar")}
              </button>
            </div>
          </div>
        </div>
      )}

      {notaItem && (
        <div className="modal-overlay" onClick={fecharNotaRapida}>
          <div
            ref={notaRef}
            className="modal nota-rapida"
            role="dialog"
            aria-modal="true"
            aria-labelledby="nota-rapida-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="nota-rapida-titulo">{t("Marcar visto e dar nota")}</h3>
              <button
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={fecharNotaRapida}
              >
                ✕
              </button>
            </div>
            <p className="muted nota-rapida-nome">{tituloNota}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                guardarNotaRapida();
              }}
            >
              <Field
                label={t("Nota (1 a 100):")}
                help={t("Deixa em branco para marcar só como visto.")}
                error={notaFalha}
                className="nota-rapida-campo"
              >
                <input
                  id="nota-rapida-input"
                  type="number"
                  min={1}
                  max={100}
                  inputMode="numeric"
                  value={notaTexto}
                  autoFocus
                  onChange={(e) => setNotaTexto(e.target.value)}
                />
              </Field>
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-btn ghost"
                  disabled={notaBusy}
                  onClick={fecharNotaRapida}
                >
                  {t("Cancelar")}
                </button>
                <button type="submit" className="modal-btn" disabled={notaBusy}>
                  {t("Guardar")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!shown.length ? (
        items.length === 0 ? (
          <div className="lib-vazio">
            <p className="lib-vazio-texto">
              {t(
                "A tua lista está vazia. Abre um filme/série e adiciona à watchlist, marca como visto ou dá nota."
              )}
            </p>
            <Link className="btn" to="/">
              {t("Explorar catálogo")}
            </Link>
          </div>
        ) : selList != null ? (
          <p className="muted">
            {t('Esta lista está vazia. Abre um filme/série e usa o botão «+ Lista».')}
          </p>
        ) : (
          <p className="muted">{t("Nada nesta categoria.")}</p>
        )
      ) : vista === "timeline" ? (
        <Timeline
          itens={shown}
          tituloDe={(it) => displayTitle(it, settings.animeTitleLang === "romaji")}
        />
      ) : (
        <>
        <div className="grid">
          {paged.map((it) => {
            // `titulo`, e nao `t`: `t` ja e' a funcao de traducao (useT()).
            const titulo = displayTitle(it, settings.animeTitleLang === "romaji");
            return (
            <LinkFicha
              key={`${it.type}-${it.tmdbId}`}
              to={`/details/${it.type}/${it.tmdbId}`}
              className="card card-portrait lib-card"
              aria-label={it.score ? `${titulo} ${it.score}/100` : titulo}
              onMouseEnter={() => setCartaoAtivo({ type: it.type, tmdbId: it.tmdbId })}
              onFocus={() => setCartaoAtivo({ type: it.type, tmdbId: it.tmdbId })}
            >
              <div className="card-poster">
                <ImagemCapa
                  path={it.poster}
                  alt={titulo}
                  largura={settings.cardW}
                  fallback={<div className="lib-card-sem-capa" aria-hidden="true">{titulo}</div>}
                />
                <div className="card-scrim" />
                {it.score ? <span className="card-rating">{it.score}/100</span> : null}
                {it.watched ? (
                  <span className="card-watched" title={t("Visto")}>
                    <CheckIcon />
                  </span>
                ) : null}
                {it.watchlist && !it.watched ? (
                  <span className="card-watchlist">+</span>
                ) : null}
                {selList != null && (
                  <button
                    className="card-remove"
                    title={t("Remover da lista")}
                    aria-label={t("Remover {titulo} da lista", { titulo })}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeFromList(it);
                    }}
                  >
                    ✕
                  </button>
                )}
                <div className="card-footer">
                  <h3 className="card-title">{titulo}</h3>
                </div>
              </div>
            </LinkFicha>
            );
          })}
        </div>
        {pageCount > 1 && (
          <div className="lib-pager">
            <button
              className="lib-pager-btn"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
            >
              {t("← Anterior")}
            </button>
            <span className="lib-pager-info">
              {t(
                shown.length === 1 // i18n
                  ? "Página {p} de {n} · 1 título"
                  : "Página {p} de {n} · {t} títulos",
                { p: safePage, n: pageCount, t: shown.length }
              )}
            </span>
            <button
              className="lib-pager-btn"
              disabled={safePage >= pageCount}
              onClick={() => setPage(safePage + 1)}
            >
              {t("Seguinte →")}
            </button>
          </div>
        )}
        </>
      )}
    </div>
  );
}
