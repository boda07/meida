import LinkFicha from "./LinkFicha.jsx";
import { useRef, useState } from "react";
import { api } from "../api/client.js";
import LoadingStatus from "./LoadingStatus.jsx";
import Field from "./Field.jsx";
import ImagemCapa from "./ImagemCapa.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "./useFocoDialogo.js";

import { agruparDiario, entradasDiario } from "../library/entradasDiario.js";
import { useLibrary } from "../library/LibraryContext.jsx";

const FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "inicio", label: "Inícios" },
  { id: "fim", label: "Conclusões" },
  { id: "a-ver", label: "A ver" },
];

function isoToInput(iso) {
  if (!iso) return "";
  const data = new Date(iso);
  if (!Number.isFinite(data.getTime())) return "";
  return [data.getFullYear(), data.getMonth() + 1, data.getDate()]
    .map((parte) => String(parte).padStart(2, "0")).join("-");
}
const inputToIso = (v) => (v ? new Date(v + "T12:00:00").toISOString() : null);

function resumeLink(it) {
  const q = new URLSearchParams();
  if (it.season != null) q.set("s", it.season);
  if (it.episode != null) q.set("e", it.episode);
  const qs = q.toString();
  return `/details/${it.type}/${it.tmdbId}${qs ? `?${qs}` : ""}`;
}

function pos(it, t) {
  if (it.type === "movie" || it.episode == null) return null;
  if (it.season != null) return t("T{s} · E{e}", { s: it.season, e: it.episode });
  return t("Ep. {n}", { n: it.episode });
}

