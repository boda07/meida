import { useRef, useState } from "react";
import { useT } from "../i18n/I18nContext.jsx";
import { useClickOutside } from "./useClickOutside.js";

export default function MenuReproducao({ mode, onModo, manual, extrator, torrents, children }) {
  const t = useT();
  const menu = useRef(null);
  const botao = useRef(null);
  const [aberto, setAberto] = useState(false);
  useClickOutside(menu, () => {
    if (menu.current) menu.current.open = false;
  }, { active: aberto, escape: false });

  function fechar() {
    if (!menu.current?.open) return;
    menu.current.open = false;
    botao.current?.focus();
  }

  return (
    <details
      className="menu-reproducao"
      ref={menu}
      onToggle={(e) => setAberto(e.currentTarget.open)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu.current?.open) {
          e.stopPropagation();
          fechar();
        }
      }}
    >
      <summary ref={botao}>{t("Opções de reprodução")}</summary>
      <div className="menu-reproducao-painel">
        <div className="mode-tabs" role="group" aria-label={t("Modo de reprodução")}>
          <button type="button" aria-pressed={mode === "providers" && !manual} onClick={() => { onModo("providers"); fechar(); }}>
            {t("Automático")}
          </button>
          {extrator && (
            <button type="button" aria-pressed={mode === "extract"} onClick={() => { onModo("extract"); fechar(); }}>
              {t("Sem anúncios")}
            </button>
          )}
          {torrents && (
            <button type="button" aria-pressed={mode === "torrents"} onClick={() => { onModo("torrents"); fechar(); }}>
              {t("Torrents")}
            </button>
          )}
        </div>
        {children(fechar)}
      </div>
    </details>
  );
}
