import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import WrappedCard, { imagemWrapped } from "../components/WrappedCard.jsx";
import { anoInicialWrapped } from "../components/wrappedJanela.js";
import { ROTULO_GENERO } from "../components/profileStats.js";
import "./Wrapped.css";

const PRIMEIRO_ANO = 2026;

// Compatibilidade com servidores que enviam só os nomes guardados na biblioteca.
function generosDoResumo(resumo, idioma) {
  if (!resumo) return [];
  if (resumo.generosEn) return idioma === "en" ? resumo.generosEn : resumo.generos;
  const totais = new Map();
  const nomes = Object.entries(ROTULO_GENERO);
  for (const [nome, n] of resumo.generos ?? []) {
    const igual = (s) => s.toLowerCase() === nome.toLowerCase();
    const traducao = nomes.find(([en, pt]) => igual(en) || igual(pt));
    const chave = traducao?.[idioma === "en" ? 0 : 1] ?? nome;
    totais.set(chave, (totais.get(chave) ?? 0) + n);
  }
  return [...totais].sort((a, b) => b[1] - a[1]);
}

function dataLocal(iso, locale, opcoes) {
  return new Intl.DateTimeFormat(locale, { ...opcoes, timeZone: "UTC" })
    .format(new Date(`${iso}T12:00:00Z`));
}

function duracao(s) {
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor(s / 60) % 60;
  return horas ? `${horas} h ${minutos} min` : s < 60 ? `${s} s` : `${minutos} min`; // i18n: unidades
}

function Tops({ items }) {
  return (
    <ol className="wrapped-top">
      {items.map((item) => (
        <li key={`${item.type}:${item.tmdbId}`}>
          {item.poster && <img src={imagemWrapped(item.poster)} alt="" loading="lazy" />}
          <Link to={`/details/${item.type}/${item.tmdbId}`}>{item.title || item.tmdbId}</Link>
          <strong>{item.score}/100</strong>
        </li>
      ))}
    </ol>
  );
}

function ComparacaoTmdb({ ano, locale }) {
  const t = useT();
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const pedido = new AbortController();
    api.wrappedTmdb(ano, pedido.signal).then((valor) => {
      if (!pedido.signal.aborted) setResultado(valor);
    }).catch(() => {
      if (!pedido.signal.aborted) setErro(true);
    });
    return () => pedido.abort();
  }, [ano, tentativa]);

  if (erro) return (
    <button className="btn ghost" onClick={() => { setErro(false); setTentativa((n) => n + 1); }}>
      {t("Tentar de novo")}
    </button>
  );
  if (!resultado) return <p role="status">{t("A carregar…")}</p>;
  const formato = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return (
    <>
      {[["acima", t("Gostaste mais")], ["abaixo", t("Foste mais exigente")]].map(([id, rotulo]) => {
        const item = resultado[id];
        if (!item) return null;
        return (
          <div className="wrapped-comparacao" key={id}>
            <h3>{rotulo}</h3>
            <Link to={`/details/${item.type}/${item.tmdbId}`}>{item.title || item.tmdbId}</Link>
            <p>{t("A tua nota {tua}/10 · TMDB {tmdb}/10", { tua: formato.format(item.score / 10), tmdb: formato.format(item.rating) })}</p>
          </div>
        );
      })}
      {!resultado.acima && !resultado.abaixo && <p>{t("Sem diferenças de nota para mostrar.")}</p>}
      <p className="muted">{t("{n} de {total} títulos avaliados com pelo menos 50 votos no TMDB.", { n: resultado.avaliados, total: resultado.total })}</p>
    </>
  );
}