export default function PainelDiario({ items, setItems, loading, erro, tentar }) {
  const t = useT();
  const lib = useLibrary();
  const [ano, setAno] = useState("");
  const [erroAcao, setErroAcao] = useState(null);
  const [filter, setFilter] = useState("all");
  const [edit, setEdit] = useState(null); // item em edicao
  const [form, setForm] = useState(null); // { status, started, finished, season, episode }
  const [saving, setSaving] = useState(false);
  const editRef = useRef(null);
  useFocoDialogo(Boolean(edit), editRef, () => setEdit(null));

  function openEdit(it) {
    setErroAcao(null);
    setEdit(it);
    setForm({
      status: it.status || "watching",
      started: isoToInput(it.startedAt),
      finished: isoToInput(it.finishedAt),
      season: it.season ?? "",
      episode: it.episode ?? "",
    });
  }

  async function saveEdit() {
    if (!edit || !form) return;
    setSaving(true);
    setErroAcao(null);
    const patch = {
      type: edit.type,
      tmdbId: edit.tmdbId,
      status: form.status,
      finishedAt: inputToIso(form.finished),
    };
    if (edit.type !== "movie") {
      patch.startedAt = inputToIso(form.started);
      patch.season = form.season === "" ? null : Number(form.season);
      patch.episode = form.episode === "" ? null : Number(form.episode);
    }
    try {
      const d = await api.progressUpdate(patch);
      setItems((prev) =>
        prev.map((x) =>
          x.type === edit.type && x.tmdbId === edit.tmdbId ? d.item : x
        )
      );
      setEdit(null);
    } catch {
      setErroAcao(t("Não foi possível guardar a entrada."));
    } finally {
      setSaving(false);
    }
  }

  async function remove(it) {
    setErroAcao(null);
    try {
      await api.progressRemove(it.type, it.tmdbId);
      setItems((prev) => prev.filter((x) => !(x.type === it.type && x.tmdbId === it.tmdbId)));
    } catch {
      setErroAcao(t("Não foi possível remover a entrada."));
    }
  }

  if (loading) return <LoadingStatus>{t("A carregar o diário")}</LoadingStatus>;

  if (erro) return (
    <div className="diary-vazio">
      <p role="status">{t("Não foi possível carregar o diário.")}</p>
      <button type="button" className="btn ghost" onClick={tentar}>{t("Tentar de novo")}</button>
    </div>
  );

  const locale = t.idioma === "en" ? "en-GB" : "pt-PT";
  const entradas = entradasDiario(items);
  const anos = [...new Set(entradas.flatMap(({ data }) => data ? [String(data.getFullYear())] : []))];
  const anoAtivo = anos.includes(ano) ? ano : "";
  const grupos = agruparDiario(entradas.filter(({ evento, data, item }) => {
    if (anoAtivo && String(data?.getFullYear()) !== anoAtivo) return false;
    if (filter === "a-ver") return item.status === "watching";
    return filter === "all" || evento === filter;
  }));

  return (
    <section className="diary" aria-label={t("Diário")}>
      {items.length > 0 && (
        <div className="diary-filtros">
          <div className="lib-filters" role="group" aria-label={t("Filtrar entradas")}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`tf-chip ${filter === f.id ? "active" : ""}`}
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {t(f.label)}
              </button>
            ))}
          </div>
          {anos.length > 0 && (
            <select aria-label={t("Filtrar por ano")} value={anoAtivo} onChange={(e) => setAno(e.target.value)}>
              <option value="">{t("Todos os anos")}</option>
              {anos.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
            </select>
          )}
        </div>
      )}
      {!edit && erroAcao && <p className="error" role="alert">{erroAcao}</p>}
      {grupos.length === 0 && (
        <p className="diary-vazio">{items.length ? t("Sem entradas com estes filtros.") : t("Ainda não tens entradas no diário.")}</p>
      )}
      {grupos.map((grupo) => (
        <section key={grupo.mes} className="diary-mes">
          <h3>{grupo.data ? grupo.data.toLocaleDateString(locale, { month: "long", year: "numeric" }) : t("Sem data de visionamento")}</h3>
          <ul className="diary-list">
            {grupo.entradas.map(({ item: it, data, evento }, index) => {
              const episodio = pos(it, t);
              const biblioteca = lib?.getEntry(it.type, it.tmdbId);
              const nota = biblioteca?.score;
              const titulo = it.title || biblioteca?.title || t("Sem título");
              const registo = evento === "inicio" ? t("Começou") : evento === "fim"
                ? (it.type === "movie" ? t("Visto") : t("Terminado"))
                : t("A ver");
              return (
                <li key={`${it.type}-${it.tmdbId}-${evento}`} className="diary-row">
                  {data ? (
                    <time className="diary-dia" dateTime={data.toISOString()}>
                      <span className="diary-data-completa">{data.toLocaleDateString(locale, { dateStyle: "long" })}</span>
                      {data.toDateString() !== grupo.entradas[index - 1]?.data?.toDateString() && (
                        <span aria-hidden="true">{data.getDate()}</span>
                      )}
                    </time>
                  ) : <span className="diary-dia" aria-hidden="true">–</span>}
                  <LinkFicha to={resumeLink(it)} className="diary-main">
                    <div className="diary-poster" aria-hidden="true">
                      <ImagemCapa path={it.poster} alternativo={biblioteca?.poster} sizes="48px" fallback={titulo.trim().slice(0, 1)} />
                    </div>
                    <div className="diary-info">
                      <h4 className="diary-title">{titulo}</h4>
                      <div className="diary-dates">
                        <span>{registo}</span>
                        {episodio && evento !== "inicio" && <span>{episodio}</span>}
                        {nota != null && <span className="diary-nota">{nota}/100</span>}
                      </div>
                    </div>
                  </LinkFicha>
                  {(evento !== "inicio" || it.status !== "finished") && (
                    <div className="diary-actions">
                      <button type="button" className="diary-btn" onClick={() => openEdit(it)} aria-label={t("Editar")} title={t("Editar")}>✎</button>
                      <button type="button" className="diary-btn" onClick={() => remove(it)} aria-label={t("Remover")} title={t("Remover")}>×</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {edit && form && (
        <div className="modal-overlay" onClick={() => setEdit(null)}>
          <div
            ref={editRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="diary-edit-titulo"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="diary-edit-titulo">{t("Editar —")} {edit.title}</h3>
              <button
                type="button"
                className="modal-close"
                aria-label={t("Fechar")}
                onClick={() => setEdit(null)}
              >
                ✕
              </button>
            </div>
            <div className="diary-form">
              <Field label={t("Estado")}>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="watching">{t("A ver")}</option>
                  <option value="finished">{edit.type === "movie" ? t("Visto") : t("Terminado")}</option>
                </select>
              </Field>
              {edit.type !== "movie" && (
                <Field label={t("Começou")}>
                  <input
                    type="date"
                    value={form.started}
                    onChange={(e) => setForm({ ...form, started: e.target.value })}
                  />
                </Field>
              )}
              <Field label={edit.type === "movie" ? t("Visto em") : t("Acabou")}>
                <input
                  type="date"
                  value={form.finished}
                  onChange={(e) => {
                    const finished = e.target.value;
                    setForm({ ...form, finished, status: edit.type === "movie" && finished ? "finished" : form.status });
                  }}
                />
              </Field>
              {edit.type !== "movie" && (
                <div className="diary-form-row">
                  {edit.type === "tv" && (
                    <Field label={t("Temporada")}>
                      <input
                        type="number"
                        min="1"
                        value={form.season}
                        onChange={(e) => setForm({ ...form, season: e.target.value })}
                      />
                    </Field>
                  )}
                  <Field label={t("Episódio")}>
                    <input
                      type="number"
                      min="1"
                      value={form.episode}
                      onChange={(e) => setForm({ ...form, episode: e.target.value })}
                    />
                  </Field>
                </div>
              )}
            </div>
            {erroAcao && <p className="error" role="alert">{erroAcao}</p>}
            <div className="modal-actions">
              <button className="modal-btn ghost" onClick={() => setEdit(null)}>
                {t("Cancelar")}
              </button>
              <button className="modal-btn" onClick={saveEdit} disabled={saving}>
                {saving ? t("A guardar...") : t("Guardar")}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
