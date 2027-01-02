import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import NavBiblioteca from "../components/NavBiblioteca.jsx";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { BadgeIcon } from "../components/icons.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import MetasDesafios from "../components/MetasDesafios.jsx";
import { useT } from "../i18n/I18nContext.jsx";

export default function Achievements() {
  const t = useT();
  const { user, ready } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    api
      .achievements()
      .then((d) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (ready && !user) {
    return (
      <p className="status muted">
        <Link to="/login">{t("Entra")}</Link> {t("para veres as tuas conquistas.")}
      </p>
    );
  }
  if (loading) return <LoadingStatus>{t("A carregar conquistas")}</LoadingStatus>;

  const badges = data?.badges || [];
  const unlocked = badges.filter((b) => b.unlocked);
  const streak = data?.streak ?? 0;
  const bestStreak = data?.bestStreak ?? 0;

  return (
    <div className="sub-page achievements-page">
      <NavBiblioteca />
      <div className="ach-header">
        <h2 className="row-title">{t("Conquistas")}</h2>
        <div className="ach-streak">
          <span className="ach-streak-num">{streak}</span>
          <span className="ach-streak-label">{streak === 1 ? t("dia seguido") : t("dias seguidos")}</span>
          <span className="ach-streak-best">{t("melhor: {n}", { n: bestStreak })}</span>
        </div>
      </div>

      <p className="muted" style={{ marginTop: 4 }}>
        {t("{a} de {b} conquistadas", { a: unlocked.length, b: badges.length })}
      </p>

      <div className="ach-grid">
        {badges.map((b) => (
          <div
            key={b.id}
            className={`ach-card ${b.unlocked ? "unlocked" : "locked"}`}
            title={b.unlocked ? undefined : t(b.desc)}
          >
            <div className="ach-icon">
              <BadgeIcon id={b.icon} />
            </div>
            <div className="ach-body">
              <h3 className="ach-name">
                {/* i18n: `label` e `desc` vem do servidor (em PT) e passam pelo
                    tradutor, tal como o `title` do cartao bloqueado. */}
                {t(b.label)}
              </h3>
              <p className="ach-desc muted">{t(b.desc)}</p>
            </div>
          </div>
        ))}
      </div>

      {/* As metas vao DEPOIS das conquistas, e nao antes: a pagina ja abre com o
          que a pessoa ja conseguiu, e e' la que vai procurar. */}
      <MetasDesafios />
    </div>
  );
}