export default function Wrapped() {
  const t = useT();
  const { user } = useAuth();
  const agora = new Date();
  const atual = agora.getFullYear();
  const [ano, setAno] = useState(anoInicialWrapped(PRIMEIRO_ANO, agora));
  const [dados, setDados] = useState(null);
  const [falha, setFalha] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  const [passo, setPasso] = useState(0);
  const foco = useRef(null);
  const locale = t.idioma === "en" ? "en-GB" : "pt-PT";

  useEffect(() => {
    if (!user?.id) return;
    const pedido = new AbortController();
    api.wrapped(ano, pedido.signal).then((valor) => {
      if (pedido.signal.aborted) return;
      if (valor?.ano !== ano || !valor.contagem) throw new Error("Invalid Wrapped response");
      setDados({ userId: user.id, resumo: valor });
    }).catch((erro) => {
      if (!pedido.signal.aborted) setFalha({ userId: user.id, ano, status: erro.status });
    });
    return () => pedido.abort();
  }, [ano, tentativa, user?.id]);

  const resumo = user && dados?.userId === user.id && dados.resumo.ano === ano ? dados.resumo : null;
  const generos = generosDoResumo(resumo, t.idioma);
  const pronto = resumo && { ...resumo, generos };
  const outroAno = pronto?.anos?.find((a) => a !== ano && a >= PRIMEIRO_ANO && a <= atual);
  const c = pronto?.contagem;
  const temVistos = Boolean(c && c.filmes + c.episodios > 0);
  useEffect(() => {
    if (temVistos && document.activeElement === document.body) foco.current?.focus();
  }, [temVistos]);

  const tempo = c?.comDuracao ? t("{tempo} de duração registada", { tempo: duracao(c.segundos) }) : null;
  const passos = temVistos ? [
    { titulo: t("O teu ano em números"), conteudo: (
      <>
        <div className="wrapped-numeros">
          <div><strong>{c.filmes}</strong><span>{t("Filmes")}</span></div>
          <div><strong>{c.episodios}</strong><span>{t("Episódios")}</span></div>
          <div><strong>{c.series}</strong><span>{t("Séries e anime")}</span></div>
        </div>
        <p>{tempo ?? t("Ainda não há durações registadas para este ano.")}</p>
        {tempo && <p className="muted">{t("Duração disponível para {n} de {total} conclusões.", { n: c.comDuracao, total: c.filmes + c.episodios })}</p>}
        <p className="muted">{t("O resumo usa as últimas conclusões registadas de cada filme e episódio.")}</p>
      </>
    ) },
    ...((pronto.topFilmes.length || pronto.topSeries.length || pronto.generos.length) ? [{
      titulo: t("Os teus favoritos"), conteudo: (
        <div className="wrapped-favoritos">
          {!!pronto.topFilmes.length && <div><h3>{t("Filmes")}</h3><Tops items={pronto.topFilmes} /></div>}
          {!!pronto.topSeries.length && <div><h3>{t("Séries e anime")}</h3><Tops items={pronto.topSeries} /></div>}
          {!!pronto.generos.length && (
            <div className="wrapped-generos">
              <h3>{t("Géneros mais vistos")}</h3>
              <ul>{pronto.generos.map(([nome, n]) => <li key={nome}>{nome} <strong>{n}</strong></li>)}</ul>
            </div>
          )}
        </div>
      ),
    }] : []),
    { titulo: t("O teu dia de maratona"), conteudo: (
      <>
        <strong className="wrapped-grande">{dataLocal(pronto.maratona.dia, locale, { day: "numeric", month: "long" })}</strong>
        <p>{t("{n} conclusões nesse dia", { n: pronto.maratona.concluidos })}</p>
        {!!pronto.maratona.segundos && <p>{t("{tempo} de duração registada", { tempo: duracao(pronto.maratona.segundos) })}</p>}
        <p className="muted">{pronto.maratona.titulos.map((item) => item.title).filter(Boolean).join(" · ")}</p>
        {pronto.mes && <p>{t("Mês com mais conclusões: {mes}", { mes: dataLocal(`${pronto.mes}-01`, locale, { month: "long" }) })}</p>}
      </>
    ) },
    ...(pronto.media == null ? [] : [{
      titulo: t("Tu e o TMDB"), conteudo: (
        <>
          <p>{t("A tua nota média: {nota}/10", { nota: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(pronto.media / 10) })}</p>
          <ComparacaoTmdb key={ano} ano={ano} locale={locale} />
        </>
      ),
    }]),
    ...(pronto.afinidade ? [{
      titulo: t("Quem tem o teu gosto?"), conteudo: (
        <>
          <strong className="wrapped-grande">{pronto.afinidade.percent}%</strong>
          <p>{t("{nome} teve o gosto mais parecido contigo.", { nome: pronto.afinidade.username })}</p>
          <p className="muted">{t("{n} títulos avaliados pelos dois neste ano.", { n: pronto.afinidade.compared })}</p>
        </>
      ),
    }] : []),
    { titulo: t("O teu ano numa imagem"), conteudo: <WrappedCard key={ano} dados={pronto} tempo={tempo} username={user?.username} /> },
  ] : [];

  function ir(delta) {
    const seguinte = passo + delta;
    if (!passos[seguinte]) return;
    setPasso(seguinte);
    // O título é o primeiro elemento da página nova para quem usa teclado ou leitor de ecrã.
    requestAnimationFrame(() => {
      foco.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }

  let aviso = null;
  if (!user) {
    aviso = <p>{t("Entra na tua conta para ver a retrospectiva.")}</p>;
  } else if (falha?.userId === user.id && falha.ano === ano) {
    aviso = (
      <div role="alert">
        <p>{falha.status === 404
          ? t("O servidor de dados ainda não disponibiliza a retrospectiva.")
          : t("Não foi possível carregar a retrospectiva.")}</p>
        <button className="btn" onClick={() => { setFalha(null); setTentativa((n) => n + 1); }}>{t("Tentar de novo")}</button>
      </div>
    );
  } else if (!pronto) {
    aviso = <p role="status">{t("A carregar…")}</p>;
  }

  return (
    <section className="sub-page wrapped-page" onKeyDown={(e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("select, input, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        ir(e.key === "ArrowRight" ? 1 : -1);
      }
    }}>
      <header className={passo ? "wrapped-header compacto" : "wrapped-header"}>
        <div><Link to="/stats">{t("Estatísticas")}</Link><h1>{t("MEIDA Wrapped")}</h1></div>
        <select aria-label={t("Ano da retrospectiva")} value={ano} onChange={(e) => {
          setAno(Number(e.target.value));
          setDados(null);
          setPasso(0);
          setFalha(null);
        }}>
          {Array.from({ length: Math.max(1, atual - PRIMEIRO_ANO + 1) }, (_, i) => <option key={atual - i} value={atual - i}>{atual - i}</option>)}
        </select>
      </header>
      {aviso}
      {pronto && !temVistos && (
        <div className="wrapped-slide">
          <p>{t("Ainda não tens filmes ou episódios concluídos neste ano.")}</p>
          {outroAno ? (
            <button type="button" className="btn" onClick={() => { setAno(outroAno); setPasso(0); setFalha(null); }}>
              {t("Ver {ano}", { ano: outroAno })}
            </button>
          ) : <Link className="btn" to="/">{t("Voltar ao catálogo")}</Link>}
        </div>
      )}
      {passos[passo] && (
        <>
          <progress className="wrapped-progresso" max={passos.length} value={passo + 1} aria-label={t("Progresso da retrospectiva")} />
          <article className="wrapped-slide" key={`${ano}:${passo}`}>
            <h2 tabIndex={-1} ref={foco}>{passos[passo].titulo}</h2>
            {passos[passo].conteudo}
          </article>
          <nav className="wrapped-navegacao" aria-label={t("Navegação da retrospectiva")}>
            <button type="button" className="btn ghost" disabled={passo === 0} onClick={() => ir(-1)}>{t("Anterior")}</button>
            <span>{passo + 1} / {passos.length}</span>
            <button type="button" className="btn" disabled={passo === passos.length - 1} onClick={() => ir(1)}>{t("Seguinte")}</button>
          </nav>
        </>
      )}
    </section>
  );
}
