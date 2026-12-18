import { useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useLibraryEntry } from "../library/useLibraryEntry.js";
import { useClickOutside } from "./useClickOutside.js";

// Acoes rapidas de biblioteca dentro do player nativo: watchlist, visto, nota
// (1-100, a mesma escala da ficha) e - em series/anime - concluir o episodio
// atual sem sair do video. Le e grava o MESMO estado partilhado da ficha
// (`useLibraryEntry`), por isso os dois ficam sempre iguais.
export default function PlayerLibraryMenu({
  ficha,
  episodio = null,
  onMarcarEpisodio,
}) {
  const t = useT();
  const { user } = useAuth();
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [msgEp, setMsgEp] = useState(null);
  const caixaRef = useRef(null);
  useClickOutside(caixaRef, () => setAberto(false), { active: aberto });
  const { entry, save: salvarEntrada, erroPedido } = useLibraryEntry(ficha);

  if (!user || !ficha) return null;

  const isMovieLike = ficha.isMovie || ficha.type === "movie";
  const watched = entry?.watched || false;
  const watchlist = entry?.watchlist || false;
  const score = entry?.score || "";
  const podeEpisodio = !isMovieLike && episodio != null && onMarcarEpisodio;

  async function save(patch) {
    setOcupado(true);
    await salvarEntrada(patch);
    setOcupado(false);
  }

  async function concluirEpisodio() {
    if (!onMarcarEpisodio || ocupado) return;
    setMsgEp(null);
    setOcupado(true);
    try {
      const ok = await onMarcarEpisodio();
      setMsgEp(ok === false ? t("Não foi possível guardar.") : t("Guardado no diário."));
    } catch {
      setMsgEp(t("Não foi possível guardar."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="player-bib" ref={caixaRef}>
      <button
        type="button"
        className={`player-bib-btn ${aberto ? "on" : ""}`}
        onClick={() => setAberto((a) => !a)}
        title={t("Biblioteca")}
        aria-label={t("Biblioteca")}
        aria-expanded={aberto}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      </button>
      {aberto && (
        <div className="player-bib-pop" role="dialog" aria-label={t("Biblioteca")}>
          <p className="player-bib-titulo">{t("Biblioteca")}</p>
          <div className="player-bib-linha">
            <button
              type="button"
              className={`player-bib-item ${watchlist ? "on" : ""}`}
              disabled={ocupado}
              onClick={() => save({ watchlist: !watchlist })}
            >
              {watchlist ? t("✓ Na watchlist") : t("+ Watchlist")}
            </button>
            <button
              type="button"
              className={`player-bib-item ${watched ? "on" : ""}`}
              disabled={ocupado}
              onClick={() => save({ watched: !watched })}
            >
              {watched ? t("✓ Visto") : t("Marcar como visto")}
            </button>
          </div>
          <label className="player-bib-nota">
            {t("Nota:")}
            <select
              value={score}
              disabled={ocupado}
              onChange={(e) =>
                save({ score: e.target.value ? Number(e.target.value) : null })
              }
            >
              <option value="">—</option>
              {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {podeEpisodio && (
            <button
              type="button"
              className="player-bib-item player-bib-ep"
              disabled={ocupado}
              onClick={concluirEpisodio}
            >
              {t("✓ Terminei o episódio {n}", { n: episodio })}
            </button>
          )}
          {msgEp && <p className="player-bib-msg">{msgEp}</p>}
          {erroPedido && <p className="player-bib-erro">{erroPedido}</p>}
        </div>
      )}
    </div>
  );
}
