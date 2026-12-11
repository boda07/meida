// O calendario de estreias: os proximos episodios das series e animes que a
// pessoa ve ou tem na lista.
//
// A lista vem toda de uma vez; a semana e' escolhida no cliente. Assim mudar de
// semana nao faz um pedido novo, e a cache local pode mostrar o ecra antes de o
// servidor acordar.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { imageUrl } from "../api/client.js";
import { linkDaAtividade } from "../lib/atividade.js";
import { useCalendario } from "../calendar/useCalendario.js";
import {
  adicionarDias,
  chaveDia,
  diaDoEvento,
  diasAteData,
  horaDoEvento,
  inicioDaSemana,
  itensDaSemana,
} from "../calendar/semana.js";
import LoadingStatus from "../components/LoadingStatus.jsx";

const MAX_SEMANAS = 8;

function localeDe(idioma) {
  return idioma === "en" ? "en-GB" : "pt-PT";
}

function dataCurta(d, idioma) {
  return d.toLocaleDateString(localeDe(idioma), {
    day: "numeric",
    month: "short",
  });
}

function dataLonga(d, idioma) {
  return d.toLocaleDateString(localeDe(idioma), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function rotuloDoDia(dia, agora, t) {
  const n = diasAteData(dia, agora);
  if (n === 0) return t("Hoje");
  if (n === 1) return t("Amanhã");
  if (n > 1) return t("Em {n} dias", { n });
  return t("Já saiu");
}

function textoDoEpisodio(item, t) {
  const partes = [];
  if (item.episode != null) {
    partes.push(
      item.season != null
        ? t("T{s} · E{e}", { s: item.season, e: item.episode })
        : t("Episódio {n}", { n: item.episode })
    );
  }
  if (item.episodeTitle) partes.push(item.episodeTitle);
  return partes.join(" · ");
}

function LinhaDoCalendario({ item, t }) {
  const poster = imageUrl(item.poster, "w154");
  const hora = horaDoEvento(item);
  const href = linkDaAtividade({
    type: item.type,
    tmdbId: item.tmdbId,
    kind: "episode",
    season: item.season,
    episode: item.episode,
  });
  const chave = `${item.type}:${item.tmdbId}:${item.season ?? ""}:${item.episode ?? ""}`;

  return (
    <li key={chave}>
      <Link className="cal-item" to={href} title={item.title || undefined}>
        <span className={`cal-poster ${poster ? "" : "cal-poster-vazio"}`}>
          {poster ? (
            <img src={poster} alt="" loading="lazy" />
          ) : (
            <span>{(item.title || "?").slice(0, 1).toUpperCase()}</span>
          )}
        </span>
        <span className="cal-corpo">
          <span className="cal-titulo">{item.title || t("Sem título")}</span>
          <span className="cal-ep">{textoDoEpisodio(item, t)}</span>
        </span>
        {hora ? (
          <time className="cal-hora" dateTime={item.at || undefined}>
            {hora}
          </time>
        ) : null}
      </Link>
    </li>
  );
}

export default function Calendar() {
  const { user } = useAuth();
  const t = useT();
  const { settings } = useSettings();
  const [offset, setOffset] = useState(0);

  // A mesma chave do feed: a cache nao pode servir titulos do idioma anterior.
  const chaveIdioma = `${t.idioma}|${settings.titleLang}|${settings.animeTitleLang}|${settings.overviewLang}`;
  const { items, loading, error, recarregar } = useCalendario({
    userId: user?.id,
    langKey: chaveIdioma,
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="feed-page">
        <header className="feed-head">
          <div>
            <p className="feed-eyebrow">{t("A tua semana")}</p>
            <h1 className="feed-title">{t("Calendário")}</h1>
          </div>
        </header>
        <p className="muted">
          {t("Entra para ver o calendário das tuas séries e animes.")}
        </p>
        <Link className="modal-btn" to="/login">
          {t("Entrar")}
        </Link>
      </div>
    );
  }

  const agora = new Date();
  const inicio = adicionarDias(inicioDaSemana(agora), offset * 7);
  const dias = Array.from({ length: 7 }, (_, i) => adicionarDias(inicio, i));
  const daSemana = itensDaSemana(items || [], inicio);
  const porDia = new Map();
  for (const item of daSemana) {
    const dia = diaDoEvento(item);
    if (!dia) continue;
    if (!porDia.has(dia)) porDia.set(dia, []);
    porDia.get(dia).push(item);
  }
  const grupos = dias
    .map((dia) => ({ dia, itens: porDia.get(chaveDia(dia)) || [] }))
    .filter((g) => g.itens.length);

  const faixa = `${dataCurta(inicio, t.idioma)} – ${dataCurta(
    adicionarDias(inicio, 6),
    t.idioma
  )}`;
  const tituloSemana =
    offset === 0
      ? t("Esta semana")
      : t("Semana de {a} a {b}", {
          a: dataCurta(inicio, t.idioma),
          b: dataCurta(adicionarDias(inicio, 6), t.idioma),
        });

  return (
    <div className="feed-page">
      <header className="feed-head">
        <div>
          <p className="feed-eyebrow">{t("A tua semana")}</p>
          <h1 className="feed-title">{t("Calendário")}</h1>
          <p className="feed-sub">
            {t("As próximas estreias das séries e animes que vês ou tens na lista.")}
          </p>
        </div>
        <button
          type="button"
          className="feed-people-link cal-refresh"
          onClick={recarregar}
          disabled={loading}
        >
          {loading ? t("A atualizar...") : t("Atualizar")}
        </button>
      </header>

      <div className="cal-weekbar">
        <button
          type="button"
          className="cal-seta"
          onClick={() => setOffset((o) => Math.max(0, o - 1))}
          disabled={offset === 0}
          aria-label={t("Semana anterior")}
        >
          ‹
        </button>
        <div className="cal-week-nome">
          <strong>{tituloSemana}</strong>
          <span>{offset === 0 ? faixa : dataLonga(inicio, t.idioma)}</span>
        </div>
        <button
          type="button"
          className="cal-seta"
          onClick={() => setOffset((o) => Math.min(MAX_SEMANAS, o + 1))}
          disabled={offset >= MAX_SEMANAS}
          aria-label={t("Semana seguinte")}
        >
          ›
        </button>
      </div>

      {error && items ? (
        <p className="cal-aviso">
          {t("A mostrar dados guardados; não foi possível atualizar.")}
        </p>
      ) : null}

      {items === null && !error ? (
        <LoadingStatus>{t("A carregar o calendário")}</LoadingStatus>
      ) : error && !items ? (
        <div className="feed-empty">
          <p className="cal-erro">
            {t("Não foi possível carregar o calendário: {erro}", { erro: error })}
          </p>
          <button type="button" className="modal-btn" onClick={recarregar}>
            {t("Tentar outra vez")}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="feed-empty">
          <p>{t("Ainda não há estreias para as tuas séries e animes.")}</p>
          <p className="muted">
            {t("Junta séries ou animes à lista para os veres aqui.")}
          </p>
          <Link className="modal-btn" to="/library">
            {t("A minha lista")}
          </Link>
        </div>
      ) : grupos.length === 0 ? (
        <div className="feed-empty">
          <p>{t("Não há episódios nesta semana.")}</p>
          {offset < MAX_SEMANAS ? (
            <button
              type="button"
              className="modal-btn"
              onClick={() => setOffset((o) => o + 1)}
            >
              {t("Ver a próxima semana")}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="cal-semanas">
          {grupos.map((g) => (
            <section className="cal-dia" key={chaveDia(g.dia)}>
              <div className="cal-dia-cabeca">
                <h2 className="cal-dia-nome">{rotuloDoDia(g.dia, agora, t)}</h2>
                <span className="cal-dia-data">{dataLonga(g.dia, t.idioma)}</span>
              </div>
              <ul className="cal-lista">
                {g.itens.map((item) => (
                  <LinhaDoCalendario
                    key={`${item.type}:${item.tmdbId}:${item.season ?? ""}:${item.episode ?? ""}`}
                    item={item}
                    t={t}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
