// Painel do menu de conta (links e acoes). Carregado em chunk proprio quando o
// icone de conta abre; o botao com avatar fica no ProfileMenu.jsx.
import { Link } from "react-router-dom";
import AppFullscreen from "./AppFullscreen.jsx";
import { useT } from "../i18n/I18nContext.jsx";

export default function ProfileMenuPainel({ user, updMsg, onProcurar, onFechar, onSair }) {
  const t = useT();
  return (
    <div className="profile-menu">
      {user ? (
        <>
          <span className="profile-name">{user.username}</span>
          <Link to="/feed" onClick={onFechar}>
            {t("Feed")}
          </Link>
          <Link to="/calendar" onClick={onFechar}>
            {t("Calendário")}
          </Link>
          <Link to="/library" onClick={onFechar}>
            {t("A minha lista")}
          </Link>
          <Link to="/diary" onClick={onFechar}>
            {t("Diário")}
          </Link>
          <Link to="/history" onClick={onFechar}>
            {t("Histórico")}
          </Link>
          <Link to="/achievements" onClick={onFechar}>
            {t("Conquistas")}
          </Link>
          <Link to="/stats" onClick={onFechar}>
            {t("Estatísticas")}
          </Link>
          <Link to="/compare" onClick={onFechar}>
            {t("Compara as tuas notas")}
          </Link>
          <Link to={`/u/${encodeURIComponent(user.username)}`} onClick={onFechar}>
            {t("O meu perfil")}
          </Link>
          <Link to="/users" onClick={onFechar}>
            {t("Encontrar pessoas")}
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
          <button onClick={onProcurar}>{t("Procurar atualização")}</button>
          {updMsg && <span className="profile-upd-msg">{updMsg}</span>}
          <button onClick={onSair}>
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
      <AppFullscreen menu />
    </div>
  );
}
