import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import Field from "../components/Field.jsx";
import { useT } from "../i18n/I18nContext.jsx";

export default function Login({ mode = "login" }) {
  const t = useT();
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isRegister) await register(username, password);
      else await login(username, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <Link className="auth-voltar" to="/">
          <span aria-hidden="true">←</span> {t("Voltar ao catálogo")}
        </Link>
        <strong className="auth-marca">MEIDA</strong>
        <h1>{isRegister ? t("Criar conta") : t("Entrar")}</h1>
        {error && <p className="auth-error">{error}</p>}
        <Field label={t("Utilizador")}>
          <input
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
          />
        </Field>
        <Field label={t("Palavra-passe")}>
          <input
            name="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? (
            <LoadingStatus compact muted>
              {t("A entrar")}
            </LoadingStatus>
          ) : isRegister ? (
            t("Criar conta")
          ) : (
            t("Entrar")
          )}
        </button>
        <p className="auth-switch">
          {isRegister ? (
            <>
              {t("Já tens conta?")} <Link to="/login">{t("Entrar")}</Link>
            </>
          ) : (
            <>
              {t("Não tens conta?")} <Link to="/register">{t("Criar conta")}</Link>
            </>
          )}
        </p>
        {isRegister ? (
          <p className="auth-switch">{t("Guarda a palavra-passe. Se a perderes, só o administrador do servidor a pode repor.")}</p>
        ) : (
          <p className="auth-switch">
            {t(
              "Esqueceste-te da palavra-passe? Sem email, pede ao administrador do servidor para a repor."
            )}
          </p>
        )}
      </form>
    </div>
  );
}
