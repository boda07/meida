// Perfil de um utilizador: cabeçalho com avatar/bio, botão de seguir e as
// abas Biblioteca / Listas / Seguidores / A seguir.
//
// Privacidade: se o perfil for privado e eu não for o dono, a API esconde a
// biblioteca/listas (canView=false) e mostramos um aviso.
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import ImagemCapa from "../components/ImagemCapa.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import Avatar from "../components/Avatar.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { GridSkeleton } from "../components/Skeletons.jsx";
import { CheckIcon } from "../components/icons.jsx";
import NotaBarra from "../components/NotaBarra.jsx";
import ProfileStats from "../components/ProfileStats.jsx";
import FeedSection from "../components/FeedSection.jsx";
import Compatibilidade from "../components/Compatibilidade.jsx";
import { statsFrom } from "../components/profileStats.js";
import { useT } from "../i18n/I18nContext.jsx";
import { useTeclaEsc } from "../components/useTeclaEsc.js";

// Título a mostrar: para anime respeita a opção ingles/romaji guardada no servidor.
function displayTitle(it, romaji) {
  if (it.type === "anime") {
    return romaji ? it.titleRomaji || it.title : it.titleEn || it.title;
  }
  return it.title;
}

// Grelha de cartoes com paginacao.
//
// O mesmo componente serve a biblioteca do perfil e as listas. Com 539 titulos
// de uma vez a pagina media quase tres ecras de scroll e nao se via o fim, o
// que e' pior do que nao ver nada: a pessoa fica a achar que a lista acaba ali.
// 60 por pagina e' o mesmo que a biblioteca principal, para o dedo saber onde
// esta o "Seguinte" sem o procurar.
function PosterGrid({ items, empty, romaji, porPagina = 60 }) {
  const { settings } = useSettings();
  const t = useT();
  // Os hooks ficam ANTES de qualquer return. "A carregar" e' null, nao lista
  // vazia, e devolver mais cedo mudaria a ordem dos hooks entre renders — o que
  // o React nao perdoa e mostra como "os hooks mudaram de ordem entre renders".
  const [page, setPage] = useState(1);
  const grelhaRef = useRef(null);

  const lista = items || [];
  const pageCount = Math.max(1, Math.ceil(lista.length / porPagina));
  // A pagina nunca passa do fim. Acontece sem avisar quando se apaga um titulo
  // estando na ultima pagina: sem este limite aparecia uma pagina vazia e o
  // "Seguinte" continuava a poder ser carregado.
  const safePage = Math.min(page, pageCount);
  const paged = lista.slice((safePage - 1) * porPagina, safePage * porPagina);

  // Mudar de perfil, de lista ou de aba volta sempre a primeira pagina. Sem isto
  // abrir o perfil de outra pessoa mostrava a pagina 9 do perfil anterior.
  useEffect(() => {
    setPage(1);
  }, [items]);

  function mudarPara(n) {
    setPage(n);
    // Sobe ate ao inicio da grelha, e de proposito instantaneo.
    //
    // Com `behavior: "smooth"` o salto nao acontecia: o React volta a desenhar
    // os 60 cartoes logo a seguir e o Chrome cancela o movimento suave a meio
    // (medido a 2026-10-07: ficava no scroll de baixo a ver a pagina nova fora
    // do ecra). E um salto suave de quase 4000 px e' uma espera, nao uma
    // transicao — aqui a pessoa pediu outra pagina, nao uma animacao.
    grelhaRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }

  if (!items) return <GridSkeleton count={12} label={t("A carregar...")} />;
  if (!items.length) return <p className="muted">{empty}</p>;
  return (
    <>
      <div className="grid" ref={grelhaRef}>
      {paged.map((it) => {
        // `titulo`, e NAO `t`. O `t` do `useT()` e' o tradutor; um `t` local
        // aqui tapa-o dentro do callback, e a linha do `title={t("Visto")}` mais
        // abaixo tentava CHAMAR o titulo como se fosse funcao. Com um titulo
        // visto rebentava a pagina toda — e, como o `ErrorBoundary` estava
        // partido, dava um ecra em branco sem forma de sair (2026-10-11).
        const titulo = displayTitle(it, romaji);
        return (
          <Link
            key={`${it.type}-${it.tmdbId}`}
            to={`/details/${it.type}/${it.tmdbId}`}
            className="card card-portrait"
          >
            <div className="card-poster">
              <ImagemCapa
                path={it.poster}
                alt={titulo}
                largura={settings.cardW}
                fallback={<div className="card-noposter">{titulo}</div>}
              />
              <div className="card-scrim" />
              {it.score ? <NotaBarra nota={it.score} /> : null}
              {it.score ? <span className="card-rating">{it.score}/100</span> : null}
              {it.watched ? (
                <span className="card-watched" title={t("Visto")}>
                  <CheckIcon />
                </span>
              ) : null}
              {it.watchlist && !it.watched ? <span className="card-watchlist">+</span> : null}
              <div className="card-footer">
                <h3 className="card-title">{titulo}</h3>
              </div>
            </div>
          </Link>
        );
      })}
      </div>
      {/* `lib-pager` de proposito: as mesmas regras da biblioteca principal, para
          o botao ter o mesmo aspeto nos dois sitios. Com uma pagina so nao se
          mostra nada — um "Pagina 1 de 1" e' ruido. */}
      {pageCount > 1 && (
        <div className="lib-pager">
          <button
            className="lib-pager-btn"
            disabled={safePage <= 1}
            onClick={() => mudarPara(safePage - 1)}
          >
            {t("← Anterior")}
          </button>
          <span className="lib-pager-info">
            {t(
              lista.length === 1 // i18n
                ? "Página {p} de {n} · 1 título"
                : "Página {p} de {n} · {t} títulos",
              { p: safePage, n: pageCount, t: lista.length }
            )}
          </span>
          <button
            className="lib-pager-btn"
            disabled={safePage >= pageCount}
            onClick={() => mudarPara(safePage + 1)}
          >
            {t("Seguinte →")}
          </button>
        </div>
      )}
    </>
  );
}

