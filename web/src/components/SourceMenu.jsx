import { useRef, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { useClickOutside } from "./useClickOutside.js";

// Botao de FONTES dentro da barra do player nativo (o equivalente ao
// "Servers" do cinejoy): abre a lista dos providers/servidores disponiveis e
// troca de fonte sem sair do video. Reaproveita o `.pc-pop` dos outros menus
// (legendas, qualidade) para nao haver um terceiro aspeto de popup.
//
// A lista so' aparece quando ha mais de uma fonte: com uma so' nao havia nada
// para escolher (e o seletor de fora do player ja' mostra essa).
export default function SourceMenu({ fontes = [], fonteIndice = -1, onEscolher }) {
  const t = useT();
  const [aberto, setAberto] = useState(false);
  const caixaRef = useRef(null);
  useClickOutside(caixaRef, () => setAberto(false), { active: aberto });

  if (fontes.length < 2) return null;

  const escolher = (i) => {
    onEscolher?.(i);
    setAberto(false);
  };

  return (
    <div className="pc-fonte" ref={caixaRef}>
      <button
        type="button"
        className="pc-btn pc-btn-fonte"
        onClick={() => setAberto((a) => !a)}
        title={t("Fontes")}
        aria-label={t("Fontes")}
        aria-expanded={aberto}
      >
        <IconFontes /> {t("Fontes")}
        <span className="pc-fonte-nome">{fontes[fonteIndice]}</span>
      </button>

      {aberto && (
        <div className="pc-pop pc-fonte-pop" role="menu" aria-label={t("Fontes")}>
          <p className="pc-pop-titulo">{t("Fontes")}</p>
          {fontes.map((nome, i) => (
            <button
              key={`${nome}-${i}`}
              type="button"
              role="menuitemradio"
              aria-checked={i === fonteIndice}
              className={i === fonteIndice ? "on" : ""}
              onClick={() => escolher(i)}
            >
              {/* O nome pode ser longo ("Nativo (filmes/series, legendas)") e o
                  botao do `.pc-pop` nao quebra linha: o span corta com "...". */}
              <span className="pc-fonte-nome">{nome || `#${i + 1}`}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function IconFontes() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="6" rx="1.5" />
      <rect x="3" y="14" width="18" height="6" rx="1.5" />
      <path d="M7 7h.01M7 17h.01" />
    </svg>
  );
}
