// Botao do menu de conta. O painel com os links vive em
// `ProfileMenuPainel.jsx` e so' e' descarregado quando o menu abre.
import { lazy, Suspense, useState, useRef } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { UserIcon } from "./icons.jsx";
import Avatar from "./Avatar.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import LimiteAdiado from "./LimiteAdiado.jsx";
import { useClickOutside } from "./useClickOutside.js";

const ProfileMenuPainel = lazy(() => import("./ProfileMenuPainel.jsx"));

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [updMsg, setUpdMsg] = useState(null);
  const ref = useRef(null);

  async function checkUpdate() {
    // Fora da app instalada (browser) nao ha atualizacao automatica.
    if (!window.electronAPI?.checkForUpdates) {
      setUpdMsg(t("Atualizações automáticas só na app instalada."));
      return;
    }
    setUpdMsg(t("A procurar..."));
    try {
      const r = await window.electronAPI.checkForUpdates();
      if (r?.status === "available")
        setUpdMsg(t("Nova versão {v} — a descarregar...", { v: r.version }));
      else if (r?.status === "latest") setUpdMsg(t("Já tens a versão mais recente. ✓"));
      else if (r?.status === "dev") setUpdMsg(t("Indisponível em desenvolvimento."));
      else setUpdMsg(t("Não foi possível verificar agora."));
    } catch {
      setUpdMsg(t("Não foi possível verificar agora."));
    }
  }

  // Fecha ao clicar fora. Fica sempre ligado (o menu não tem estado "aberto"
  // aqui — o `open` decide só o que se desenha).
  useClickOutside(ref, () => setOpen(false), { escape: false });

  // Sem sessao: o MESMO icone abre um menu com as portas de entrada. Antes era
  // um link directo para /login, e as Definicoes (que nao precisam de conta)
  // ficavam inacessiveis a quem ainda nao tinha sessao — nao havia caminho
  // nenhum para /settings sem entrar.
  return (
    <div className="profile" ref={ref}>
      <button
        className={user ? "avatar" : "icon-btn"}
        onClick={() => setOpen((o) => !o)}
        aria-label={t("Conta")}
        aria-expanded={open}
      >
        {user ? (
          <Avatar avatar={user.avatar} name={user.username} size={38} userId={user.id} />
        ) : (
          <UserIcon />
        )}
      </button>
      {open && (
        <LimiteAdiado>
          <Suspense fallback={null}>
            <ProfileMenuPainel
              user={user}
              updMsg={updMsg}
              onProcurar={checkUpdate}
              onFechar={() => setOpen(false)}
              onSair={() => {
                setOpen(false);
                logout();
              }}
            />
          </Suspense>
        </LimiteAdiado>
      )}
    </div>
  );
}
