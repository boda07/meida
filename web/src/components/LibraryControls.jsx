import { useState } from "react";
import { Link } from "react-router-dom";
import { openExternal } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useLibraryEntry } from "../library/useLibraryEntry.js";

// Controlos de biblioteca para a página de detalhe: marcar como visto e nota 1-100.
export default function LibraryControls({ details }) {
  const t = useT();
  const { user } = useAuth();
  // O mesmo estado partilhado que o menu de biblioteca dentro do player.
  const { entry, save, erroPedido } = useLibraryEntry(details);

  if (!user) {
    return (
      <p className="muted lib-login-hint">
        <Link to="/login">{t("Entra")}</Link> {t("para marcares como visto e dares nota.")}
      </p>
    );
  }

  const watched = entry?.watched || false;
  const watchlist = entry?.watchlist || false;
  const estado = entry?.status || null; // "paused" | "dropped" | null
  const score = entry?.score || "";

  return (
    <div className="lib-controls">
      <button
        className={`lib-watchlist ${watchlist ? "on" : ""}`}
        onClick={() => save({ watchlist: !watchlist })}
      >
        {watchlist ? t("✓ Na watchlist") : t("+ Watchlist")}
      </button>

      <button
        className={`lib-watched ${watched ? "on" : ""}`}
        onClick={() => save({ watched: !watched })}
      >
        {watched ? t("✓ Visto") : t("Marcar como visto")}
      </button>

      {/* Estados que a watchlist nao cobre: comecar e parar, ou desistir de
          vez. Atribuir um destes LIMPA a watchlist — senao o titulo contava
          duas vezes, como "em pausa" e como "para ver". */}
      <button
        className={`lib-estado pausa ${estado === "paused" ? "on" : ""}`}
        onClick={() => save({ status: estado === "paused" ? null : "paused" })}
        title={t("Comecei mas parei")}
      >
        {estado === "paused" ? t("✓ Em pausa") : t("Pausar")}
      </button>

      <button
        className={`lib-estado largado ${estado === "dropped" ? "on" : ""}`}
        onClick={() => save({ status: estado === "dropped" ? null : "dropped" })}
        title={t("Não vou acabar isto")}
      >
        {estado === "dropped" ? t("✓ Abandonado") : t("Abandonar")}
      </button>

      {details.type === "movie" && (
        <button
          className="lib-letterboxd"
          onClick={() => openExternal(`https://letterboxd.com/tmdb/${details.id}/`)}
          title={t("Abrir no Letterboxd")}
        >
          {t("Letterboxd")}
        </button>
      )}

      <NotaFicha key={JSON.stringify([details.type, details.id])} score={score} save={save} />
      <CommunityRatingBar community={details.rating} user={entry?.score} />

      {erroPedido && <span className="auth-error">{erroPedido}</span>}
    </div>
  );
}

function NotaFicha({ score, save }) {
  const t = useT();
  const [rascunho, setRascunho] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);
  const valor = rascunho ?? String(score);
  const alterada = valor !== String(score);

  async function guardar(event) {
    event.preventDefault();
    if (aGuardar || !alterada) return;
    setAGuardar(true);
    const resultado = await save({ score: valor === "" ? null : Number(valor) });
    if (resultado) setRascunho(null);
    setAGuardar(false);
  }

  return (
    <form className="lib-score" onSubmit={guardar}>
      <label>
        {t("Nota:")}
        <input
          type="number"
          min="1"
          max="100"
          step="1"
          inputMode="numeric"
          value={valor}
          placeholder="—"
          readOnly={aGuardar}
          onChange={(event) => setRascunho(event.target.value)}
        />
        <span>/ 100</span>
      </label>
      <button type="submit" className="btn ghost" disabled={aGuardar || !alterada}>
        {aGuardar ? t("A guardar...") : t("Guardar")}
      </button>
    </form>
  );
}

// Barra comparativa de notas: comunidade (detalhe) vs a tua nota (library).
// Ambas convertdas para a mesma escala 0-100 para se sobrepor na mesma barra.
function CommunityRatingBar({ community, user }) {
  const t = useT();
  const comm = community != null ? Math.round(Number(community) * 10) : null; // 0-10 → 0-100
  const me = user != null ? Number(user) : null;
  if (comm == null && me == null) return null;

  return (
    <div className="lib-rating-bar">
      <div className="lib-rating-head">
        <span>{t("Comparar com a comunidade")}</span>
        <span className="lib-rating-values">
          {comm != null && (
            <span className="lib-rating-comm">
              {t("Comunidade: {n}", { n: comm })}
            </span>
          )}
          {me != null && (
            <span className="lib-rating-mine">{t("Tu: {n}", { n: me })}</span>
          )}
        </span>
      </div>
      <div className="lib-rating-track">
        {/* fundo cinzento da escala */}
        <div className="lib-rating-scale" />
        {/* marca da comunidade */}
        {comm != null && <div className="lib-rating-mark comm" style={{ left: `${Math.min(100, Math.max(0, comm))}%` }} />}
        {/* barra da tua nota (se não houver, não mostra) */}
        {me != null && (
          <div
            className={`lib-rating-fill ${comm != null && me > comm ? "above" : ""}`}
            style={{ width: `${Math.min(100, Math.max(0, me))}%` }}
          />
        )}
        {/* marca da tua nota sobre a barra */}
        {me != null && <div className="lib-rating-mark mine" style={{ left: `${Math.min(100, Math.max(0, me))}%` }} />}
      </div>
    </div>
  );
}
