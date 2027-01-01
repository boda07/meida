// Painel do menu de conta (links e acoes). Carregado em chunk proprio quando o
// icone de conta abre; o botao com avatar fica no ProfileMenu.jsx.
import { Link } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";

export default function ProfileMenuPainel({ user, updMsg, updBusy, onProcurar, onFechar, onSair }) {
  const t = useT();
  return (
    <div className="profile-menu">
      {user ? (
        <>
          <span className="profile-name">{user.username}</span>
          <Link className="profile-menu-atalho" to={`/u/${encodeURIComponent(user.username)}`} onClick={onFechar}>
            {t("O meu perfil")}
          </Link>
          <Link className="profile-menu-atalho" to="/library" onClick={onFechar}>
            {t("A minha lista")}
          </Link>
          <Link to="/settings" onClick={onFechar}>
            {t("Definições")}
          </Link>
          <button
            type="button"
            onClick={() => {
              onFechar();
              window.dispatchEvent(new Event("meida:abrir-changelog"));
            }}
          >
            {t("Novidades")}
          </button>
          <button type="button" onClick={onProcurar} disabled={updBusy}>{t("Procurar atualização")}</button>
          {updMsg && <span className="profile-upd-msg">{updMsg}</span>}
          <button type="button" className="profile-sair" onClick={onSair}>
            {t("Sair")}
          </button>
        </>
      ) : (
        <>
          <Link to="/login" onClick={onFechar}>
            {t("Entrar")}
          </Link>
          <Link to="/register" onClick={onFechar}>
            {t("Criar conta")}
          </Link>
          <Link to="/settings" onClick={onFechar}>
            {t("Definições")}
          </Link>
          <button
            type="button"
            onClick={() => {
              onFechar();
              window.dispatchEvent(new Event("meida:abrir-changelog"));
            }}
          >
            {t("Novidades")}
          </button>
        </>
      )}
    </div>
  );
}
