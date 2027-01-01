import LinkFicha from "../components/LinkFicha.jsx";
// «Escolher para os dois»: a interseccao das duas watchlists, a
// compatibilidade de gosto e a lista partilhada do par.
//
// A pagina nao decide privacidade nem bloqueios: `GET /api/users/:username/duo`
// ja' recusa perfis privados/bloqueados e devolve so' o que pode ser visto.
// Aqui a pessoa escolhe um titulo da watchlist em comum (aleatorio), guarda-o
// na lista dos dois e ve/edita essa lista.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, imageUrl } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import Avatar from "../components/Avatar.jsx";
import Compatibilidade from "../components/Compatibilidade.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { useT } from "../i18n/I18nContext.jsx";

function displayTitle(it, romaji) {
  if (it.type === "anime") {
    return romaji ? it.titleRomaji || it.title : it.titleEn || it.title;
  }
  return it.title || it.titleEn || it.titleRomaji;
}

function chave(it) {
  return `${it.type}-${it.tmdbId}`;
}

// Cartaz pequeno para a escolha, a watchlist comum e a lista dos dois. O botao
// de tirar fica FORA do Link para nao navegar ao remover.
function CartaoTitulo({ item, romaji, onRemove }) {
  const t = useT();
  const titulo = displayTitle(item, romaji);
  const poster = imageUrl(item.poster, "w342");
  return (
    <div className="duo-card">
      <LinkFicha
        to={`/details/${item.type}/${item.tmdbId}`}
        className="card card-portrait"
      >
        <div className="card-poster">
          {poster ? (
            <img src={poster} alt={titulo} loading="lazy" />
          ) : (
            <div className="card-noposter">{titulo}</div>
          )}
          {item.score != null && <span className="card-rating">{item.score}/100</span>}
          <div className="card-scrim" />
          <div className="card-footer">
            <h3 className="card-title">{titulo}</h3>
          </div>
        </div>
      </LinkFicha>
      {onRemove && (
        <button
          type="button"
          className="duo-card-remove"
          aria-label={t("Tirar da lista")}
          title={t("Tirar da lista")}
          onClick={() => onRemove(item)}
        >
          ✕
        </button>
      )}
    </div>
  );
}

