// Descobrir pessoas: pesquisa por nome e lista os resultados com link para o
// perfil. O seguir acontece na página do perfil.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import Avatar from "../components/Avatar.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";

export default function Users() {
  const t = useT();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = q.trim();
    let alive = true;
    setResults(null);
    if (!term) {
      setLoading(false);
      if (user) api.userFollowing(user.username)
        .then((d) => alive && setResults(d.users || []))
        .catch(() => {});
      return () => { alive = false; };
    }
    setLoading(true);
    // Pequeno atraso para não disparar um pedido a cada tecla.
    const t = setTimeout(() => {
      api
        .searchUsers(term)
        .then((d) => alive && setResults(d.users || []))
        .catch(() => alive && setResults([]))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, user]);

  return (
    <div className="sub-page users-page">
      <h2 className="row-title">{t("Encontrar pessoas")}</h2>
      <input
        className="users-search"
        type="search"
        placeholder={t("Escreve um nome de utilizador...")}
        aria-label={t("Encontrar pessoas")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus
      />

      {loading && <p className="muted">{t("A procurar...")}</p>}

      {!q.trim() && <p className="muted">{results?.length ? t("A seguir") : t("Pesquisa pelo nome de utilizador para encontrares amigos.")}</p>}
      {!loading && q.trim() && results !== null && results.length === 0 && (
        <p className="muted">{t("Nenhum utilizador encontrado.")}</p>
      )}

      {results !== null && results.length > 0 && (
        <ul className="people-list">
          {results.map((u) => (
            <li key={u.id} className="people-row">
              <Link to={`/u/${encodeURIComponent(u.username)}`} className="people-link">
                <Avatar avatar={u.avatar} name={u.username} size={40} userId={u.id} />
                <span>{u.username}</span>
                {u.compatibility?.percent != null && (
                  <span
                    className="people-compat"
                    title={t("Compatibilidade de gosto")}
                  >
                    {t("{n}% em comum", { n: u.compatibility.percent })}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
