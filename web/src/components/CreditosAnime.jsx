import { useState } from "react";
import { imageUrl } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import { iniciais } from "./creditosUtils.js";
import LinkPessoa from "./LinkPessoa.jsx";
import { useOrigemFicha } from "./useOrigemFicha.js";

// Elenco de vozes (characters/voiceActors) e equipa técnica (staff/studios) de
// anime, vindos da AniList. São dois blocos separados: o elenco de vozes em
// cima e a equipa técnica em baixo. Cada pessoa liga à sua página no AniList.
export default function CreditosAnime({ details }) {
  const t = useT();
  const origem = useOrigemFicha(details);
  const cast = details?.cast || [];
  const crew = details?.crew || [];
  const directors = details?.directors || [];
  const writers = details?.writers || [];
  const studios = details?.studios || [];
  const temEquipa =
    directors.length > 0 || writers.length > 0 || studios.length > 0 || crew.length > 0;
  const chave = `${details?.type || ""}-${details?.id || ""}`;
  const [abertaEm, setAbertaEm] = useState(null);
  const equipaAberta = abertaEm === chave;
  const equipaVisivel = equipaAberta ? crew : crew.slice(0, 10);
  if (!cast.length && !temEquipa) return null;

  return (
    <section className="details-creditos" aria-label={t("Elenco de vozes e equipa técnica")}>
      {cast.length > 0 && (
        <div className="creditos-bloco">
          <h2 className="creditos-titulo">{t("Elenco de vozes")}</h2>
          <ul className="creditos-lista">
            {cast.map((v) => {
              const conteudo = (
                <>
                  {v.characterImage ? (
                    <img
                      className="credito-foto"
                      src={imageUrl(v.characterImage)}
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <span className="credito-foto credito-iniciais" aria-hidden="true">
                      {iniciais(v.character)}
                    </span>
                  )}
                  <span className="credito-texto">
                    <strong>{v.character}</strong>
                    {v.voiceActor ? (
                      <span className="credito-voz">
                        {v.voiceActorImage ? (
                          <img
                            className="credito-voz-foto"
                            src={imageUrl(v.voiceActorImage)}
                            alt=""
                            loading="lazy"
                          />
                        ) : null}
                        <span className="muted">{t("Voz: {nome}", { nome: v.voiceActor })}</span>
                      </span>
                    ) : null}
                  </span>
                </>
              );
              return (
                <li className="credito-card" key={`${v.character}-${v.voiceActor}`}>
                  {v.voiceActorId ? (
                    <LinkPessoa
                      className="credito-link"
                      to={`/person/anilist/${v.voiceActorId}`}
                      origem={origem}
                    >
                      {conteudo}
                    </LinkPessoa>
                  ) : (
                    <div className="credito-link">{conteudo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {temEquipa && (
        <div className="creditos-bloco">
          <h2 className="creditos-titulo">{t("Equipa técnica")}</h2>
          {(directors.length > 0 || writers.length > 0 || studios.length > 0) && (
            <div className="creditos-topo">
              {directors.length > 0 && (
                <div className="creditos-bloco">
                  <h3 className="creditos-subtitulo">{t("Realizadores")}</h3>
                  <div className="creditos-pessoas">
                    {directors.map((p) => (
                      <span className="credito-pessoa" key={`${p.name}-${p.role || ""}`}>
                        {p.id ? (
                          <LinkPessoa
                            className="credito-pessoa-link"
                            to={`/person/anilist/${p.id}`}
                            origem={origem}
                          >
                            <strong>{p.name}</strong>
                          </LinkPessoa>
                        ) : (
                          <strong>{p.name}</strong>
                        )}
                        {p.role ? <span className="muted"> · {p.role}</span> : null}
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
                        {p.id ? (
                          <LinkPessoa
                            className="credito-pessoa-link"
                            to={`/person/anilist/${p.id}`}
                            origem={origem}
                          >
                            <strong>{p.name}</strong>
                          </LinkPessoa>
                        ) : (
                          <strong>{p.name}</strong>
                        )}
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
                {equipaVisivel.map((p) => {
                  const conteudo = (
                    <>
                      {p.profile ? (
                        <img
                          className="credito-foto"
                          src={imageUrl(p.profile)}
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
                        {p.role ? <span className="muted">{p.role}</span> : null}
                      </span>
                    </>
                  );
                  return (
                    <li className="credito-card" key={`${p.name}-${p.role || ""}`}>
                      {p.id ? (
                        <LinkPessoa
                          className="credito-link"
                          to={`/person/anilist/${p.id}`}
                          origem={origem}
                        >
                          {conteudo}
                        </LinkPessoa>
                      ) : (
                        <div className="credito-link">{conteudo}</div>
                      )}
                    </li>
                  );
                })}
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