export default function EscolherParaDois() {
  const t = useT();
  const { username } = useParams();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { settings } = useSettings();
  const romaji = settings.animeTitleLang === "romaji";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [escolha, setEscolha] = useState(null);
  const [aviso, setAviso] = useState(null); // { tipo: "ok" | "erro", texto }
  const [guardando, setGuardando] = useState(false);
  const [sharedLists, setSharedLists] = useState([]);
  const [selList, setSelList] = useState(null);
  const [listItems, setListItems] = useState(null);
  const [listError, setListError] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!userId) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError(null);
    setData(null);
    setEscolha(null);
    setAviso(null);
    setSharedLists([]);
    setSelList(null);
    setListItems(null);
    setListError(null);
    api
      .duo(username)
      .then((d) => {
        if (!alive) return;
        setData(d);
        const listas = d.sharedLists || [];
        setSharedLists(listas);
        if (listas.length) setSelList(listas[0].id);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [username, userId, t.idioma]);

  // Carrega os titulos da lista dos dois selecionada.
  useEffect(() => {
    if (selList == null) {
      setListItems(null);
      setListError(null);
      return undefined;
    }
    let alive = true;
    setListItems(null);
    setListError(null);
    api
      .listTitles(selList)
      .then((d) => alive && setListItems(d.list.items || []))
      .catch((e) => alive && setListError(e.message));
    return () => {
      alive = false;
    };
  }, [selList, t.idioma]);

  // Escolhe um titulo aleatorio da watchlist em comum, evitando repetir o que
  // esta' no ecra quando ha mais do que uma opcao.
  function escolherAleatorio() {
    const lista = data?.watchlist || [];
    if (!lista.length) return;
    let idx = Math.floor(Math.random() * lista.length);
    if (escolha && lista.length > 1) {
      let voltas = 0;
      while (chave(lista[idx]) === chave(escolha) && voltas < 8) {
        idx = Math.floor(Math.random() * lista.length);
        voltas++;
      }
    }
    setEscolha(lista[idx]);
    setAviso(null);
  }

  async function guardarEscolha() {
    if (!escolha || guardando) return;
    setGuardando(true);
    setAviso(null);
    try {
      const d = await api.saveDuoPick(username, {
        tmdbId: escolha.tmdbId,
        type: escolha.type,
        title: displayTitle(escolha, romaji),
        poster: escolha.poster || null,
      });
      const lista = d.list;
      const resumo = {
        id: lista.id,
        name: lista.name,
        count: lista.items?.length ?? 0,
        owner: lista.owner,
        mine: lista.mine,
        shared: true,
      };
      setSharedLists((prev) =>
        prev.some((l) => l.id === resumo.id)
          ? prev.map((l) => (l.id === resumo.id ? resumo : l))
          : [resumo, ...prev]
      );
      setSelList(lista.id);
      setListItems(lista.items || []);
      setAviso({ tipo: "ok", texto: t("Guardado na lista dos dois.") });
      // O handler devolve os titulos guardados; pede a versao localizada em
      // segundo plano (a lista ja' aparece logo com o que veio).
      api
        .listTitles(lista.id)
        .then((x) => setListItems(x.list.items || []))
        .catch(() => {
          /* fica a versao guardada */
        });
    } catch (e) {
      setAviso({
        tipo: "erro",
        texto: e.message || t("Não foi possível guardar."),
      });
    } finally {
      setGuardando(false);
    }
  }

  async function removerDaLista(item) {
    if (selList == null) return;
    setListError(null);
    try {
      await api.removeListTitle(selList, item.tmdbId, item.type);
      setListItems((prev) =>
        (prev || []).filter((x) => !(x.tmdbId === item.tmdbId && x.type === item.type))
      );
      setSharedLists((prev) =>
        prev.map((l) =>
          l.id === selList ? { ...l, count: Math.max(0, (l.count || 1) - 1) } : l
        )
      );
    } catch (e) {
      setListError(e.message);
    }
  }

  if (!userId) {
    return (
      <div className="sub-page duo-page">
        <h2 className="row-title">{t("Escolher para os dois")}</h2>
        <p className="muted">
          {t("Entra na tua conta para escolher o que ver com outra pessoa.")}
        </p>
        <Link className="modal-btn" to="/login">
          {t("Entrar")}
        </Link>
      </div>
    );
  }

  if (loading) return <LoadingStatus>{t("A carregar...")}</LoadingStatus>;
  if (error) return <p className="status error">{error}</p>;
  if (!data) return null;

  const u = data.user;
  const comp = data.compatibility;
  const watchlist = data.watchlist || [];

  return (
    <div className="sub-page duo-page">
      <header className="duo-head">
        <Avatar avatar={u.avatar} name={u.username} size={56} userId={u.id} />
        <div className="duo-head-id">
          <h2 className="row-title">{t("Escolher para os dois")}</h2>
          <p className="muted">
            {t("O que os dois querem ver, num só sítio.")}
          </p>
        </div>
        <Link
          className="modal-btn ghost"
          to={`/u/${encodeURIComponent(u.username)}`}
        >
          {t("Ver perfil")}
        </Link>
      </header>

      <Compatibilidade
        compatibilidade={comp}
        username={u.username}
        romaji={romaji}
      />

      <section className="duo-section">
        <h3 className="row-title">{t("Watchlist em comum")}</h3>
        {watchlist.length === 0 ? (
          <p className="muted">
            {t("Ainda não há títulos na watchlist dos dois.")}
          </p>
        ) : (
          <>
            <p className="muted duo-hint">
              {watchlist.length === 1
                ? t("1 título que os dois querem ver.")
                : t("{n} títulos que os dois querem ver.", {
                    n: watchlist.length,
                  })}
            </p>
            <button
              type="button"
              className="pick-btn"
              onClick={escolherAleatorio}
            >
              {escolha ? t("🎲 Escolher outra") : t("🎲 Escolher para os dois")}
            </button>

            {escolha && (
              <div className="pick-result">
                <h3 className="row-title">{t("A escolha para os dois")}</h3>
                <div className="pick-result-row">
                  <CartaoTitulo item={escolha} romaji={romaji} />
                  <div className="duo-save-block">
                    <button
                      type="button"
                      className="pick-btn"
                      onClick={guardarEscolha}
                      disabled={guardando}
                    >
                      {guardando
                        ? t("A guardar...")
                        : t("Guardar na lista dos dois")}
                    </button>
                    {aviso && (
                      <p
                        className={`muted duo-msg ${
                          aviso.tipo === "erro" ? "status error" : ""
                        }`}
                        role="status"
                      >
                        {aviso.texto}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid duo-watchlist-grid">
              {watchlist.map((it) => (
                <CartaoTitulo key={chave(it)} item={it} romaji={romaji} />
              ))}
            </div>
          </>
        )}
      </section>

      <section className="duo-section">
        <h3 className="row-title">{t("Lista dos dois")}</h3>
        {sharedLists.length === 0 ? (
          <p className="muted">
            {t(
              "Ainda não há nada guardado. Escolhe um título e guarda-o aqui."
            )}
          </p>
        ) : (
          <>
            <div className="profile-list-chips">
              {sharedLists.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`tf-chip ${selList === l.id ? "active" : ""}`}
                  onClick={() => {
                    setSelList(l.id);
                    setAviso(null);
                  }}
                >
                  {l.name} <span className="muted">{l.count}</span>
                </button>
              ))}
            </div>
            {listError && <p className="status error">{listError}</p>}
            {listItems === null ? (
              <p className="muted">{t("A carregar...")}</p>
            ) : listItems.length === 0 ? (
              <p className="muted">{t("A lista dos dois está vazia.")}</p>
            ) : (
              <div className="grid">
                {listItems.map((it) => (
                  <CartaoTitulo
                    key={chave(it)}
                    item={it}
                    romaji={romaji}
                    onRemove={removerDaLista}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
