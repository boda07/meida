import { useRef, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "./useFocoDialogo.js";

// Botao "Trailer" nos detalhes: abre um modal com o trailer (YouTube) embutido.
export default function Trailer({ src }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const caixaRef = useRef(null);

  // Fecha com Escape, prende o foco e devolve-o ao botao "Trailer".
  useFocoDialogo(open, caixaRef, () => setOpen(false));

  if (!src) return null;

  return (
    <>
      <button type="button" className="lib-trailer" onClick={() => setOpen(true)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
        {t("Trailer")}
      </button>
      {open && (
        <div className="modal-overlay" onClick={() => setOpen(false)}>
          <div
            ref={caixaRef}
            className="modal trailer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="trailer-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="trailer-titulo">{t("Trailer")}</h3>
              <button
                type="button"
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="trailer-frame">
              <iframe
                src={src}
                title={t("Trailer")}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
