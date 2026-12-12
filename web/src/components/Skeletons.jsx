import { useT } from "../i18n/I18nContext.jsx";

// Esqueletos de carregamento. A forma segue o hero e os cartoes reais para
// evitar saltos quando os dados chegam. Sao apenas visuais: o texto acessivel
// fica num unico `role="status"` em cada bloco.
function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-card-poster skeleton-shimmer" />
      <div className="skeleton-card-footer">
        <span className="skeleton-line skeleton-card-title" />
        <span className="skeleton-line skeleton-card-title sk-short" />
        <span className="skeleton-line skeleton-card-sub" />
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="hero hero-skeleton" aria-hidden="true">
      <div className="skeleton-hero-bg skeleton-shimmer" />
      <div className="hero-content">
        <div className="skeleton-hero-title">
          <span className="skeleton-line" />
          <span className="skeleton-line" />
        </div>
        <div className="skeleton-hero-bottom">
          <span className="skeleton-line skeleton-hero-meta" />
          <span className="skeleton-line skeleton-hero-body" />
          <span className="skeleton-line skeleton-hero-body sk-short" />
          <div className="skeleton-hero-actions">
            <span className="skeleton-pill" />
            <span className="skeleton-pill sk-ghost" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function RowsSkeleton({ count = 3, label }) {
  const t = useT();
  return (
    <>
      <span className="skeleton-status" role="status" aria-live="polite">
        {label ?? t("A carregar")}
      </span>
      {Array.from({ length: count }, (_, i) => (
        <section className="row skeleton-row" aria-hidden="true" key={i}>
          <div className="row-header">
            <span className="skeleton-line skeleton-row-title" />
            <span className="skeleton-line skeleton-row-more" />
          </div>
          <div className="row-scroll">
            {Array.from({ length: 7 }, (_, j) => (
              <SkeletonCard key={j} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

export function GridSkeleton({ count = 12, label }) {
  const t = useT();
  return (
    <div className="skeleton-grid" role="status" aria-live="polite">
      <span className="skeleton-status">{label ?? t("A carregar")}</span>
      <div className="grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}
