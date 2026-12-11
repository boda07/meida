// Sessoes de reproducao nativa: quanto tempo a fonte demorou a arrancar e
// quantas vezes travou.
//
// PORQUE SO' O PLAYER NATIVO: nas fontes em iframe o video corre noutro site e
// nao ha' eventos para medir. Inventar uma sessao ai seria mentir na tabela que
// existe para dizer a verdade sobre as fontes.
//
// O que se guarda e' uma linha por sessao, nao um evento por segundo: o player
// manda tudo no fim (ou quando a fonte muda). Uma linha por sessao chega para a
// mediana e para a media de travagens.
import { db } from "../db/index.js";
import { now } from "./util.js";

const FONTE_MAX = 80;
const ARRANQUE_MAX_MS = 10 * 60 * 1000; // 10 min: acima disto e' erro, nao arranque
const TRAVAGENS_MAX = 1000;

/**
 * Valida e grava uma sessao. Devolve false quando os dados nao servem — o
 * chamador responde 400 em vez de guardar lixo.
 */
export function recordPlaySession(e) {
  const type = String(e.type || "");
  if (!["movie", "tv", "anime"].includes(type)) return false;
  const tmdbId = Number(e.tmdbId);
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) return false;
  const source = String(e.source || "").trim();
  if (!source || source.length > FONTE_MAX) return false;

  const season = e.season == null ? 0 : Number(e.season);
  const episode = e.episode == null ? 0 : Number(e.episode);
  if (!Number.isFinite(season) || !Number.isFinite(episode)) return false;

  let startMs = null;
  if (e.startMs != null) {
    const n = Number(e.startMs);
    if (!Number.isFinite(n) || n < 0 || n > ARRANQUE_MAX_MS) return false;
    startMs = Math.round(n);
  }

  const stallsBruto = e.stalls == null ? 0 : Number(e.stalls);
  if (!Number.isFinite(stallsBruto) || stallsBruto < 0) return false;
  const stalls = Math.min(TRAVAGENS_MAX, Math.round(stallsBruto));

  db.prepare(
    `INSERT INTO play_sessions
       (user_id, media_type, external_id, season, episode, source,
        start_ms, stalls, completed, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    e.userId,
    type,
    Math.floor(tmdbId),
    Math.floor(season),
    Math.floor(episode),
    source,
    startMs,
    stalls,
    e.completed ? 1 : 0,
    now()
  );
  return true;
}

function mediana(valores) {
  if (!valores.length) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2
    ? ordenados[meio]
    : Math.round((ordenados[meio - 1] + ordenados[meio]) / 2);
}

/**
 * Agrega as sessoes dos ultimos `dias` por fonte.
 *
 * A mediana (p50) e' calculada em JS porque o SQLite nao tem uma funcao de
 * mediana. O limite de linhas evita que uma conta com anos de historico faca
 * esta consulta crescer sem fim; 2000 sessoes sao muito mais do que o
 * necessario para saber se uma fonte e' lenta.
 *
 * Devolve sempre um array (vazio quando ainda nao ha' sessoes).
 */
export function sourceHealth(userId, { dias = 90, limite = 2000 } = {}) {
  const desde = new Date(Date.now() - Math.max(1, dias) * 86400000).toISOString();
  const n = Math.min(5000, Math.max(1, Math.trunc(Number(limite)) || 2000));
  const rows = db
    .prepare(
      `SELECT source, start_ms, stalls, completed
         FROM play_sessions
        WHERE user_id = ? AND created_at >= ?
        ORDER BY created_at DESC
        LIMIT ?`
    )
    .all(userId, desde, n);

  const porFonte = new Map();
  for (const r of rows) {
    const atual = porFonte.get(r.source) || {
      fonte: r.source,
      sessoes: 0,
      arranques: [],
      travagens: 0,
      completas: 0,
    };
    atual.sessoes++;
    if (r.start_ms != null) atual.arranques.push(r.start_ms);
    atual.travagens += r.stalls;
    if (r.completed) atual.completas++;
    porFonte.set(r.source, atual);
  }

  return [...porFonte.values()]
    .map((f) => ({
      fonte: f.fonte,
      sessoes: f.sessoes,
      arranqueP50: mediana(f.arranques),
      travagensPorSessao:
        f.sessoes > 0 ? Math.round((f.travagens / f.sessoes) * 10) / 10 : 0,
      conclusao: f.sessoes > 0 ? Math.round((f.completas / f.sessoes) * 100) : 0,
    }))
    .sort((a, b) => b.sessoes - a.sessoes);
}
