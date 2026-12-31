import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import NavBiblioteca from "../components/NavBiblioteca.jsx";
import { api, imageUrl } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import Field from "../components/Field.jsx";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "../components/useFocoDialogo.js";

const FILTERS = [
  { id: "all", label: "Tudo" },
  { id: "watching", label: "A ver" },
  { id: "finished", label: "Terminados" },
];

function fmt(iso) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("pt-PT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

const isoToInput = (iso) => (iso ? iso.slice(0, 10) : "");
const inputToIso = (v) => (v ? new Date(v + "T12:00:00").toISOString() : null);

function resumeLink(it) {
  const q = new URLSearchParams();
  if (it.season != null) q.set("s", it.season);
  if (it.episode != null) q.set("e", it.episode);
  const qs = q.toString();
  return `/details/${it.type}/${it.tmdbId}${qs ? `?${qs}` : ""}`;
}

function pos(it, t) {
  if (it.type === "movie") return null;
  if (it.season != null) return t("T{s} · E{e}", { s: it.season, e: it.episode });
  return t("Ep. {n}", { n: it.episode });
}

export default function Diary() {
  const t = useT();
  const { user, ready } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [edit, setEdit] = useState(null); // item em edicao
  const [form, setForm] = useState(null); // { status, started, finished, season, episode }
  const [saving, setSaving] = useState(false);
  const editRef = useRef(null);
  useFocoDialogo(Boolean(edit), editRef, () => setEdit(null));

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    api
      .progress()
      .then((d) => setItems(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  function openEdit(it) {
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
    const patch = {
      type: edit.type,
      tmdbId: edit.tmdbId,
      status: form.status,
      startedAt: inputToIso(form.started),
      finishedAt: inputToIso(form.finished),
    };
    if (edit.type !== "movie") {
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
      /* ignora */
    } finally {
      setSaving(false);
    }
  }

  async function remove(it) {
    setItems((prev) => prev.filter((x) => !(x.type === it.type && x.tmdbId === it.tmdbId)));
    api.progressRemove(it.type, it.tmdbId).catch(() => {});
  }

  if (ready && !user)
    return (
      <p className="status muted">
        <Link to="/login">{t("Entra")}</Link> {t("para veres o teu diário.")}
      </p>
    );
  if (loading) return <LoadingStatus>{t("A carregar o diário")}</LoadingStatus>;

  const shown = filter === "all" ? items : items.filter((i) => i.status === filter);

  return (
    <div className="sub-page">
      <NavBiblioteca />
      <div className="lib-header">
        <h2 className="row-title">{t("Diário")}</h2>
        <div className="lib-toolbar">
          <div className="lib-filters">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                className={`tf-chip ${filter === f.id ? "active" : ""}`}
                onClick={() => setFilter(f.id)}
              >
                {t(f.label)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!shown.length ? (
        <p className="muted">
          Ainda não ha nada no diário. Abre um filme/série e começa a ver.
        </p>
      ) : (
        <div className="diary-list">
          {shown.map((it) => (
            <div key={`${it.type}-${it.tmdbId}`} className="diary-row">
              <Link to={resumeLink(it)} className="diary-main">
                <div className="diary-poster">
                  {imageUrl(it.poster, "w154") ? (
                    <img src={imageUrl(it.poster, "w154")} alt={it.title} loading="lazy" />
                  ) : (
                    <div className="card-noposter">{it.title}</div>
                  )}
                </div>
                <div className="diary-info">
                  <h3 className="diary-title">
                    {it.title}
                    {pos(it) && <span className="diary-pos"> · {pos(it)}</span>}
                  </h3>
                  <div className="diary-dates">
                    {fmt(it.startedAt) && (
                      <span>{t("Começou: {data}", { data: fmt(it.startedAt) })}</span>
                    )}
                    {it.status === "finished" ? (
                      <span>Acabou: {fmt(it.finishedAt) || t("data não disponível")}</span>
                    ) : (
                      <span className="diary-watching">{t("A ver")}</span>
                    )}
                  </div>
                </div>
              </Link>
              <div className="diary-actions">
                <button
                  type="button"
                  className="diary-btn"
                  onClick={() => openEdit(it)}
                  title={t("Editar")}
                  aria-label={t("Editar")}
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="diary-btn"
                  onClick={() => remove(it)}
                  title={t("Remover")}
                  aria-label={t("Remover")}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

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
                  <option value="finished">{t("Terminado")}</option>
                </select>
              </Field>
              <Field label={t("Começou")}>
                <input
                  type="date"
                  value={form.started}
                  onChange={(e) => setForm({ ...form, started: e.target.value })}
                />
              </Field>
              <Field label={t("Acabou")}>
                <input
                  type="date"
                  value={form.finished}
                  onChange={(e) => setForm({ ...form, finished: e.target.value })}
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
    </div>
  );
}
