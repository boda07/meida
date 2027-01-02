// A pagina /stats: as seis figuras da biblioteca.
//
// O que vem de `/api/stats` ja vem contado no servidor (ver server/src/stats.js).
// Aqui so' se mostra — e o trabalho desta pagina e' sobretudo o que se mostra
// QUANDO o numero ainda nao existe.
//
// Esse e' o ponto que demorou mais a acertar. Cada figura tem tres estados
// possiveis e nenhum deles e' "0":
//
//   - tem valor      -> mostra o numero
//   - zero de verdade-> mostra 0, com o que ele significa
//   - ainda nao medido -> diz isso, e nao esconde nem inventa
//
// O terceiro e' o caso real do "tempo visto": a coluna `seconds_watched` nasceu a
// 2026-10-09, por isso tudo o que foi visto antes disso da 0 — e mostrar "0 horas"
// a quem viu 300 filmes seria mentira. Do mesmo modo, a "decada favorita" so'
// conta os titulos que tem ano, e a pagina diz quantos sao.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import NavBiblioteca from "../components/NavBiblioteca.jsx";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import HistogramaNotas from "../components/HistogramaNotas.jsx";
import HeatmapAtividade from "../components/HeatmapAtividade.jsx";
import GraficoMensal from "../components/GraficoMensal.jsx";
import { serieDecadas, giraPorFuso, fusoEmHoras } from "../components/serieStats.js";
import CartaoAno from "../components/CartaoAno.jsx";
import { WrappedLink } from "../components/WrappedLink.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import "./PerfilEstatisticas.css";

/** 7320 -> "2 h 2 min". 45 -> "45 s". Zero -> null (o chamador trata). */
function duracao(segundos) {
  const s = Math.max(0, Math.floor(segundos || 0));
  if (!s) return null;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return m ? `${h} h ${m} min` : `${h} h`; // i18n: "h", "min" e "s" sao iguais
  if (s < 60) return `${s} s`;
  return `${m} min`;
}

