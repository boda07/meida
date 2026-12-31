import { lazy, Suspense, useMemo } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import LimiteAdiado from "../components/LimiteAdiado.jsx";
import Hero from "../components/Hero.jsx";
import MediaRow from "../components/MediaRow.jsx";
import { HeroSkeleton, RowsSkeleton } from "../components/Skeletons.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { pickHeroes } from "../home/destaques.js";
import { useCatalogo } from "../home/useCatalogo.js";

// O feed de atividade so' aparece com sessao. Fica num chunk proprio (com o
// useAtividade e a lista) para nao pesar na Home de quem so' quer o catalogo.
const FeedSection = lazy(() => import("../components/FeedSection.jsx"));
// Quem nao tem sessao nao tem "continua a ver": o componente so' e' pedido a
// quem esta' autenticado.
const ContinueWatching = lazy(() => import("../components/ContinueWatching.jsx"));
// Sugestoes a partir das notas altas: tambem so' com sessao (sai da biblioteca
// de quem entrou) e em chunk proprio.
const PodiasGostar = lazy(() => import("../components/PodiasGostar.jsx"));

/**
 * @param {object} p
 * @param {string} [p.generos]  os generos escolhidos no onboarding, separados
 *   por virgulas, ja em pronto para o `/api/discover`. Vem do `App.jsx`.
 *
 * A pagina abre pelo **slideshow** dos destaques do catalogo, como o
 * cinejoy.pk: uma imagem grande no topo e as rows por baixo. O slideshow tinha
 * saido em 1.7.6, quando o feed passou a abrir a pagina; volta por cima do feed.
 *
 * O **feed de atividade** fica a seguir: a app e' para ver coisas, e o que os
 * outros andam a ver e' uma boa porta de entrada. O catalogo vem depois, com a
 * linha dos generos escolhidos no onboarding como primeira das rows.
 *
 * Os dados vem de `useCatalogo`; a pagina desenha e nada mais.
 */
export default function Home({ generos = "" }) {
  const t = useT();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { rows, porGenero, error, loading } = useCatalogo(generos);
  // A escolha e' aleatoria, mas so' muda quando o catalogo muda: sem o
  // `useMemo`, cada render baralhava os destaques outra vez.
  const heroes = useMemo(() => pickHeroes(rows), [rows]);
  const temHero = !error && (loading || heroes.length > 0);
  // O fundo ambiente (imagem do slide desfocada, fixa atras da pagina) e' so'
  // para quem nao escolheu imagem nem padrao: quem tem um fundo seu ja' tem o
  // que quer ver. A CSS repete esta guarda, para o caso de o atributo mudar.
  const fundoAmbiente = (settings.bgStyle || "none") === "none";

  return (
    <div className={`catalog-page home home-feed-page${temHero ? " com-hero" : ""}`}>
      {/* Rede de seguranca do fundo: um gradiente fixo por baixo da imagem do
          slide. Se a imagem falhar (sem rede, CDN em baixo) ou o Hero nao
          desenhar, a pagina fica com este gradiente em vez de preto. E' so'
          CSS, sem imagens, sem animacoes e sem depender dos dados. */}
      {fundoAmbiente ? <div className="home-fundo" aria-hidden="true" /> : null}
      {/* O slideshow so' aparece quando ha destaques; sem catalogo (erro do
          TMDB) a pagina fica como estava, com o aviso de erro. */}
      {error ? null : loading ? (
        <HeroSkeleton />
      ) : heroes.length ? (
        <Hero items={heroes} fundoAmbiente={fundoAmbiente} />
      ) : null}
      {/* O feed aparece mesmo que o catalogo ainda esteja a carregar (ou tenha
          falhado). Antes, um erro do TMDB escondia a pagina inteira — e o feed
          nao depende do TMDB para nada.
          Sem sessao nao ha feed: `/api/feed` exige autenticacao e um 401 no
          primeiro bloco da Home parecia a app partida a quem so' quer espreitar
          o catalogo. Quem nao tem conta ve o catalogo de sempre.
          Desligado nas Definicoes (`mostrarFeedHome`), a Home e' so' catalogo. */}
      {user && settings.mostrarFeedHome !== false ? (
        <LimiteAdiado>
          <Suspense fallback={null}>
            <FeedSection showHeader />
          </Suspense>
        </LimiteAdiado>
      ) : null}

      <div className="rows">
        {user ? (
          <LimiteAdiado>
            <Suspense fallback={null}>
              <ContinueWatching />
            </Suspense>
          </LimiteAdiado>
        ) : null}
        {user ? (
          <LimiteAdiado>
            <Suspense fallback={null}>
              <PodiasGostar />
            </Suspense>
          </LimiteAdiado>
        ) : null}
        {error ? (
          <div className="status error">
            <p>{t("Não consegui carregar o catálogo: {erro}", { erro: error })}</p>
            <p className="muted">
              {t("Verifica que criaste {ficheiro} com a tua chave do TMDB.", {
                ficheiro: <code>server/.env</code>,
              })}
            </p>
          </div>
        ) : loading ? (
          <RowsSkeleton count={3} />
        ) : (
          <>
            {porGenero ? (
              <MediaRow
                key={porGenero.id}
                title={porGenero.title}
                items={porGenero.items}
                // A row dos generos nao e' uma lista fixa: leva os escolhidos no
                // onboarding e o titulo ja' traduzido (o servidor nao sabe qual e').
                href={`/all/ob-generos?genres=${encodeURIComponent(generos)}&title=${encodeURIComponent(porGenero.title)}`}
              />
            ) : null}
            {rows.map((row) => {
              const ranked = row.id === "trending";
              // "Ver todos" abre a lista COMPLETA desta linha (paginada), nao a
              // categoria inteira: "Filmes populares" tem de abrir os filmes
              // populares, e nao a pagina de Filmes com as suas proprias rows.
              return (
                <MediaRow
                  key={row.id}
                  title={ranked ? t("Top 10 da semana") : t(row.title)}
                  items={ranked ? row.items.slice(0, 10) : row.items}
                  href={`/all/${row.id}`}
                  ranked={ranked}
                  landscape={row.id === "popular-tv"}
                />
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
