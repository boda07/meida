import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, imageUrl } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";

// O `width`/`height` NAO sao cosmeticos: um `<svg>` sem eles e' um elemento
// substituido com dimensao automatica, e dentro de um `inline-flex` sem espaco
// para o conteudo o browser dava-lhe 0x0 — os dois botoes mais visiveis da app
// ficavam SEM ICONE (medido: 0x0px). Todos os icones de `icons.jsx` ja levam
// `width`/`height`; estes dois eram copias locais que se esqueceram.
function PlayIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="12 2 15 9 22 9 17 13 19 20 12 16 5 20 7 13 2 9 9 9" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

const heroBg = (it) => imageUrl(it.backdrop, "w1280") || imageUrl(it.poster, "w780");

// O hero so pede as imagens do slide ativo, do anterior (para o crossfade) e do
// seguinte. Antes desenhava seis camadas com `backgroundImage` inline e o
// browser pedia as seis de uma vez (716 KB no mobile em Lighthouse, cinco com
// opacity 0). Agora e' um `<img>` normal: o ativo leva `fetchpriority="high"`
// e o `srcSet` deixa o mobile escolher w780 em vez de w1280.
const heroSrcSet = (it) => {
  const path = it.backdrop || it.poster;
  if (!path || /^https?:\/\//i.test(path)) return undefined;
  const tamanhos = it.backdrop ? ["w780", "w1280"] : ["w342", "w500", "w780"];
  return tamanhos
    .map((tam) => `${imageUrl(path, tam)} ${Number(tam.slice(1))}w`)
    .join(", ");
};

// Titulos de anime sao muitas vezes enormes (e empurram os botoes para fora da
// caixa). Escolhe um tamanho mais pequeno conforme o comprimento; a CSS ainda
// limita a 2 linhas com reticencias como rede de seguranca.
const titleSize = (t = "") => {
  const n = t.length;
  if (n > 46) return "is-xs";
  if (n > 30) return "is-sm";
  if (n > 18) return "is-md";
  return "";
};

// Banner com slideshow: roda entre varios destaques (crossfade), com bolinhas
// para navegar. Aceita `items` (lista) ou `item` (um so). So entram os que tem
// imagem de fundo.
//
// `fundoAmbiente` marca o hero para quem nao escolheu imagem nem padrao de
// fundo: a imagem ocupa o ecra todo e o fim desvanece para a cor do fundo da
// Home, para nao haver uma linha no corte.
export default function Hero({ items, item, fundoAmbiente = false }) {
  const t = useT();
  const { settings } = useSettings();
  const list = (items && items.length ? items : item ? [item] : []).filter(
    (i) => i && heroBg(i)
  );

  const [idx, setIdx] = useState(0);
  const [logo, setLogo] = useState(null);
  const [pausado, setPausado] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  });
  const lastIdxRef = useRef(0);
  const touchStartRef = useRef(null);

  // Recomeca do inicio quando a lista muda (ex.: troca de idioma/pagina).
  const firstId = list[0]?.id;
  useEffect(() => {
    setIdx(0);
    lastIdxRef.current = 0;
  }, [firstId]);

  // Avanca sozinho; cada mudanca re-arma o temporizador (manual tambem).
  // Com `prefers-reduced-motion` comeca parado; a pausa fica sempre na mao.
  useEffect(() => {
    if (list.length <= 1 || pausado) return undefined;
    const temporizador = setTimeout(() => setIdx((i) => (i + 1) % list.length), 7000);
    return () => clearTimeout(temporizador);
  }, [idx, list.length, pausado]);

  // Guarda o indice anterior (mantem-se opaco por baixo durante o crossfade).
  const prevIdx = lastIdxRef.current;
  useEffect(() => {
    lastIdxRef.current = idx;
  }, [idx]);

  const safe = list.length ? idx % list.length : 0;
  const current = list[safe];
  const chaveAtual = current ? `${current.type}-${current.id}` : "";

  // O logotipo vem do TMDB (`/api/logo`). So' o slide ativo o pede; se nao
  // houver logo ou o pedido falhar, o `<h1>` mostra o titulo em texto.
  useEffect(() => {
    let vivo = true;
    setLogo(null);
    if (!current || (current.type !== "movie" && current.type !== "tv")) return undefined;
    if (!/^\d+$/.test(String(current.id))) return undefined;
    api.logo(current.type, current.id)
      .then((d) => {
        if (vivo && d?.logo) setLogo({ chave: chaveAtual, path: d.logo });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveAtual, settings.titleLang, t.idioma]);

  if (!list.length) return null;

  const logoAtual = logo && logo.chave === chaveAtual ? logo.path : null;
  const to = `/details/${current.type}/${current.id}`;
  const go = (n) => setIdx((i) => (i + n + list.length) % list.length);

  // Swipe horizontal no telemovel (ignora taps e deslizes verticais).
  //
  // O toque chama-se `toque`, nunca `t`: neste ficheiro `t` e' sempre o tradutor
  // do `useT()`, e um `t` local a tapar-lo ja' custou um ecra em branco na app
  // (2026-10-11). O teste `testar-i18n.mjs` obriga a que `t` seja so' o tradutor.
  const onTouchStart = (e) => {
    if (list.length <= 1) return;
    const toque = e.touches[0];
    touchStartRef.current = { x: toque.clientX, y: toque.clientY };
  };
  const onTouchEnd = (e) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const toque = e.changedTouches[0];
    const dx = toque.clientX - start.x;
    const dy = toque.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    go(dx < 0 ? 1 : -1);
  };

  return (
    <div
      className={`hero${fundoAmbiente ? " com-ambiente" : ""}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Camadas de fundo (crossfade): a ativa por cima, a anterior opaca por baixo.
          So as tres camadas mais proximas recebem `src`; as outras ficam sem
          pedido ate o slideshow chegar la. */}
      {list.map((it, i) => {
        const ativo = i === safe;
        const carregar = ativo || i === prevIdx || (list.length > 1 && i === (safe + 1) % list.length);
        return (
          <img
            key={it.id}
            className="hero-bg"
            alt=""
            aria-hidden="true"
            decoding="async"
            loading="eager"
            fetchpriority={ativo ? "high" : "low"}
            src={carregar ? heroBg(it) : undefined}
            srcSet={carregar ? heroSrcSet(it) : undefined}
            sizes={carregar ? "100vw" : undefined}
            style={{
              opacity: ativo || i === prevIdx ? 1 : 0,
              zIndex: ativo ? 2 : i === prevIdx ? 1 : 0,
            }}
          />
        );
      })}

      {/* Titulo, sinopse e botoes juntos, em baixo a esquerda. */}
      <div className="hero-content" key={current.id}>
        <h1 className={`hero-title ${logoAtual ? "com-logo" : titleSize(current.title)}`}>
          {logoAtual ? (
            <img
              className="hero-logo"
              src={imageUrl(logoAtual, "w500")}
              alt={current.title}
              decoding="async"
              onError={() => setLogo(null)}
            />
          ) : (
            current.title
          )}
        </h1>
        <div className="hero-bottom">
          <div className="meta">
            {current.year ? <span>{current.year}</span> : null}
            {current.type === "tv" ? <span>·</span> : null}
            {current.type === "tv" ? <span>{t("Série")}</span> : null}
            {current.rating ? <span>·</span> : null}
            {current.rating ? (
              <span className="hero-rating">
                <StarIcon />
                {current.rating}
              </span>
            ) : null}
          </div>
          {current.overview ? <p className="body-text">{current.overview}</p> : null}
          <div className="hero-actions">
            <Link className="btn-play" to={`${to}?play=1`}>
              <PlayIcon />
              {t("Reproduzir")}
            </Link>
            <Link className="btn-info" to={to}>
              <InfoIcon />
              {t("Mais info")}
            </Link>
          </div>
        </div>
      </div>

      {/* Pausa/retoma o avanço automático do slideshow. */}
      {list.length > 1 && (
        <button
          type="button"
          className="hero-pause"
          onClick={() => setPausado((p) => !p)}
          aria-label={pausado ? t("Retomar destaques") : t("Pausar destaques")}
        >
          {pausado ? <PlayIcon /> : <PauseIcon />}
        </button>
      )}

      {/* Setas esquerda/direita. */}
      {list.length > 1 && (
        <>
          <button
            type="button"
            className="hero-arrow hero-arrow-left"
            onClick={() => go(-1)}
            aria-label={t("Anterior")}
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            className="hero-arrow hero-arrow-right"
            onClick={() => go(1)}
            aria-label={t("Seguinte")}
          >
            <ChevronRightIcon />
          </button>
        </>
      )}

      {/* Bolinhas de navegação do slideshow. */}
      {list.length > 1 && (
        <div className="hero-dots">
          {list.map((it, i) => (
            <button
              key={it.id}
              type="button"
              className={`hero-dot ${i === safe ? "active" : ""}`}
              onClick={() => setIdx(i)}
              aria-label={t("Destaque {n}", { n: i + 1 })}
              aria-current={i === safe ? "true" : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
