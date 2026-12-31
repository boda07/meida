import { lazy, Suspense, useMemo } from "react";
import { WrappedLink } from "../components/WrappedLink.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import LimiteAdiado from "../components/LimiteAdiado.jsx";
import Hero from "../components/Hero.jsx";
import MediaRow from "../components/MediaRow.jsx";
import { HeroSkeleton, RowsSkeleton } from "../components/Skeletons.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { pickHeroes } from "../home/destaques.js";
import { useCatalogo } from "../home/useCatalogo.js";

// Quem nao tem sessao nao tem "continua a ver": o componente so' e' pedido a
// quem esta' autenticado.
const ContinueWatching = lazy(() => import("../components/ContinueWatching.jsx"));
// Sugestoes a partir das notas altas: tambem so' com sessao e em chunk proprio.
const PodiasGostar = lazy(() => import("../components/PodiasGostar.jsx"));

/**
 * @param {object} p
 * @param {string} [p.generos]  os generos escolhidos no onboarding, separados
 *   por virgulas, ja em pronto para o `/api/discover`. Vem do `App.jsx`.
 *
 * A Home abre pelo slideshow dos destaques do catalogo, com as rows por baixo.
 * O catalogo comeca pela linha dos generos escolhidos no onboarding.
 */
export default function Home({ generos = "" }) {
  const t = useT();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { rows, porGenero, error, loading } = useCatalogo(generos);
  const heroes = useMemo(() => pickHeroes(rows), [rows]);
  const temHero = !error && (loading || heroes.length > 0);
  const fundoAmbiente = (settings.bgStyle || "none") === "none";

  return (
    <div className={`catalog-page home home-page${temHero ? " com-hero" : ""}`}>
      {fundoAmbiente ? <div className="home-fundo" aria-hidden="true" /> : null}
      {error ? null : loading ? (
        <HeroSkeleton />
      ) : heroes.length ? (
        <Hero items={heroes} fundoAmbiente={fundoAmbiente} />
      ) : null}
      {user && new Date().getMonth() === 11 && <WrappedLink destaque />}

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
                href={`/all/ob-generos?genres=${encodeURIComponent(generos)}&title=${encodeURIComponent(porGenero.title)}`}
              />
            ) : null}
            {rows.map((row) => {
              const ranked = row.id === "trending";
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
