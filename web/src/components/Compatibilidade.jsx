// Bloco de compatibilidade de gosto entre duas pessoas.
//
// Mostra a percentagem (so' com titulos que os dois viram e avaliaram) e as
// maiores divergencias de nota. Usado no perfil publico e na pagina dos dois;
// se `compatibilidade` for null (proprio perfil, perfil privado ou bloqueado)
// nao desenha nada — quem decide a privacidade e' o servidor.
import { Link } from "react-router-dom";
import { useT } from "../i18n/I18nContext.jsx";

function displayTitle(it, romaji) {
  if (it.type === "anime") {
    return romaji ? it.titleRomaji || it.title : it.titleEn || it.title;
  }
  return it.title || it.titleEn || it.titleRomaji;
}

export default function Compatibilidade({ compatibilidade, username, romaji = false }) {
  const t = useT();
  const c = compatibilidade;
  if (!c) return null;

  const percent = c.percent;
  const divs = c.divergences || [];
  const semNotas = percent == null;

  return (
    <section className="profile-compat" aria-label={t("Compatibilidade de gosto")}>
      <div className="profile-compat-top">
        {percent != null && (
          <strong className="profile-compat-num">{percent}%</strong>
        )}
        <div className="profile-compat-text">
          <h3 className="profile-compat-title">{t("Compatibilidade de gosto")}</h3>
          {semNotas ? (
            <p className="muted profile-compat-sub">
              {c.common > 0
                ? t("Ainda não há títulos com nota dos dois lados.")
                : t("Ainda não têm títulos vistos em comum.")}
            </p>
          ) : (
            <>
              {c.compared === 1 ? (
                <p className="muted profile-compat-sub">
                  {t("Com base em 1 título que os dois viram e avaliaram.")}
                </p>
              ) : (
                <p className="muted profile-compat-sub">
                  {t("Com base em {n} títulos que os dois viram e avaliaram.", {
                    n: c.compared,
                  })}
                </p>
              )}
              {c.common > c.compared && (
                <p className="muted profile-compat-sub">
                  {t("{n} títulos vistos pelos dois, sem nota dos dois lados.", {
                    n: c.common,
                  })}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {divs.length > 0 && (
        <div className="profile-compat-div">
          <h4>{t("Maiores divergências")}</h4>
          <ul>
            {divs.map((d) => (
              <li key={`${d.type}-${d.tmdbId}`}>
                <Link
                  to={`/details/${d.type}/${d.tmdbId}`}
                  className="profile-compat-item"
                >
                  {displayTitle(d, romaji)}
                </Link>
                <span className="muted profile-compat-scores">
                  {t("Tu: {a} · {nome}: {b}", {
                    a: d.myScore,
                    nome: username,
                    b: d.theirScore,
                  })}
                </span>
                <strong className="profile-compat-diff">Δ {d.diff}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
