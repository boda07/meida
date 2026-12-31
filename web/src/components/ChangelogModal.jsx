import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CHANGELOG, cmpVersion } from "../changelog.js";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "./useFocoDialogo.js";

// Modal das novidades, com uma barra lateral para ver tambem as versoes antigas.
// `initialVersion` define a versao mostrada por defeito (a mais recente, ou a que
// acabou de ser instalada no aviso automatico). Renderizado num portal para o
// body: o botao vive no Header (que tem `transform`), e isso faria o overlay
// `position: fixed` colar-se a barra em vez de cobrir o ecra.
function initialChangelogVersion(initialVersion) {
  if (!initialVersion) return CHANGELOG[0]?.version;
  const exact = CHANGELOG.find((c) => c.version === initialVersion);
  if (exact) return exact.version;
  const closest = CHANGELOG.find((c) => cmpVersion(c.version, initialVersion) <= 0);
  return closest?.version || CHANGELOG[0]?.version;
}

export default function ChangelogModal({ initialVersion, subtitle, onClose }) {
  const t = useT();
  const caixaRef = useRef(null);
  useFocoDialogo(true, caixaRef, onClose);
  const [selected, setSelected] = useState(() => initialChangelogVersion(initialVersion));
  const entry = CHANGELOG.find((c) => c.version === selected) || CHANGELOG[0];
  // Os textos da versao na lingua da interface. Uma versao pode nao estar
  // traduzida (as antigas ainda nao estao) — nesse caso sai o portugues, que e'
  // a lingua original e nao fica um buraco noecra.
  const itens =
    (t.idioma === "pt" ? entry?.items : entry?.items_en) || entry?.items || [];

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div
        ref={caixaRef}
        className="modal whatsnew changelog-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="changelog-titulo"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3 id="changelog-titulo">✨ {t("Novidades")}{entry ? ` · v${entry.version}` : ""}</h3>
          <button className="modal-close" aria-label={t("Fechar")} onClick={onClose}>
            ✕
          </button>
        </div>
        {subtitle && (
          <p className="muted" style={{ padding: "0 20px" }}>
            {subtitle}
          </p>
        )}
        <div className="changelog-body">
          <nav className="changelog-versions">
            {CHANGELOG.map((c) => (
              <button
                key={c.version}
                type="button"
                className={`changelog-version ${
                  c.version === selected ? "active" : ""
                }`}
                aria-pressed={c.version === selected}
                onClick={() => setSelected(c.version)}
              >
                v{c.version}
              </button>
            ))}
          </nav>
          <ul className="whatsnew-list changelog-items">
            {itens.map((texto, i) => (
              <li key={i}>{texto}</li>
            ))}
          </ul>
        </div>
        <div className="modal-actions">
          <button className="modal-btn" onClick={onClose}>
            {t("Fixe!")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
