import Onboarding from "./components/OnboardingLazy.jsx";
import { lazy, Suspense, useEffect, useLayoutEffect, useState, useRef } from "react";
import { Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import Header from "./components/Header.jsx";
import AppFullscreen from "./components/AppFullscreen.jsx";
import NavBaixo from "./components/NavBaixo.jsx";
import MiniPlayer from "./miniplayer/MiniPlayerAdiado.jsx";
import Home from "./pages/Home.jsx";
import ChangelogAdiado from "./components/ChangelogAdiado.jsx";
import AvisoAtualizacao from "./components/AvisoAtualizacao.jsx";
import BackButton from "./components/BackButton.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import LoadingStatus from "./components/LoadingStatus.jsx";
import FichaACarregar from "./details/FichaACarregar.jsx";
import { carregarFicha } from "./details/carregarFicha.js";
import PaletaComandos from "./components/PaletaComandos.jsx";
import { useT } from "./i18n/I18nContext.jsx";
import { useAuth } from "./auth/AuthContext.jsx";
import { onboardingStore } from "./storage/onboarding.js";
import { generosParaDiscover } from "./onboarding/generosParaDiscover.js";
import { useCssRestante } from "./components/useCssRestante.js";
import { useRegistarServiceWorker } from "./components/useRegistarServiceWorker.js";

const Feed = lazy(() => import("./pages/Feed.jsx"));
const Calendar = lazy(() => import("./pages/Calendar.jsx"));
const Category = lazy(() => import("./pages/Category.jsx"));
const Search = lazy(() => import("./pages/Search.jsx"));
const Details = lazy(carregarFicha);
const Library = lazy(() => import("./pages/Library.jsx"));
const History = lazy(() => import("./pages/History.jsx"));
const Diary = lazy(() => import("./pages/Diary.jsx"));
const Achievements = lazy(() => import("./pages/Achievements.jsx"));
  const Stats = lazy(() => import("./pages/Stats.jsx"));
  const Wrapped = lazy(() => import("./pages/Wrapped.jsx"));
const Styleguide = lazy(() => import("./pages/Styleguide.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx"));
const PickForMe = lazy(() => import("./pages/PickForMe.jsx"));
const Compare = lazy(() => import("./pages/Compare.jsx"));
const AllRow = lazy(() => import("./pages/AllRow.jsx"));
const Users = lazy(() => import("./pages/Users.jsx"));
const UserProfile = lazy(() => import("./pages/UserProfile.jsx"));
const EscolherParaDois = lazy(() => import("./pages/EscolherParaDois.jsx"));
const Person = lazy(() => import("./pages/Person.jsx"));
const Collection = lazy(() => import("./pages/Collection.jsx"));

/**
 * Os generos que o onboarding deixou escolhidos.
 *
 * **E' esta funcao que da' sentido aos generos escolhidos.** Sem ela a escolha
 * ficava guardada no `localStorage` e nunca mais era lida — uma preferencia morta,
 * que e' exactamente o que o proprio `onboarding.js` avisa que nao se deve
 * fazer. O consumidor e' `/api/discover?genres=...`, e a escolha entra como a
 * **primeira linha** da Home, acima do catalogo.
 *
 * **So entra depois de o onboarding ter sido mesmo feito.** Uma pessoa que
 * dispensou o wizard nao ganha uma linha de generos que nao escolheu.
 */
function generosEscolhidos() {
  const v = onboardingStore.get();
  if (!v || v.jaDispensado !== true) return "";
  if (!Array.isArray(v.generos)) return "";
  /**
   * **Cada genero e' um `{ id, name }`**, nao uma string: o `/api/discover`
   * precisa do id e a pessoa precisa do nome. Fazer `join(",")` no array
   * inteiro mandava `{"id":80,"name":"Crime"},{"id":12,...}` para o TMDB, que
   * devolvia uma lista vazia **sem erro** — e a linha nunca aparecia.
   *
   * Fica o `generosParaDiscover()` do modulo puro a fazer a conversao; aqui
   * so' se passa o valor guardado, sem duplicar a regra.
   */
  return generosParaDiscover(v.generos);
}

export default function App() {
  const t = useT();
  const { user, ready } = useAuth();
  const servidor = window.MEIDA_REMOTE_DATA_BASE || window.MEIDA_API_BASE || "local";
  const conta = ready ? JSON.stringify([servidor, user?.id ?? null]) : null;
  const { pathname, hash } = useLocation();
  const navegacao = useNavigationType();
  const anterior = useRef(pathname);
  useLayoutEffect(() => {
    if (anterior.current !== pathname && navegacao !== "POP" && !hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    anterior.current = pathname;
  }, [pathname, hash, navegacao]);
  const semChrome = pathname === "/login" || pathname === "/register";
  useCssRestante();
  useRegistarServiceWorker();

  /*
   * O onboarding e' **montado sempre que ha sessao**, e quem decide se ele se
   * ve e' o proprio componente, via `deveMostrar()`.
   *
   * A primeira versao gateava a MONTAGEM em `ob &&`, o que e' o oposto e estava
   * errado pelo motivo mais basico que ha: quem decide precisa de estar montado
   * para decidir. Com o gate no `App`, a unica forma de `ob` ser `true` era
   * alguem o ligar, e nao havia quem o ligasse — o wizard nunca aparecia a
   * ninguem, e nenhuma verificacao o apanhava porque o `deveMostrar` estava
   * la dentro, e nao reached.
   *
   * `force` existe para o atalho "importar" das Definicoes: ai mostra-se mesmo
   * com titulos, porque foi a pessoa que pediu.
   */
  const [forcar, setForcar] = useState(false);

  // O atalho: `window` e' o unico sitio onde um link de outra pagina pode
  // chamar. E' desligado no fim, porque sem isso o pedido abria o onboarding
  // em todas as navegacoes seguintes.
  useEffect(() => {
    if (!user) return undefined;
    window.abrirOnboarding = () => setForcar(true);
    return () => {
      delete window.abrirOnboarding;
    };
  }, [user]);

  return (
    <div className="app">
      <AvisoAtualizacao />
      {/* O Header e o BackButton ficam FORA do boundary, e nao e' um detalhe de
          estilo: e' o que garante que uma pagina que rebenta NAO leva a
          navegacao com ela. Com o header dentro, o "ecra em branco" do teu
          amigo nao tinha botao de voltar nenhum (2026-10-11). A regra e' simples:
          o que permite SAIR do erro nunca fica dentro do que apanha o erro. */}
      {/* Nas paginas de entrar/criar conta nao ha navegacao: o unico caminho
          e' o proprio formulario (ou o link "Voltar ao catalogo"). */}
      {!semChrome && (
        <>
          {pathname !== "/" && <BackButton />}
          <AppFullscreen />
          <ChangelogAdiado />
          {/* A paleta de comandos (Ctrl/Cmd+K) fica fora do boundary das paginas,
              como a barra: e' navegacao e tem de funcionar mesmo com uma pagina em
              erro. Mas tem um boundary proprio (fallback nulo): um erro dentro da
              paleta nao pode desmontar a app inteira e deixar so' o fundo. */}
          <ErrorBoundary fallback={null}>
            <PaletaComandos />
          </ErrorBoundary>
          <Header key={conta} conta={conta} />
          {/* A barra de baixo, pela mesma razao: e' navegacao, e uma pagina que
              rebenta nao pode levar a navegacao com ela. So se ve abaixo de
              `LIMITE` (720 px) — e' CSS, nao JavaScript, para nao haver um estado
              que possa estar errado enquanto o dedo arrasta o ecra. */}
          <NavBaixo />
          {/* O mini-player fica fora do boundary, como a navegacao: uma pagina que
              rebenta nao pode levar o video que continua a dar. */}
          <MiniPlayer />
        </>
      )}
      {/* O onboarding tambem fica FORA do boundary: quem acabou de criar a conta
          pode estar a ver um erro de rede, e um wizard que depende da pagina
          para aparecer e' um wizard que nunca aparece. Monta-se com sessao
          (`user`) e decide por si; `count === null` (ainda a carregar) esconde-o
          dentro, porque quem tem titulos nunca o pode ver. */}
      {user && (
        <Onboarding aberto={forcar} forcar={forcar} onFechar={() => setForcar(false)} />
      )}
      <ErrorBoundary>
        <main className="content">
          <Suspense fallback={<LoadingStatus>{t("A carregar")}</LoadingStatus>}>
            <Routes>
              <Route path="/" element={<Home generos={generosEscolhidos()} />} />
              <Route path="/feed" element={<Feed />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/movies" element={<Category key="movies" category="movies" title={t("Filmes")} />} />
              <Route path="/series" element={<Category key="tv" category="tv" title={t("Séries")} />} />
              <Route path="/anime" element={<Category key="anime" category="anime" title={t("Anime")} />} />
              <Route path="/search" element={<Search key={conta} conta={conta} />} />
              <Route path="/all/:rowId" element={<AllRow />} />
              <Route
                path="/details/:type/:id"
                element={<Suspense fallback={<FichaACarregar />}><Details /></Suspense>}
              />
              <Route path="/person/:source/:id" element={<Person />} />
              <Route path="/collection/:id" element={<Collection />} />
              <Route path="/library" element={<Library />} />
              <Route path="/history" element={<History />} />
              <Route path="/diary" element={<Diary />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/wrapped" element={<Wrapped />} />
              <Route path="/styleguide" element={<Styleguide />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/pick" element={<PickForMe />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/users" element={<Users />} />
              <Route path="/u/:username" element={<UserProfile />} />
              <Route path="/dois/:username" element={<EscolherParaDois />} />
              <Route path="/login" element={<Login mode="login" />} />
              <Route path="/register" element={<Login mode="register" />} />
            </Routes>
          </Suspense>
        </main>
      </ErrorBoundary>
    </div>
  );
}
