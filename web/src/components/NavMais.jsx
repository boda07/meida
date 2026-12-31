// Menu "Mais" do cabecalho no computador: junta os atalhos que antes eram so'
// icones (Feed, Calendario, Escolhe algo para mim) e os restantes destinos que
// no telefone vivem na folha do "Mais".
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";
import { noBrowser, URL_RELEASE } from "../lib/web.js";
import { itensDoMais } from "./navBaixo.js";
import { useClickOutside } from "./useClickOutside.js";

const IDS = [
  "feed",
  "calendario",
  "pick",
  "diario",
  "conquistas",
  "estatisticas",
  "comparar",
  "pessoas",
  "descarregar",
];

export default function NavMais() {
  const t = useT();
  const location = useLocation();
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);
  const itens = itensDoMais({ ehSite: noBrowser() }).filter((it) => IDS.includes(it.id));

  // Os rotulos ficam aqui com t("...") literal para o auditor de traducao.
  const rotulo = {
    feed: t("Feed"),
    calendario: t("Calendário"),
    pick: t("Escolhe algo para mim"),
    diario: t("Diário"),
    conquistas: t("Conquistas"),
    estatisticas: t("Estatísticas"),
    comparar: t("Comparar notas"),
    pessoas: t("Pessoas"),
    descarregar: t("Descarregar a app"),
  };

  const aceso = itens.some((it) => !it.externo && it.para === location.pathname);

  useEffect(() => {
    setAberto(false);
  }, [location.pathname]);

  useClickOutside(ref, () => setAberto(false), { escape: true });

  return (
    <div className="nav-mais-wrap" ref={ref}>
      <button
        type="button"
        className={`nav-mais-btn${aceso ? " on" : ""}`}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
      >
        {t("Mais")}
      </button>
      {aberto && (
        <div className="nav-mais-menu" role="menu">
          {itens.map((it) =>
            it.externo ? (
              <a key={it.id} role="menuitem" href={URL_RELEASE} target="_blank" rel="noopener noreferrer" onClick={() => setAberto(false)}>
                {rotulo[it.id]}
              </a>
            ) : (
              <Link key={it.id} role="menuitem" to={it.para} onClick={() => setAberto(false)}>
                {rotulo[it.id]}
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );
}
