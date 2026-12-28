import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import NotificationBell from "./NotificationBell.jsx";
import ProfileMenu from "./ProfileMenu.jsx";
import WatchParty from "./WatchParty.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { abreAoMontar, fechaNoBlur, textoParaGuardar } from "./headerPesquisa.js";
import { noBrowser, URL_RELEASE } from "../lib/web.js";
import { abrirPaleta } from "./paletaStore.js";

function HomeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function FilmIcon() {
  // Camera de cinema: dois carreteis em cima, corpo e lente.
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <circle cx="8" cy="6" r="2.2" />
      <circle cx="13" cy="6" r="2.2" />
      <rect x="2" y="8" width="13" height="10" rx="2" />
      <path d="M15 12 L21 9.5 L21 16.5 L15 14 Z" />
    </svg>
  );
}

function TVIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
      <polyline points="17 2 12 7 7 2" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="12 2 15.09 10.26 24 10.27 17.77 16.88 20.84 25.12 12 19.77 3.16 25.12 6.23 16.88 0 10.27 8.91 10.26 12 2" />
    </svg>
  );
}

function FeedIcon() {
  // Linha de atividade: diz "o que se passa" sem ser mais um coracao.
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <polyline points="3 12 7 12 10 5 14 19 17 12 21 12" />
    </svg>
  );
}

