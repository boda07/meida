// Botao do Watch Party no header. O painel (criar/entrar/membros) vive em
// `WatchPartyPainel.jsx` e so' e' descarregado quando o botao abre.
import { lazy, Suspense, useRef, useState } from "react";
import { useWatchParty } from "../watchparty/WatchPartyContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import LimiteAdiado from "./LimiteAdiado.jsx";
import { useClickOutside } from "./useClickOutside.js";

const WatchPartyPainel = lazy(() => import("./WatchPartyPainel.jsx"));

function PeopleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export default function WatchParty() {
  const t = useT();
  const party = useWatchParty();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Fecha ao clicar fora.
  useClickOutside(ref, () => setOpen(false), { active: open });

  if (!party?.enabled) return null; // Watch Party não configurado neste build
  const total = party.members.length;
  const nome = party.active
    ? t(total === 1 ? "Watch Party, 1 participante" : "Watch Party, {n} participantes", { n: total })
    : t("Watch Party");

  return (
    <div className="wp" ref={ref}>
      <button
        className={`icon-btn ${party.active ? "wp-on" : ""}`}
        title={t("Watch Party")}
        aria-label={nome}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <PeopleIcon />
        {party.active && <span className="wp-badge">{total}</span>}
      </button>

      {open && (
        <LimiteAdiado>
          <Suspense fallback={null}>
            <WatchPartyPainel />
          </Suspense>
        </LimiteAdiado>
      )}
    </div>
  );
}