export default function UserProfile() {
  const t = useT();
  const { username } = useParams();
  const { user } = useAuth();
  const { settings } = useSettings();
  const romaji = settings.animeTitleLang === "romaji";
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // A aba inicial e' a atividade: e' o "o que esta pessoa anda a ver", a mesma
  // pergunta que a Home responde. A biblioteca continua a um clique.
  const [tab, setTab] = useState("activity");
  const [items, setItems] = useState(null);
  // Quantos titulos a pessoa esta a ver AGORA. Sai do diario (status
  // "watching"), nao da biblioteca: e' o unico sitio onde "a ver"
  // significa mesmo o presente. So existe no teu proprio perfil.
  const [aVerAgora, setAVerAgora] = useState(null);
  const [lists, setLists] = useState(null);
  const [openList, setOpenList] = useState(null);
  const [openListItems, setOpenListItems] = useState(null);
  const [people, setPeople] = useState(null);
  // Lista aberta no modal a partir da faixa de numeros ("followers" | "following").
  // E' separada da aba `people`: a faixa abre a lista sem mudar de aba.
  const [peopleModal, setPeopleModal] = useState(null);
  const [modalPeople, setModalPeople] = useState(null);
  const [busy, setBusy] = useState(false);
  // O bloqueio corta follows e avisos nos dois sentidos e nao ha volta atras
  // para eles. O aviso tem de vir ANTES do pedido; desbloquear fica imediato.
  const [confirmarBloqueio, setConfirmarBloqueio] = useState(false);

  // Esc fecha o aviso, como nos outros modais.
  useTeclaEsc(() => setConfirmarBloqueio(false), { active: confirmarBloqueio });
  useTeclaEsc(() => setPeopleModal(null), { active: Boolean(peopleModal) });

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setProfile(null);
    setItems(null);
    setLists(null);
    setPeople(null);
    setPeopleModal(null);
    setModalPeople(null);
    setOpenList(null);
    setOpenListItems(null);
    setTab("activity");
    setConfirmarBloqueio(false);
    api
      .userProfile(username)
      .then((d) => alive && setProfile(d))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [username, t.idioma]);

  const canView = Boolean(profile?.canView);

  // A biblioteca carrega sempre que se pode ver, e nao so quando a aba
  // "Biblioteca" esta' activa: e' dela que saem a capa e os numeros, e esses
  // fazem parte da identidade do perfil. Se so carregasse com a aba, abrir o
  // perfil em "Seguidores" mostraria um perfil sem capa nem numeros.
  useEffect(() => {
    if (!canView || items !== null) return;
    api
      .userLibrary(username)
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]));
  }, [canView, username, items]);

  // Diario, so para contar o "a ver agora". Num perfil que nao e' o teu nao
  // se pede (o diario de outra pessoa nao e' publico) e o numero fica a null,
  // o que faz a UI esconder a linha em vez de mostrar um 0 enganador.
  useEffect(() => {
    if (!profile?.isMe || !canView) {
      setAVerAgora(null);
      return;
    }
    let vivo = true;
    api
      .progress()
      .then((d) => {
        if (!vivo) return;
        const n = (d.items || []).filter((i) => i.status === "watching").length;
        setAVerAgora(n);
      })
      .catch(() => vivo && setAVerAgora(null));
    return () => {
      vivo = false;
    };
  }, [profile?.isMe, canView, username]);

  // O resto das abas carrega so quando pedidas.
  useEffect(() => {
    if (!canView) return;
    if (tab === "lists" && lists === null) {
      api
        .userLists(username)
        .then((d) => setLists(d.lists || []))
        .catch(() => setLists([]));
    } else if ((tab === "followers" || tab === "following") && people === null) {
      const fn = tab === "followers" ? api.userFollowers : api.userFollowing;
      fn(username)
        .then((d) => setPeople(d.users || []))
        .catch(() => setPeople([]));
    }
  }, [canView, tab, username, lists, people]);

  async function toggleFollow() {
    if (!user || !profile) return;
    setBusy(true);
    try {
      const d = profile.isFollowing
        ? await api.unfollow(profile.user.id)
        : await api.follow(profile.user.id);
      setProfile((p) => ({
        ...p,
        isFollowing: d.isFollowing,
        followers: d.followers ?? p.followers,
      }));
    } catch {
      /* ignora */
    } finally {
      setBusy(false);
    }
  }

  async function toggleBlock() {
    if (!user || !profile) return;
    setBusy(true);
    try {
      if (profile.blockedByMe) await api.unblock(profile.user.id);
      else await api.block(profile.user.id);
      // Volta a ler o perfil: e' o servidor que diz o que ficou visivel e se o
      // bloqueio existe. Assim a UI nao inventa um estado que o store recusou.
      const d = await api.userProfile(username);
      setProfile(d);
      setItems(null);
      setLists(null);
      setPeople(null);
      setPeopleModal(null);
      setModalPeople(null);
      setOpenList(null);
      setOpenListItems(null);
      setTab("activity");
    } catch {
      /* ignora */
    } finally {
      setBusy(false);
    }
  }

  // Bloquear pede confirmacao; desbloquear nao. O aviso existe porque o
  // servidor apaga os follows e as notificacoes dos dois lados e o desbloqueio
  // nao os repoe.
  function pedirBloqueio() {
    if (!user || !profile) return;
    if (profile.blockedByMe) {
      toggleBlock();
      return;
    }
    setConfirmarBloqueio(true);
  }

  function confirmarEBloquear() {
    setConfirmarBloqueio(false);
    toggleBlock();
  }

  function switchTab(id) {
    setTab(id);
    if (id === "followers" || id === "following") setPeople(null);
  }

  // A faixa de numeros abre a lista num modal, sem trocar de aba: o ecra que
  // esta' por baixo fica como estava.
  function openPeople(tipo) {
    setPeopleModal(tipo);
    setModalPeople(null);
    const fn = tipo === "followers" ? api.userFollowers : api.userFollowing;
    fn(username)
      .then((d) => setModalPeople(d.users || []))
      .catch(() => setModalPeople([]));
  }

  async function showList(id) {
    setOpenList(id);
    setOpenListItems(null);
    try {
      const d = await api.userList(username, id);
      setOpenListItems(d.list?.items || []);
    } catch {
      setOpenListItems([]);
    }
  }

  if (loading) return <LoadingStatus>{t("A carregar o perfil")}</LoadingStatus>;
  if (error) return <p className="status error">{error}</p>;
  if (!profile) return null;

  const u = profile.user;
  const isMe = profile.isMe;
  const bloqueado = Boolean(profile.blockedByMe);
  // As estatisticas so fazem sentido com a biblioteca carregada. Durante o
  // carregamento a zona dos numeros nao aparece: mostrar zeros que a seguir
  // seriam numeros reais e' pior do que nao mostrar nada.
  const stats = items === null ? null : statsFrom(items);
  // Num perfil privado visto por outra pessoa a biblioteca nao vem, e por isso
  // nao ha capa nem numeros. Mostrar "0 titulos" seria mentira: o perfil pode
  // ter muitos, e so que aquele utilizador nao os pode ver.
  const temDados = items !== null && items.length > 0;

  return (
    <div className="sub-page profile-page">
      {/* Identidade: avatar, nome, bio e accoes. Sem capa e sem sobreposicoes,
          ver o comentario no CSS. */}
      <header className="profile-header">
        <Avatar avatar={u.avatar} name={u.username} size={76} userId={u.id} />
        <div className="profile-id">
          <h2 className="profile-username">{u.username}</h2>
          {u.bio && <p className="profile-bio">{u.bio}</p>}
          {!u.isPublic && (
            <div className="profile-social">
              <span className="profile-private">{t("Perfil privado")}</span>
            </div>
          )}
        </div>
        <div className="profile-actions">
          {isMe ? (
            <Link className="modal-btn ghost" to="/settings">
              {t("Editar perfil")}
            </Link>
          ) : (
            user && (
              <>
                {canView && !bloqueado && (
                  <Link
                    className="modal-btn ghost"
                    to={`/dois/${encodeURIComponent(u.username)}`}
                  >
                    {t("Escolher para os dois")}
                  </Link>
                )}
                {!bloqueado && (
                  <button
                    className={`modal-btn ${profile.isFollowing ? "ghost" : ""}`}
                    onClick={toggleFollow}
                    disabled={busy}
                  >
                    {profile.isFollowing ? "A seguir" : "Seguir"}
                  </button>
                )}
                <button
                  className={`modal-btn ${bloqueado ? "" : "ghost"}`}
                  onClick={pedirBloqueio}
                  disabled={busy}
                >
                  {bloqueado ? t("Desbloquear") : t("Bloquear")}
                </button>
              </>
            )
          )}
        </div>
      </header>

      {/* Números: a faixa começa pelos números da biblioteca (quando há) e acaba
          em seguidores / a seguir. São texto, não cartões — o número grande no
          acento carrega o peso e o rótulo pequeno em maiúsculas diz o que é.
          Seguidores e a seguir abrem a lista num modal, sem trocar a aba. */}
      <dl className="profile-stats">
        {stats && temDados && (
          <>
          <div className="profile-stat">
            <dt>{stats.total === 1 ? t("título") : t("títulos")}</dt>
            <dd>{stats.total}</dd>
          </div>
          <div className="profile-stat">
            <dt>{stats.vistos === 1 ? t("visto") : t("vistos")}</dt>
            <dd>{stats.vistos}</dd>
          </div>
          {/* {t("A ver agora")} e' outra coisa que "para ver", e e' o que o
              utilizador espera ler em "a ver": o diario guarda um
              `status: watching`, que so passa a existir depois de arrancar um
              titulo. A watchlist e' a intencao. Sao numeros separados.
              So no teu proprio perfil — o diario de outra pessoa nao e'
              publico, e mostrar 0 ai seria mentira. */}
          {aVerAgora !== null && (
            <div className="profile-stat">
              <dt>{t("a ver agora")}</dt>
              <dd>{aVerAgora}</dd>
            </div>
          )}
          <div className="profile-stat">
            <dt>{t("para ver")}</dt>
            <dd>{stats.aVer}</dd>
          </div>
          {/* So aparecem quando ha. Um "0 em pausa" fixo no perfil so ocupa
              espaco e chateia. */}
          {stats.emPausa > 0 && (
            <div className="profile-stat">
              <dt>{t("em pausa")}</dt>
              <dd>{stats.emPausa}</dd>
            </div>
          )}
          {stats.abandonados > 0 && (
            <div className="profile-stat">
              <dt>{stats.abandonados === 1 ? t("abandonado") : t("abandonados")}</dt>
              <dd>{stats.abandonados}</dd>
            </div>
          )}
          {stats.media !== null && (
            <div className="profile-stat">
              <dt>{t("média")}</dt>
              <dd>{stats.media}</dd>
            </div>
          )}
          </>
        )}
        <div className="profile-stat profile-stat-btn">
          <dt>{t("Seguidores")}</dt>
          <dd>{profile.followers}</dd>
          <button
            type="button"
            className="profile-stat-open"
            aria-label={t("Ver seguidores")}
            onClick={() => openPeople("followers")}
          />
        </div>
        <div className="profile-stat profile-stat-btn">
          <dt>{t("A seguir")}</dt>
          <dd>{profile.following}</dd>
          <button
            type="button"
            className="profile-stat-open"
            aria-label={t("Ver a seguir")}
            onClick={() => openPeople("following")}
          />
        </div>
      </dl>

      <Compatibilidade
        compatibilidade={profile.compatibility}
        username={u.username}
        romaji={romaji}
      />

      {!bloqueado && (
      <div className="profile-tabs" role="tablist">
        {[
          { id: "activity", label: "Atividade" },
          { id: "library", label: "Biblioteca" },
          { id: "lists", label: "Listas" },
          { id: "stats", label: "Estatísticas" },
          { id: "followers", label: "Seguidores" },
          { id: "following", label: "A seguir" },
        ].map((sep) => (
          <button
            key={sep.id}
            role="tab"
            aria-selected={tab === sep.id}
            className={`profile-tab ${tab === sep.id ? "active" : ""}`}
            onClick={() => switchTab(sep.id)}
          >
            {t(sep.label)}
          </button>
        ))}
      </div>
      )}

      {bloqueado ? (
        <p className="muted profile-locked">
          {t("Bloqueaste este utilizador. Não vê o teu perfil, os teus comentários nem as tuas notificações.")}
        </p>
      ) : !canView ? (
        <p className="muted profile-locked">
          {t("🔒 Este perfil é privado.")}{" "}
          {user ? t("Segue o utilizador, mas a biblioteca só ele a vê.") : t("Entra para o adicionares.")}
        </p>
      ) : tab === "activity" ? (
        <FeedSection username={username} />
      ) : tab === "library" ? (
        <PosterGrid items={items} empty={t("A biblioteca está vazia.")} romaji={romaji} />
      ) : tab === "stats" ? (
        <ProfileStats items={items} dono={isMe} />
      ) : tab === "lists" ? (
        <div className="profile-lists">
          {lists === null ? (
            <p className="muted">{t("A carregar...")}</p>
          ) : lists.length === 0 ? (
            <p className="muted">{t("Ainda sem listas.")}</p>
          ) : (
            <div className="profile-list-chips">
              {lists.map((l) => (
                <button
                  key={l.id}
                  className={`tf-chip ${openList === l.id ? "active" : ""}`}
                  onClick={() => showList(l.id)}
                >
                  {l.name} <span className="muted">{l.count}</span>
                </button>
              ))}
            </div>
          )}
          {openList != null && (
            <PosterGrid items={openListItems} empty={t("Esta lista está vazia.")} romaji={romaji} />
          )}
        </div>
      ) : (
        <div className="profile-people">
          {people === null ? (
            <p className="muted">{t("A carregar...")}</p>
          ) : people.length === 0 ? (
            <p className="muted">{t("Ninguém por aqui.")}</p>
          ) : (
            <ul className="people-list">
              {people.map((p) => (
                <li key={p.id} className="people-row">
                  <Link to={`/u/${encodeURIComponent(p.username)}`} className="people-link">
                    <Avatar avatar={p.avatar} name={p.username} size={40} userId={p.id} />
                    <span>{p.username}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {peopleModal && (
        <div className="modal-overlay" onClick={() => setPeopleModal(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pessoas-modal-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="pessoas-modal-titulo">
                {peopleModal === "followers" ? t("Seguidores") : t("A seguir")}
              </h3>
              <button
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setPeopleModal(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              {modalPeople === null ? (
                <p className="muted">{t("A carregar...")}</p>
              ) : modalPeople.length === 0 ? (
                <p className="muted">{t("Ninguém por aqui.")}</p>
              ) : (
                <ul className="people-list">
                  {modalPeople.map((p) => (
                    <li key={p.id} className="people-row">
                      <Link
                        to={`/u/${encodeURIComponent(p.username)}`}
                        className="people-link"
                        onClick={() => setPeopleModal(null)}
                      >
                        <Avatar avatar={p.avatar} name={p.username} size={40} userId={p.id} />
                        <span>{p.username}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmarBloqueio && (
        <div className="modal-overlay" onClick={() => setConfirmarBloqueio(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bloquear-confirmar-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="bloquear-confirmar-titulo">
                {t("Bloquear {nome}?", { nome: u.username })}
              </h3>
              <button
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setConfirmarBloqueio(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p className="muted">
                {t(
                  "As ligações de seguir e as notificações entre vocês são apagadas. Desbloquear não as restaura."
                )}
              </p>
            </div>
            <div className="modal-actions">
              <button
                className="modal-btn ghost"
                onClick={() => setConfirmarBloqueio(false)}
              >
                {t("Cancelar")}
              </button>
              <button className="modal-btn" onClick={confirmarEBloquear}>
                {t("Bloquear")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
