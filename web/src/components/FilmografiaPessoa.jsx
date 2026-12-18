// Filtros e "Ver mais" da filmografia da página de pessoa.
//
// A lista chega completa do servidor; aqui só se escolhe o tipo (filme/série),
// o papel (elenco/equipa técnica) e quantos cartões ficam visíveis de cada vez.
import { useEffect, useState } from "react";
import MediaCard from "./MediaCard.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useFiltrosFilmografia } from "./useFiltrosFilmografia.js";
import { useFilmografiaPessoa } from "./useFilmografiaPessoa.js";

const POR_PAGINA = 24;

// Tipo para o filtro: nos filmes/séries é o `type`; no anime o `type` é sempre
// "anime", por isso `isMovie` separa filmes de séries.
export function tipoDoItem(item) {
  if (item?.type === "anime") return item.isMovie ? "movie" : "tv";
  if (item?.type === "movie" || item?.type === "tv") return item.type;
  return "";
}

function temPapel(item, papel) {
  return Array.isArray(item?.creditTypes) && item.creditTypes.includes(papel);
}

export default function FilmografiaPessoa({ source, id, itens = [], nextPage = null }) {
  const t = useT();
  const {
    itens: todos,
    temMaisPaginas,
    carregando,
    erro,
    carregarMais,
  } = useFilmografiaPessoa({ source, id, iniciais: itens, paginaSeguinte: nextPage });
  const { tipo, papel, setTipo, setPapel } = useFiltrosFilmografia();
  const [limite, setLimite] = useState(POR_PAGINA);

  const tipos = [];
  if (todos.some((i) => tipoDoItem(i) === "movie")) tipos.push("movie");
  if (todos.some((i) => tipoDoItem(i) === "tv")) tipos.push("tv");
  const papeis = [];
  if (todos.some((i) => temPapel(i, "cast"))) papeis.push("cast");
  if (todos.some((i) => temPapel(i, "crew"))) papeis.push("crew");

  // Se a lista mudar e o filtro escolhido deixar de existir, volta a "todos".
  const tipoAtivo = tipo !== "todos" && tipos.includes(tipo) ? tipo : "todos";
  const papelAtivo = papel !== "todos" && papeis.includes(papel) ? papel : "todos";

  // Ao mudar de filtro (incluindo voltar/avançar no histórico), volta aos 24.
  useEffect(() => {
    setLimite(POR_PAGINA);
  }, [tipoAtivo, papelAtivo]);

  const filtrados = todos.filter(
    (item) =>
      (tipoAtivo === "todos" || tipoDoItem(item) === tipoAtivo) &&
      (papelAtivo === "todos" || temPapel(item, papelAtivo))
  );
  const visiveis = filtrados.slice(0, limite);

  function escolherTipo(novo) {
    setTipo(novo);
    setLimite(POR_PAGINA);
  }

  function escolherPapel(novo) {
    setPapel(novo);
    setLimite(POR_PAGINA);
  }

  async function verMais() {
    if (carregando) return;
    if (filtrados.length > limite) {
      setLimite((n) => n + POR_PAGINA);
      return;
    }
    if (!temMaisPaginas) return;
    const ok = await carregarMais();
    if (ok) setLimite((n) => n + POR_PAGINA);
  }

  return (
    <>
      <div className="lib-filters person-filtros">
        {tipos.length > 0 && (
          <div className="person-filtro" role="group" aria-label={t("Tipo")}>
            <span className="person-filtro-rotulo">{t("Tipo")}</span>
            <button
              type="button"
              className={`tf-chip ${tipoAtivo === "todos" ? "active" : ""}`}
              aria-pressed={tipoAtivo === "todos"}
              onClick={() => escolherTipo("todos")}
            >
              {t("Tudo")}
            </button>
            {tipos.includes("movie") && (
              <button
                type="button"
                className={`tf-chip ${tipoAtivo === "movie" ? "active" : ""}`}
                aria-pressed={tipoAtivo === "movie"}
                onClick={() => escolherTipo("movie")}
              >
                {t("Filmes")}
              </button>
            )}
            {tipos.includes("tv") && (
              <button
                type="button"
                className={`tf-chip ${tipoAtivo === "tv" ? "active" : ""}`}
                aria-pressed={tipoAtivo === "tv"}
                onClick={() => escolherTipo("tv")}
              >
                {t("Séries")}
              </button>
            )}
          </div>
        )}
        {papeis.length > 0 && (
          <div className="person-filtro" role="group" aria-label={t("Papel")}>
            <span className="person-filtro-rotulo">{t("Papel")}</span>
            <button
              type="button"
              className={`tf-chip ${papelAtivo === "todos" ? "active" : ""}`}
              aria-pressed={papelAtivo === "todos"}
              onClick={() => escolherPapel("todos")}
            >
              {t("Tudo")}
            </button>
            {papeis.includes("cast") && (
              <button
                type="button"
                className={`tf-chip ${papelAtivo === "cast" ? "active" : ""}`}
                aria-pressed={papelAtivo === "cast"}
                onClick={() => escolherPapel("cast")}
              >
                {t("Elenco")}
              </button>
            )}
            {papeis.includes("crew") && (
              <button
                type="button"
                className={`tf-chip ${papelAtivo === "crew" ? "active" : ""}`}
                aria-pressed={papelAtivo === "crew"}
                onClick={() => escolherPapel("crew")}
              >
                {t("Equipa técnica")}
              </button>
            )}
          </div>
        )}
      </div>

      {visiveis.length > 0 ? (
        <div className="grid">
          {visiveis.map((item) => (
            <MediaCard key={`${item.type}-${item.id}`} item={item} />
          ))}
        </div>
      ) : (
        <p className="muted">{t("Nada encontrado com estes filtros.")}</p>
      )}

      {(filtrados.length > limite || temMaisPaginas) && (
        <div className="person-ver-mais">
          <button
            type="button"
            className="btn ghost"
            disabled={carregando}
            aria-busy={carregando}
            onClick={verMais}
          >
            {carregando ? t("A carregar...") : erro ? t("Tentar de novo") : t("Ver mais")}
          </button>
          {erro && !carregando && (
            <p className="muted person-erro-mais">
              {t("Não consegui carregar mais filmografia.")}
            </p>
          )}
        </div>
      )}
    </>
  );
}
