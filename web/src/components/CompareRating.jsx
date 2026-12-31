import { useEffect, useRef, useState } from "react";
import { imageUrl } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useCompareRating } from "./useCompareRating.js";
import Field from "./Field.jsx";
import { useFocoDialogo } from "./useFocoDialogo.js";

// Título a mostrar: para anime respeita a opção ingles/romaji.
function displayTitle(it, romaji) {
  if (it.type === "anime") {
    return romaji ? it.titleRomaji || it.title : it.titleEn || it.title;
  }
  return it.title;
}

// Nota da comunidade arredondada para 1 casa (ou "—" se não houver).
function fmtRating(r) {
  return r != null ? (Math.round(r * 10) / 10).toLocaleString("pt-PT") : "—";
}

// Cartão lateral: capa, título e notas de um item.
function CompareCard({ it, settings, tag }) {
  const titulo = displayTitle(it, settings.animeTitleLang === "romaji");
  return (
    <div className="compare-side">
      <div className="compare-poster-link">
        <div className="compare-poster">
          {imageUrl(it.poster, "w342") ? (
            <img src={imageUrl(it.poster, "w342")} alt={titulo} loading="lazy" />
          ) : (
            <div className="card-noposter">{titulo}</div>
          )}
        </div>
      </div>
      <div className="compare-title">{titulo}</div>
      <div className="compare-ratings">
        <span className="compare-comm">⭐ {fmtRating(it.rating)}</span>
        <span className="compare-mine">
          {tag ? `${tag}: ` : ""}
          {it.score != null ? `${it.score}/100` : "—"}
        </span>
      </div>
    </div>
  );
}

// Controlos no meio: nota exata + botões ↑/↓ para ajustar o título atual.
function CenterControls({ it, busy, onScore, onAdjust }) {
  const t = useT();
  const [draft, setDraft] = useState(it.score ?? "");
  useEffect(() => {
    setDraft(it.score ?? "");
  }, [it.tmdbId, it.type, it.score]);

  function commit(v) {
    if (v === "") return;
    const n = Number(v);
    if (Number.isNaN(n)) return;
    onScore(Math.max(1, Math.min(100, Math.round(n))));
  }

  return (
    <div className="compare-center">
      <span className="cmp-label">{t("A tua nota")}</span>
      <Field label={t("Nota:")} className="field-inline compare-score">
        <input
          type="number"
          min={1}
          max={100}
          value={draft}
          disabled={busy}
          placeholder="1–100"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </Field>
      <div className="compare-btns">
        <button className="cmp-btn cmp-down" disabled={busy} onClick={() => onAdjust(-1)} title={t("Baixar 1")}>
          <span className="cmp-ico" aria-hidden="true">↓</span>
          <span>{t("Baixar")}</span>
        </button>
        <button className="cmp-btn cmp-up" disabled={busy} onClick={() => onAdjust(1)} title={t("Subir 1")}>
          <span className="cmp-ico" aria-hidden="true">↑</span>
          <span>{t("Aumentar")}</span>
        </button>
      </div>
    </div>
  );
}

// Modal "Comparar avaliação": o título atual fica de um lado (a nota é ajustada
// aqui) e um título que já viste do outro, como referência. Podes trocar a
// referência para continuares a comparar.
export default function CompareRating({ details, onClose }) {
  const t = useT();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [other, setOther] = useState(null);
  const caixaRef = useRef(null);
  useFocoDialogo(Boolean(user), caixaRef, onClose);

  const {
    current,
    refs,
    busy,
    msg,
    saveScore,
    adjust,
  } = useCompareRating({ details });

  const curItem = {
    tmdbId: details.id,
    type: details.type,
    title: details.title,
    poster: details.poster,
    rating: details.rating ?? null,
    genres: details.genres || [],
    score: current?.score ?? null,
  };

  // Sobe uma referência aleatória quando a lista carrega.
  useEffect(() => {
    if (!other && refs.length) {
      setOther(refs[Math.floor(Math.random() * refs.length)]);
    }
  }, [refs, other]);

  function swapRef() {
    const rest = refs.filter(
      (i) => !(i.type === other?.type && String(i.tmdbId) === String(other?.tmdbId))
    );
    if (!rest.length) return;
    setOther(rest[Math.floor(Math.random() * rest.length)]);
  }

  if (!user) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        ref={caixaRef}
        className="modal compare-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-titulo"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3 id="compare-modal-titulo">{t("Comparar avaliação")}</h3>
          <button
            type="button"
            className="modal-close"
            aria-label={t("Fechar")}
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="modal-body compare-modal-body">
          {refs.length === 0 ? (
            <p className="muted">
              {t("Ainda não tens outros títulos marcados como vistos para comparar. Marca algo como visto e volta aqui.")}
            </p>
          ) : other ? (
            <>
              <div className="compare-row">
                <CompareCard it={curItem} settings={settings} tag={t("Este título")} />
                <div className="compare-center-col">
                  <CenterControls
                    it={curItem}
                    busy={busy}
                    onScore={saveScore}
                    onAdjust={adjust}
                  />
                  <div className="cmp-divider">VS</div>
                  <span className="cmp-label cmp-ref-label">{t("Já viste")}</span>
                  <button
                    className="pick-btn"
                    onClick={swapRef}
                    disabled={busy || refs.length < 2}
                  >
                    {t("Trocar referência ↻")}
                  </button>
                </div>
                <CompareCard it={other} settings={settings} tag={t("A tua nota")} />
              </div>
              {msg && <p className="auth-error" style={{ marginTop: 12 }}>{msg}</p>}
              <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>
                {t("Compara com o que já viste e ajusta a tua nota com ↑/↓ (ou escreve-a na caixa). A nota deste título é guardada de imediato.")}
              </p>
            </>
          ) : (
            <p className="muted">{t("A carregar a tua lista...")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
