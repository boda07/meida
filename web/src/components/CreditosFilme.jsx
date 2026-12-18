import { useState } from "react";
import { imageUrl } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import { iniciais } from "./creditosUtils.js";
import LinkPessoa from "./LinkPessoa.jsx";
import { useOrigemFicha } from "./useOrigemFicha.js";

// Nome de uma pessoa da equipa técnica; liga à página de pessoa no TMDB.
function NomePessoa({ p, origem }) {
  return p.id ? (
    <LinkPessoa className="credito-pessoa-link" to={`/person/tmdb/${p.id}`} origem={origem}>
      <strong>{p.name}</strong>
    </LinkPessoa>
  ) : (
    <strong>{p.name}</strong>
  );
}

// Cartão de elenco ou de equipa técnica; liga à página de pessoa no TMDB.
function CartaoPessoa({ p, papel, origem }) {
  const conteudo = (
    <>
      {p.profile ? (
        <img
          className="credito-foto"
          src={imageUrl(p.profile, "w185")}
          alt=""
          loading="lazy"
        />
      ) : (
        <span className="credito-foto credito-iniciais" aria-hidden="true">
          {iniciais(p.name)}
        </span>
      )}
      <span className="credito-texto">
        <strong>{p.name}</strong>
        {papel ? <span className="muted">{papel}</span> : null}
      </span>
    </>
  );
  return (
    <li className="credito-card">
      {p.id ? (
        <LinkPessoa className="credito-link" to={`/person/tmdb/${p.id}`} origem={origem}>
          {conteudo}
        </LinkPessoa>
      ) : (
        <div className="credito-link">{conteudo}</div>
      )}
    </li>
  );
}

// Elenco, realizadores, criadores, estúdios e equipa técnica de filmes/séries
// (TMDB). Cada pessoa liga à sua página no TMDB, tal como nos créditos de anime.
export default function CreditosFilme({ details }) {
  const t = useT();
  const origem = useOrigemFicha(details);
  const cast = details?.cast || [];
  const crew = details?.crew || [];
  const directors = details?.directors || [];
  const creators = details?.creators || [];
  const writers = details?.writers || [];
  const studios = details?.studios || [];
  const temEquipa =
    directors.length > 0 ||
    creators.length > 0 ||
    writers.length > 0 ||
    studios.length > 0 ||
    crew.length > 0;
  const chave = `${details?.type || ""}-${details?.id || ""}`;
  const [abertaEm, setAbertaEm] = useState(null);
  const equipaAberta = abertaEm === chave;
  const equipaVisivel = equipaAberta ? crew : crew.slice(0, 10);
  if (!cast.length && !temEquipa) return null;

  return (
    <section className="details-creditos" aria-label={t("Elenco e equipa técnica")}>
      {cast.length > 0 && (
        <div className="creditos-bloco">
          <h2 className="creditos-titulo">{t("Elenco")}</h2>
          <ul className="creditos-lista">
            {cast.map((p) => (
              <CartaoPessoa key={`${p.id ?? p.name}-${p.character || ""}`} p={p} papel={p.character} origem={origem} />
            ))}
          </ul>
        </div>
      )}

      {temEquipa && (
        <div className="creditos-bloco">
          <h2 className="creditos-titulo">{t("Equipa técnica")}</h2>
          {(directors.length > 0 ||
            creators.length > 0 ||
            writers.length > 0 ||
            studios.length > 0) && (
            <div className="creditos-topo">
              {directors.length > 0 && (
                <div className="creditos-bloco">
                  <h3 className="creditos-subtitulo">{t("Realizadores")}</h3>
                  <div className="creditos-pessoas">
                    {directors.map((p) => (
                      <span className="credito-pessoa" key={`${p.id ?? p.name}-${p.role || ""}`}>
                        <NomePessoa p={p} origem={origem} />
                        {p.role ? <span className="muted"> · {p.role}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {creators.length > 0 && (
                <div className="creditos-bloco">
                  <h3 className="creditos-subtitulo">{t("Criadores")}</h3>
                  <div className="creditos-pessoas">
                    {creators.map((p) => (
                      <span className="credito-pessoa" key={p.id ?? p.name}>
                        <NomePessoa p={p} origem={origem} />
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {writers.length > 0 && (
                <div className="creditos-bloco">
                  <h3 className="creditos-subtitulo">{t("Argumentistas")}</h3>
                  <div className="creditos-pessoas">
                    {writers.map((p) => (
                      <span className="credito-pessoa" key={`${p.id ?? p.name}-${p.role || ""}`}>
                        <NomePessoa p={p} origem={origem} />
                        {p.role ? <span className="muted"> · {p.role}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {studios.length > 0 && (
                <div className="creditos-bloco">
                  <h3 className="creditos-subtitulo">{t("Estúdios")}</h3>
                  <div className="creditos-tags">
                    {studios.map((s) => (
                      <span className="tag" key={s}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {crew.length > 0 && (
            <div className="creditos-bloco creditos-equipa">
              <h3 className="creditos-subtitulo">{t("Outros créditos")}</h3>
              <ul className={`creditos-lista${equipaAberta ? " aberta" : ""}`}>
                {equipaVisivel.map((p) => (
                  <CartaoPessoa key={`${p.id ?? p.name}-${p.role || ""}`} p={p} papel={p.role} origem={origem} />
                ))}
              </ul>
              {crew.length > 10 && (
                <button
                  type="button"
                  className="btn ghost creditos-mais"
                  aria-expanded={equipaAberta}
                  onClick={() => setAbertaEm(equipaAberta ? null : chave)}
                >
                  {equipaAberta ? t("Ver menos") : t("Ver toda a equipa")}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