function CalendarIcon() {
  // Grelha de calendario: a pagina semanal, sem mais um coracao.
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 2.5v4M16 2.5v4" />
      <circle cx="8" cy="13" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="13" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="13" r="1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="17" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="17" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function DiceIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Seta para baixo a entrar numa linha: o "descarregar" de sempre.
function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v11" />
      <polyline points="7.5 10.5 12 15 16.5 10.5" />
      <path d="M4 19h16" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

// Simbolo de comando (a tecla com o lacinho): e' o icone da paleta Ctrl/Cmd+K.
function CommandIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
    </svg>
  );
}

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const t = useT();
  const onSearchPage = location.pathname === "/search";
  const textoNaUrl = onSearchPage ? new URLSearchParams(location.search).get("q") || "" : "";

  // So' na pagina de pesquisa, e so' sem texto na URL. Os dois argumentos
  // contam: ver `abreAoMontar`.
  const [searchOpen, setSearchOpen] = useState(abreAoMontar(textoNaUrl, onSearchPage));
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  // Foca o input assim que a pesquisa abre; tira-lhe o foco quando fecha.
  // O `blur` do fecho e' que abaixa o teclado no telefone: o input continua no
  // DOM (so' encolhe para 0 px), portanto fechar sem largar o foco deixava a
  // pessoa a escrever para um campo invisivel.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    if (searchOpen) el.focus();
    else if (document.activeElement === el) el.blur();
  }, [searchOpen]);

  // Se chegamos a /search?q=... por URL/refresh, preenche o input.
  useEffect(() => {
    if (onSearchPage) setQuery(textoParaGuardar(textoNaUrl));
    // só na montagem inicial
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pesquisa instantanea (estilo Netflix): cada tecla atualiza os resultados.
  // A barra fica aberta enquanto se escreve — e' a pesquisa a vivo que se quer
  // ver; ela fecha-se quando se larga o campo, no `onBlur` de baixo.
  const onChange = (value) => {
    setQuery(value);
    const q = value.trim();
    if (q) {
      // replace: não enche o histórico a cada tecla.
      navigate(`/search?q=${encodeURIComponent(q)}`, { replace: true });
    } else if (onSearchPage) {
      navigate("/search", { replace: true });
    }
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
    // Fecha para o menu voltar aos botoes. O `query` NAO e' limpo: e' o que
    // permite tocar outra vez na pesquisa e acertar o que se escreveu.
    setSearchOpen(false);
  };

  return (
    <header className={`nav-bar ${searchOpen ? "pesquisa-aberta" : ""}`}>
      <div className="nav-left">
        <nav className="nav-links" onClick={() => setSearchOpen(false)}>
          <NavLink to="/" end title={t("Início")}>
            <HomeIcon />
            <span>{t("Início")}</span>
          </NavLink>
          <NavLink to="/movies" title={t("Filmes")}>
            <FilmIcon />
            <span>{t("Filmes")}</span>
          </NavLink>
          <NavLink to="/series" title={t("Séries")}>
            <TVIcon />
            <span>{t("Séries")}</span>
          </NavLink>
          <NavLink to="/anime" title={t("Anime")}>
            <StarIcon />
            <span>{t("Anime")}</span>
          </NavLink>
          <NavLink
            to="/feed"
            title={t("Feed")}
            className="nav-feed"
            aria-label={t("Feed")}
          >
            <FeedIcon />
          </NavLink>
          <NavLink
            to="/calendar"
            title={t("Calendário")}
            className="nav-calendar"
            aria-label={t("Calendário")}
          >
            <CalendarIcon />
          </NavLink>
          <NavLink to="/pick" title={t("Escolhe algo para mim")} className="nav-dice" aria-label={t("Escolhe algo para mim")}>
            <DiceIcon />
          </NavLink>

          {/* Só no site. Na app de desktop e' absurdo oferecer "descarregar a
              app" — a pessoa ja a tem. A regra esta' em `lib/web.js`; ve o
              ficheiro para o porque de nao vir do runtime-config.

              Aqui tem de ser `noBrowser()`, NUNCA `ehVersaoWeb()`. A funcao pura
              recebe o `hostname` como argumento; chamada sem argumentos recebe
              `undefined`, cai em `if (!host) return false` e o botao NUNCA
              aparecia — em lado nenhum, nem no site. Foi assim que passou
              despercebido: `testar-web.mjs` exercita a funcao pura com
              argumentos explicitos, por isso o erro do CHAMADOR era invisivel.
              `noBrowser()` e' a mesma pergunta a ir buscar o `window` — e e' a
              unica forma de a fazer sem escrever o `window` a mao. */}
          {noBrowser() && (
            <a
              className="nav-descarregar"
              href={URL_RELEASE}
              target="_blank"
              rel="noopener noreferrer"
              title={t("Descarregar a app para o computador")}
            >
              <DownloadIcon />
              <span>{t("Descarregar a app")}</span>
            </a>
          )}
        </nav>
      </div>

      <div className="nav-right">
        {/* Porta para a paleta de comandos (Ctrl/Cmd+K). O atalho vive no
            `usePaletaComandos`; no telefone fica na folha "Mais". */}
        <button
          type="button"
          className="paleta-gatilho"
          aria-label={t("Abrir a paleta de comandos")}
          title={t("Paleta de comandos (Ctrl+K)")}
          onClick={() => abrirPaleta()}
        >
          <CommandIcon />
          <kbd>{t("Ctrl K")}</kbd>
        </button>
        <form className={`search ${searchOpen ? "open" : ""}`} onSubmit={submitSearch}>
          <button
            type="button"
            className="icon-btn"
            aria-label={t("Pesquisar")}
            title={t("Pesquisar")}
            onClick={() => {
              if (searchOpen) submitSearch({ preventDefault: () => {} });
              else setSearchOpen(true);
            }}
          >
            <SearchIcon />
          </button>
          <input
            ref={inputRef}
            type="text"
            aria-label={t("Títulos, pessoas, géneros")}
            placeholder={t("Títulos, pessoas, géneros")}
            value={query}
            onChange={(e) => onChange(e.target.value)}
            onBlur={(e) => {
              // Fecha quando a pessoa larga o campo. O `relatedTarget` e' o que
              // impede o fechar/abrir a dar a volta ao tocar no botao.
              if (fechaNoBlur(e.relatedTarget, e.currentTarget.form)) setSearchOpen(false);
            }}
          />
        </form>
        <WatchParty />
        {/* O sino fica antes do perfil: e' sobre a pessoa, nao sobre a app. */}
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
  );
}
