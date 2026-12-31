import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";
import { itensDoMais } from "./navBaixo.js";
import { useClickOutside } from "./useClickOutside.js";

export default function NavMais() {
  const t = useT();
  const location = useLocation();
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);
  const itens = itensDoMais({ compacto: false });

  // Os rotulos ficam aqui com t("...") literal para o auditor de traducao.
  const rotulo = {
    feed: t("Feed"),
    calendario: t("Calendário"),
    pick: t("Escolhe algo para mim"),
  };

  const aceso = itens.some((it) => it.para === location.pathname);

  useEffect(() => {
    setAberto(false);
  }, [location.pathname]);

  useClickOutside(ref, () => setAberto(false), { active: aberto, escape: true });

  return (
    <div className="nav-mais-wrap" ref={ref}>
      <button
        type="button"
        className={`nav-mais-btn${aceso ? " on" : ""}`}
        aria-expanded={aberto}
        aria-controls={aberto ? "nav-mais-menu" : undefined}
        onClick={() => setAberto((v) => !v)}
      >
        {t("Mais")}
      </button>
      {aberto && (
        <div id="nav-mais-menu" className="nav-mais-menu">
          {itens.map((it) => (
            <Link key={it.id} to={it.para} onClick={() => setAberto(false)}>
              {rotulo[it.id]}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
