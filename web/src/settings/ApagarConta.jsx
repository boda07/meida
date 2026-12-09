// Apagar a propria conta.
//
// Duas provas de intencao: a password atual e a palavra DELETE escrita. O
// servidor so' pode verificar a password; a palavra e' uma trava da interface
// para um clique enganado. A conta e' anonimizada (o texto dos comentarios sai,
// mas as respostas dos outros ficam); ver `server/src/store/account.js`.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";

const PALAVRA = "DELETE";

export default function ApagarConta() {
  const { user, logout } = useAuth();
  const t = useT();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState(null);

  if (!user) {
    return (
      <p className="muted">
        <Link to="/login">{t("Entra")}</Link> {t("para apagares a conta.")}
      </p>
    );
  }

  const podeApagar = confirmacao.trim() === PALAVRA && password.length > 0 && !busy;

  async function onSubmit(e) {
    e.preventDefault();
    if (!podeApagar) return;
    setErro(null);
    setBusy(true);
    try {
      await api.deleteAccount(password);
      logout();
      navigate("/", { replace: true });
    } catch (err) {
      setErro(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="muted">
        {t(
          "Apagar a conta é permanente. Perdes a biblioteca, as listas, o histórico, os comentários, os seguidores e as notificações."
        )}
      </p>
      <p className="muted">
        {t(
          "Os teus comentários ficam como apagados, para não quebrar as conversas dos outros. Não há email de recuperação; se esqueceres a password, só o administrador a pode repor."
        )}
      </p>
      <label className="set-field">
        <span>{t("Password atual")}</span>
        <input
          className="set-text"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <label className="set-field">
        <span>{t("Escreve DELETE para confirmar.")}</span>
        <input
          className="set-text"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          placeholder={PALAVRA}
        />
      </label>
      {erro && (
        <p className="auth-error" role="alert">
          {erro}
        </p>
      )}
      <button className="set-clear danger" type="submit" disabled={!podeApagar}>
        {busy ? t("A apagar...") : t("Apagar a minha conta")}
      </button>
    </form>
  );
}
