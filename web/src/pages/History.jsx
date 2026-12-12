// Historico por episodio: o que acabou, quando, e quanto tempo durou.
//
// A tabela `episode_history` existe desde a migracao 14; esta pagina e' a
// primeira coisa que a mostra. Sem ela, o trabalho de guardar uma linha por
// episodio nao tinha consumidor nenhum.
//
// O mes dos grupos e' o mes LOCAL (o servidor manda o resumo com o `tz` do
// cliente), e nao o de UTC: um episodio visto as 23:30 do dia 31 tem de ficar
// no mes em que foi visto.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, imageUrl } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { idiomaAtual } from "../i18n/traduzir.js";

function duracao(segundos) {
  const s = Math.max(0, Math.floor(segundos || 0));
  if (!s) return null;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return m ? `${h} h ${m} min` : `${h} h`; // i18n: "h", "min" e "s" sao iguais
  if (s < 60) return `${s} s`;
  return `${m} min`;
}

// Versao curta para cima da barra: 10350 s -> "2h52". O numero tem de caber
// nos 34 px do mes; o valor completo fica no `title`.
function duracaoCurta(segundos) {
  const s = Math.max(0, Math.floor(segundos || 0));
  if (!s) return null;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return m ? `${h}h${m}` : `${h}h`; // i18n: "h" e "min" sao iguais
  if (s < 60) return `${s}s`;
  return `${m}min`;
}

function locale() {
  return idiomaAtual() === "en" ? "en-GB" : "pt-PT";
}

