import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { Link } from "react-router-dom";
import MediaCard from "../components/MediaCard.jsx";
import Manga from "./Manga.jsx";
import { useT } from "../i18n/I18nContext.jsx";

const TYPES = [
  { id: "movie", label: "Filmes" },
  { id: "tv", label: "Séries" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Mangá" },
];

export default function PickForMe() {
  const t = useT();
  const [type, setType] = useState("anime");
  const [genres, setGenres] = useState([]);
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const [busca, setBusca] = useState("");
  const [falha, setFalha] = useState(false);
  // estado por género: 1 = quero, 2 = não quero (ausente = indiferente)
  const [picks, setPicks] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);

  const isManga = type === "manga";
  const populares = /^(action|ação|acção|adventure|aventura|drama|comedy|comédia|fantasy|fantasia|thriller|crime|animation|animação)$/i;
  const sugestoes = [...genres.filter((g) => populares.test(g.name)), ...genres.filter((g) => !populares.test(g.name))].slice(0, 5);

  // Carrega os géneros quando muda o tipo (e limpa as escolhas). O Mangá tem a
  // sua própria interface (recomendador), por isso não usa esta grelha.
  useEffect(() => {
    setGenres([]);
    setBusca("");
    setMostrarTodos(false);
    setFalha(false);
    setPicks({});
    setResult(null);
    setMsg(null);
    if (isManga) return;
    let ativo = true;
    api.genres(type)
      .then((d) => ativo && setGenres(d.genres || []))
      .catch(() => ativo && setFalha(true));
    return () => { ativo = false; };
  }, [type, isManga]);

  // Clicar num género cicla: indiferente -> quero -> não quero -> indiferente.
  function cycle(id) {
    setPicks((p) => {
      const cur = p[id] || 0;
      const next = (cur + 1) % 3;
      const copy = { ...p };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  }

  async function pick() {
    setLoading(true);
    setMsg(null);
    setResult(null);
    const include = Object.keys(picks).filter((id) => picks[id] === 1);
    const exclude = Object.keys(picks).filter((id) => picks[id] === 2);
    try {
      const d = await api.pick({
        type,
        genres: include.join(","),
        exclude: exclude.join(","),
      });
      if (d.item) {
        setResult(d.item);
        setMostrarTodos(false);
        if (!d.item.runtime) {
          api.details(d.item.type || type, d.item.id)
            .then(({ runtime }) => setResult((atual) => atual === d.item ? { ...atual, runtime } : atual))
            .catch(() => {});
        }
      }
      else setMsg(t("Nada encontrado com esses filtros. Tira alguns e tenta de novo."));
    } catch {
      setMsg(t("Não foi possível carregar os resultados."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sub-page pick-page">
      <h2 className="row-title">{t("Escolhe algo para mim")}</h2>

      <div className="lib-filters" style={{ marginTop: 14 }}>
        {TYPES.map((tipo) => (
          <button
            key={tipo.id}
            className={`tf-chip ${type === tipo.id ? "active" : ""}`}
            onClick={() => setType(tipo.id)}
            disabled={loading} aria-pressed={type === tipo.id}
          >
            {t(tipo.label)}
          </button>
        ))}
      </div>

      {isManga ? (
        <Manga embedded />
      ) : (
        <>
          <button className="pick-btn" onClick={pick} disabled={loading}>
            {loading ? t("A escolher...") : t("Escolhe algo para mim")}
          </button>
          <p className="muted" style={{ marginTop: 14 }}>
            {t("Toca nos géneros: 1x = {quero}, 2x = {nao}. Depois carrega no botão.", {
              quero: <b className="want">{t("quero")}</b>,
              nao: <b className="avoid">{t("não quero")}</b>,
            })}
          </p>

          {genres.length > 5 && (
            <button type="button" className="btn ghost" aria-expanded={mostrarTodos}
              onClick={() => setMostrarTodos((atual) => !atual)}>
              {mostrarTodos ? t("Mostrar menos") : t("Mais géneros")}
            </button>
          )}
          {mostrarTodos && <input className="users-search" type="search" value={busca}
            aria-label={t("Filtrar por género")} placeholder={t("Filtrar por género")}
            onChange={(e) => setBusca(e.target.value)} />}
          <div className="genre-grid">
            {genres.filter((g) => picks[g.id] || (mostrarTodos
              ? g.name.toLowerCase().includes(busca.trim().toLowerCase()) : sugestoes.includes(g))).map((g) => {
              const st = picks[g.id] || 0;
              return (
                <button
                  key={g.id}
                  className={`genre-chip ${st === 1 ? "want" : ""} ${st === 2 ? "avoid" : ""}`}
                  onClick={() => cycle(g.id)}
                >
                  {st === 1 ? "+ " : st === 2 ? "− " : ""}
                  {g.name}
                </button>
              );
            })}
            {!genres.length && <p className="muted">{falha ? t("Não foi possível carregar os resultados.") : t("A carregar géneros...")}</p>}
          </div>

          {msg && (
            <p className="muted" style={{ marginTop: 16 }}>
              {msg}
            </p>
          )}

          {result && (
            <div className="pick-result">
              <h3 className="row-title">{t("A tua escolha")}</h3>
              <div className="pick-result-row">
                <MediaCard item={result} />
                <div>
                  <h3>{result.title}</h3>
                  <p className="muted">{[result.year, result.runtime && (typeof result.runtime === "number"
                    ? t("{n} min", { n: result.runtime }) : result.runtime)].filter(Boolean).join(" · ")}</p>
                  <p>{Object.keys(picks).length ? t("Com base nos teus filtros") : t("Escolha aleatória")}</p>
                  <Link className="btn" to={`/details/${result.type || type}/${result.id}`}>{t("Ver detalhes")}</Link>
                  <button className="set-choice" onClick={pick} disabled={loading}>
                    {t("Escolhe outra")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