/** "2026-02" -> "fev. de 2026" (ou "Feb 2026" em ingles). */
function rotuloMes(chave, locale) {
  const d = new Date(`${chave}-01T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return chave;
  // Com `month` e `year` juntos, o pt-PT devolve "01/2026"; o nome do mes so'
  // sai pedindo-o sozinho. O ano vem do UTC para o dia nao mudar de mes.
  const mes = d.toLocaleDateString(locale, { month: "short" });
  const texto = `${mes} ${d.getUTCFullYear()}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function decadaTexto(dec) {
  return `${dec.decada}s`;
}

export default function Stats() {
  const t = useT();
  const locale = t.idioma === "en" ? "en-GB" : "pt-PT";
  const { user, ready } = useAuth();
  const [data, setData] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!user) return;
    let vivo = true;
    api
      .stats()
      .then((d) => vivo && setData(d))
      .catch((e) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [user]);

  if (ready && !user) {
    return (
      <p className="status muted">
        <Link to="/login">{t("Entra")}</Link> {t("para veres as tuas estatísticas. Só tu as vês.")}
      </p>
    );
  }
  if (erro) return <p className="auth-error">{erro}</p>;
  if (!data) return <LoadingStatus />;
  // O historico pode ter episodios sem biblioteca (o player grava antes de a
  // pessoa marcar o titulo). Nesse caso a pagina ainda tem o grafico do tempo.
  const historico = data.historico;
  if (!data.titulos && !(historico?.meses || []).length) {
    return (
      <div className="sub-page stats-page">
        <NavBiblioteca />
        <CabecalhoStats t={t} />
        <section className="stats-empty">
          {t("Ainda não há títulos na biblioteca, por isso ainda não há nada para contar.")}
          <Link className="modal-btn ghost" to="/">{t("Voltar ao catálogo")}</Link>
        </section>
      </div>
    );
  }

  const tempo = duracao(data.tempoVisto);
  const semAno = data.titulos - (data.decadaFavorita?.comAno ?? 0);
  const maxHistorico = Math.max(1, ...(historico?.meses || []).map((m) => m.segundos));

  return (
    <div className="sub-page stats-page">
      <NavBiblioteca />
      <CabecalhoStats t={t} />

      <dl className="st-cabecalho stats-resumo">
        <div className="st-cifra stats-tempo-total">
          <dt>{t("tempo visto")}</dt>
          <dd>{tempo ?? <small>{t("Sem duração registada")}</small>}</dd>
        </div>
        <div className="st-cifra">
          <dt>{data.titulos === 1 ? t("título") : t("títulos")}</dt>
          <dd>{data.titulos}</dd>
        </div>
        <div className="st-cifra">
          <dt>{data.vistos === 1 ? t("visto") : t("vistos")}</dt>
          <dd>{data.vistos}</dd>
        </div>
        <div className="st-cifra">
          <dt>{t("para ver")}</dt>
          <dd>{data.paraVer}</dd>
        </div>
      </dl>

      <div className="stats-dashboard">
      <section className="st-bloco stats-wide">
        <div className="st-bloco-topo">
          <h2 className="st-titulo">{t("Atividade por dia")}</h2>
        </div>
        {/* Conta o MESMO que a racha das Conquistas (`library.updated_at` e as
            tres datas do diario), para os dois numeros concordarem. Por isso
            mede dias em que mexeste em alguma coisa — e nao dias em que viste
            um filme do principio ao fim. */}
        <HeatmapAtividade dias={data.dias || []} />
      </section>

      {historico && historico.meses.length > 0 && (
        <section className="st-bloco stats-wide">
          <div className="st-bloco-topo">
            <h2 className="st-titulo">{t("Tempo por mês")}</h2>
          </div>
          {historico.comDuracao > 0 ? (
            <>
              <ul className="st-tempo-meses">
                {[...historico.meses].reverse().map((m) => {
                  const valor = duracao(m.segundos);
                  return (
                    <li className="st-tempo-mes" key={m.mes}>
                      <span className="st-tempo-mes-rot">{rotuloMes(m.mes, locale)}</span>
                      <span className="st-tempo-mes-trilho" aria-hidden="true">
                        <span
                          style={{
                            width:
                              m.segundos > 0
                                ? `${Math.max(2, (m.segundos / maxHistorico) * 100)}%`
                                : "0%",
                          }}
                        />
                      </span>
                      <span className="st-tempo-mes-val">{valor ?? "—"}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="stats-nota">
                {t(
                  historico.episodios === 1
                    ? "Vem do histórico por episódio. A duração está medida em {n} de {total} episódio."
                    : "Vem do histórico por episódio. A duração está medida em {n} de {total} episódios.",
                  {
                    n: historico.comDuracao,
                    total: historico.episodios,
                  }
                )}
              </p>
            </>
          ) : (
            <p className="muted">
              {t("Ainda não há durações medidas no histórico. Acaba um episódio no player e o tempo aparece aqui.")}
            </p>
          )}
        </section>
      )}

      <section className="st-bloco">
        <div className="st-bloco-topo">
          <h2 className="st-titulo">{t("Como distribuis as notas")}</h2>
          {data.comNota > 0 && (
            <span className="st-nota">
              {t("média {media} · mediana {mediana}", {
                media: data.media,
                mediana: data.mediana,
              })}
            </span>
          )}
        </div>
        {data.comNota > 0 ? (
          <>
            <HistogramaNotas barras={data.histogram.barras} />
            <p className="st-frase">
              {t(
                data.comNota === 1
                  ? "Notas entre {a} e {b}, em 1 título."
                  : "Notas entre {a} e {b}, em {n} títulos.",
                {
                  a: data.notaMaisBaixa,
                  b: data.notaMaisAlta,
                  n: data.comNota,
                }
              )}{" "}
              {data.media === data.mediana
                ? t("A média bate certo com a mediana, por isso as notas estão todas pela mesma banda.")
                : data.media > data.mediana
                  ? t("A média está acima da mediana: poucos títulos com nota muito alta estão a puxar a média para cima.")
                  : t("A média está abaixo da mediana: há muitos títulos bem avaliados a puxar a média para baixo.")}
            </p>
          </>
        ) : (
          <p className="muted">
            {t("Ainda não deste nota a nenhum título. Dá nota a um e o histograma aparece aqui.")}
          </p>
        )}
      </section>

      {/* De que décadas e a que horas. Dois graficos de barras com o mesmo
          desenho (`GraficoMensal` ja' era generico — so' faltava a legenda ser
          parametro), em vez de dois ficheiros quase iguais. */}
      {(data.decadas || []).length >= 2 && (
        <section className="st-bloco">
          <div className="st-bloco-topo">
            <h2 className="st-titulo">{t("De que décadas")}</h2>
            {data.decadaFavorita && (
              <span className="st-nota">{t("mais vistos: {d}", { d: decadaTexto(data.decadaFavorita) })}</span>
            )}
          </div>
          <GraficoMensal
            serie={serieDecadas(data.decadas)}
            legenda={t("{n} títulos por década, pelo ano de lançamento.", {
              n: (data.decadas || []).reduce((a, d) => a + d.n, 0),
            })}
          />
          {semAno > 0 && (
            <p className="st-pe">
              {t(
                semAno === 1
                  ? "1 dos teus títulos não tem ano, por isso não entra aqui." // i18n
                  : "{n} dos teus títulos não têm ano, por isso não entram aqui.", // i18n
                { n: semAno }
              )}
            </p>
          )}
        </section>
      )}

      {(data.horasUtc || []).length === 24 && (
        <section className="st-bloco">
          <div className="st-bloco-topo">
            <h2 className="st-titulo">{t("A que horas mexes")}</h2>
          </div>
          <GraficoMensal
            serie={giraPorFuso(data.horasUtc, fusoEmHoras())}
            legenda={t(
              (data.horasUtc || []).reduce((a, h) => a + h.n, 0) === 1
                ? "1 mexida pela tua hora local. Conta a última vez que tocaste num título." // i18n
                : "{n} mexidas pela tua hora local. Conta a última vez que tocaste em cada título.", // i18n
              { n: (data.horasUtc || []).reduce((a, h) => a + h.n, 0) }
            )}
          />
        </section>
      )}

      {(data.fontes || []).length > 0 && (
        <section className="st-bloco stats-wide">
          <div className="st-bloco-topo">
            <h2 className="st-titulo">{t("Fontes")}</h2>
          </div>
          {/* So' o player nativo da' eventos; um iframe nao. A tabela nao pode
              fingir que mede todos os providers. */}
          <table className="st-fontes">
            <thead>
              <tr>
                <th>{t("Fontes")}</th>
                <th>{t("Sessões")}</th>
                <th>{t("Arranque")}</th>
                <th>{t("Travagens")}</th>
                <th>{t("Conclusão")}</th>
              </tr>
            </thead>
            <tbody>
              {data.fontes.map((f) => (
                <tr key={f.fonte}>
                  <td>{f.fonte}</td>
                  <td>{f.sessoes}</td>
                  <td>
                    {f.arranqueP50 == null
                      ? "—"
                      : `${(f.arranqueP50 / 1000).toLocaleString("pt-PT", {
                          maximumFractionDigits: 1,
                        })} s`}
                  </td>
                  <td>
                    {f.travagensPorSessao.toLocaleString("pt-PT", {
                      maximumFractionDigits: 1,
                    })}
                  </td>
                  <td>{f.conclusao}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="stats-nota">
            {t("Só conta o player nativo dos últimos 90 dias. As fontes em iframe não deixam medir o arranque nem as travagens.")}
          </p>
        </section>
      )}

      <section className="st-bloco stats-wide">
        <div className="st-bloco-topo">
          <h2 className="st-titulo">{t("Destaques da biblioteca")}</h2>
        </div>

        <dl className="st-cabecalho">
          {data.generoFavorito && (
            <div className="st-cifra">
              <dt>{t("género mais visto")}</dt>
              <dd>
                {data.generoFavorito.nome}
                <span className="st-cifra-de">{data.generoFavorito.n}</span>
              </dd>
            </div>
          )}
          {data.notaMaisAlta !== null && (
            <div className="st-cifra">
              <dt>{t("nota mais alta")}</dt>
              <dd>{data.notaMaisAlta}</dd>
            </div>
          )}
          {data.decadaFavorita && (
            <div className="st-cifra">
              <dt>{t("década favorita")}</dt>
              <dd>{decadaTexto(data.decadaFavorita)}</dd>
            </div>
          )}
        </dl>

        {/* As duas ressalvas que os numeros sozinhos nao dizem. */}
        {data.decadaFavorita && semAno > 0 && (
          <p className="stats-nota">
            {t("A década conta {ano} dos {n} títulos: os restantes ainda não têm ano guardado. Abre a ficha de alguns, ou corre o preenchimento, e este número fica mais firme.", {
              ano: data.decadaFavorita.comAno,
              n: data.titulos,
            })}
          </p>
        )}
        {!tempo && (
          <p className="stats-nota">
            {t("O tempo visto só conta a partir de agora — a app nunca mediu tempo, e não há como saber quanto viste antes disto. Volta a ver alguma coisa e o número começa a aparecer.")}
          </p>
        )}
        {tempo && data.temposComMedida > 0 && (
          <p className="stats-nota">
            {t(
              data.temposComMedida === 1
                ? "{n} título medido até agora. Avançar no vídeo não conta; recuar para ver de novo também não."
                : "{n} títulos medidos até agora. Avançar no vídeo não conta; recuar para ver de novo também não.",
              { n: data.temposComMedida }
            )}
          </p>
        )}
      </section>

      {/* O cartao de partilha vai no fim da pagina: e' a ultima coisa que se ve
          e a unica que sai da pagina. */}
      <section className="st-bloco stats-wide cartao-ano-bloco">
        <div className="st-bloco-topo">
          <h2 className="st-titulo">{t("Partilhar")}</h2>
        </div>
        <p className="stats-nota">
          {t("Uma imagem com o teu ano. Sai para o teu computador como um ficheiro, e usa a cor que escolheste nas definições.")}
        </p>
        <CartaoAno stats={data} username={user?.username} />
      </section>
      </div>
    </div>
  );
}

function CabecalhoStats({ t }) {
  return (
    <header className="stats-header">
      <div>
        <h1 className="page-title">{t("Estatísticas")}</h1>
        <p className="stats-sub">{t("Só tu vês isto. Os números saem da tua biblioteca e do teu histórico.")}</p>
      </div>
      <WrappedLink />
    </header>
  );
}