function nomeMes(chave) {
  const d = new Date(`${chave}-01T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return chave;
  const texto = d.toLocaleDateString(locale(), { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function diaCurto(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale(), { day: "2-digit", month: "short" });
}

export default function History() {
  const t = useT();
  const { user, ready } = useAuth();
  const [data, setData] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    let vivo = true;
    api
      .history()
      .then((d) => vivo && setData(d))
      .catch((e) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [user]);

  // Agrupa as linhas pelo mes LOCAL. O `slice(0,7)` da data ISO daria o mes de
  // UTC e punha o episodio das 23:30 no mes seguinte.
  const grupos = useMemo(() => {
    const mapa = new Map();
    for (const it of data?.items || []) {
      const d = new Date(it.watchedAt);
      if (Number.isNaN(d.getTime())) continue;
      const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const lista = mapa.get(chave) || [];
      lista.push(it);
      mapa.set(chave, lista);
    }
    return [...mapa.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [data]);

  if (ready && !user) {
    return (
      <p className="status muted">
        <Link to="/login">{t("Entra")}</Link> {t("para veres o teu histórico. Só tu o vês.")}
      </p>
    );
  }
  if (erro) return <p className="auth-error">{erro}</p>;
  if (!data) return <LoadingStatus />;

  const tempo = duracao(data.totalSegundos);
  // A barra e' TEMPO, nao numero de episodios. Um mes com episodios mas sem
  // duracao medida fica com a barra minima e "—" por cima; nao se inventa.
  const maximo = Math.max(1, ...(data.meses || []).map((m) => m.segundos));
  const maxTitulo = Math.max(1, ...(data.titulos || []).map((s) => s.segundos));
  const meses = [...(data.meses || [])].reverse();

  return (
    <div className="sub-page hist-page">
      <nav className="lib-abas">
        <Link className="lib-aba" to="/library">
          {t("A minha lista")}
        </Link>
        <span className="lib-aba on" aria-current="page">
          {t("Histórico")}
        </span>
      </nav>
      <h1 className="page-title">{t("Histórico")}</h1>
      <p className="stats-sub">
        {t("Cada episódio que acabas fica aqui, com a data e a duração. Só tu vês isto.")}
      </p>

      <dl className="st-cabecalho hist-cabecalho">
        <div className="st-cifra">
          <dt>{data.totalEpisodios === 1 ? t("episódio") : t("episódios")}</dt>
          <dd>{data.totalEpisodios}</dd>
        </div>
        <div className="st-cifra">
          <dt>{t("tempo")}</dt>
          <dd>{tempo ?? "—"}</dd>
        </div>
      </dl>

      {meses.length > 0 && (
        <section className="hist-grupo">
          <h2 className="hist-grupo-titulo">{t("Tempo por mês")}</h2>
          <div className="hist-meses">
            {meses.map((m) => (
              <div
                className="hist-mes"
                key={m.mes}
                title={`${nomeMes(m.mes)}: ${duracao(m.segundos) ?? "—"} · ${m.episodios} ${m.episodios === 1 ? t("episódio") : t("episódios")}`}
              >
                <span className="hist-mes-n">{duracaoCurta(m.segundos) ?? "—"}</span>
                <div
                  className="hist-mes-barra"
                  style={{ height: `${Math.max(4, (m.segundos / maximo) * 100)}%` }}
                />
                <span className="hist-mes-rot">{nomeMes(m.mes).split(" ")[0].slice(0, 3)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.comDuracao < data.totalEpisodios && data.totalEpisodios > 0 && (
        <p className="stats-nota">
          {t(
            data.totalEpisodios === 1
              ? "A duração só está medida em {n} de {total} episódio."
              : "A duração só está medida em {n} de {total} episódios. Os mais antigos não têm esse dado.",
            {
              n: data.comDuracao,
              total: data.totalEpisodios,
            }
          )}
        </p>
      )}

      {(data.titulos || []).length > 0 && (
        <section className="hist-por-titulo">
          <h2 className="hist-grupo-titulo">{t("Tempo por título")}</h2>
          <ul className="hist-por-titulo-lista">
            {data.titulos.map((s) => {
              const cartaz = imageUrl(s.poster, "w92");
              const total = duracao(s.segundos);
              const eps = s.episodios === 1 ? "1 ep" : `${s.episodios} eps`;
              return (
                <li key={`${s.type}-${s.tmdbId}`} className="hist-por-titulo-item">
                  <Link
                    to={`/details/${s.type}/${s.tmdbId}`}
                    className="hist-por-titulo-cab"
                  >
                    {cartaz ? (
                      <img
                        className="hist-por-titulo-poster"
                        src={cartaz}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <span className="hist-por-titulo-poster" aria-hidden="true" />
                    )}
                    <span className="hist-por-titulo-nome">{s.title || t("Sem título")}</span>
                    <span className="hist-por-titulo-eps">{eps}</span>
                    <span className="hist-por-titulo-tempo">{total ?? "—"}</span>
                  </Link>
                  <div className="hist-por-titulo-trilho" aria-hidden="true">
                    <span
                      style={{
                        width: s.segundos > 0 ? `${Math.max(2, (s.segundos / maxTitulo) * 100)}%` : "0%",
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!grupos.length ? (
        <p className="muted hist-vazio">
          {t("Ainda não há episódios no histórico. Acaba um episódio e ele aparece aqui.")}
        </p>
      ) : (
        grupos.map(([mes, itens]) => (
          <section className="hist-grupo" key={mes}>
            <h2 className="hist-grupo-titulo">{nomeMes(mes)}</h2>
            <ul className="hist-lista">
              {itens.map((it) => {
                const cartaz = imageUrl(it.poster, "w92");
                const episodio =
                  it.season != null
                    ? `T${it.season}E${it.episode}`
                    : t("Episódio {n}", { n: it.episode });
                const dur = duracao(it.duration);
                const para = `/details/${it.type}/${it.tmdbId}?s=${it.season ?? 1}&e=${it.episode}`;
                return (
                  <li key={it.id} className="hist-item">
                    <Link to={para} className="hist-link">
                      {cartaz ? (
                        <img className="hist-poster" src={cartaz} alt="" loading="lazy" />
                      ) : (
                        <span className="hist-poster hist-sem-cartaz" aria-hidden="true" />
                      )}
                      <span className="hist-info">
                        <span className="hist-titulo">{it.title || t("Sem título")}</span>
                        <span className="hist-meta">
                          {episodio}
                          {" · "}
                          {diaCurto(it.watchedAt)}
                          {dur ? ` · ${dur}` : ""}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
