// Progresso / diário e o feed de atividade.
//
// O progresso guarda o estado ACTUAL de um título; a `activity` guarda o que
// ACABOU (ver a nota em `recordActivity`) e o `episode_history` guarda o mesmo
// episódio para as estatísticas. São perguntas diferentes, e é por isso que o
// feed e os gráficos não leem a `progress`.
import { db, tx } from "../db/index.js";
import { now } from "./util.js";
import { dayOf } from "../services/dias.js";

function toApiProgress(r) {
  return {
    type: r.media_type,
    tmdbId: r.external_id,
    title: r.title ?? null,
    poster: r.poster ?? null,
    season: r.season ?? null,
    episode: r.episode ?? null,
    position: r.position ?? null, // segundos a meio (para retomar)
    duration: r.duration ?? null, // duracao total em segundos
    provider: r.provider ?? null, // fonte (provider) que o user usava
    startedAt: r.started_at ?? null,
    finishedAt: r.finished_at ?? null,
    status: r.status ?? "watching",
    // Tempo visto acumulado. 0 nos progressos que ja existiam antes da migracao
    // 6 — a UI esconde a figura quando o total e' 0, em vez de mostrar "0 horas".
    secondsWatched: r.seconds_watched ?? 0,
    updatedAt: r.updated_at,
  };
}

export function listProgress(userId) {
  return db
    .prepare(`
      SELECT p.*, COALESCE(NULLIF(p.title, ''), l.title) AS titulo_diario,
        COALESCE(NULLIF(p.poster, ''), l.poster) AS cartaz_diario
      FROM progress p LEFT JOIN library l
        ON l.user_id = p.user_id AND l.media_type = p.media_type AND l.external_id = p.external_id
      WHERE p.user_id = ? ORDER BY p.updated_at DESC
    `)
    .all(userId)
    .map((r) => toApiProgress({ ...r, title: r.titulo_diario, poster: r.cartaz_diario }));
}

/* ===== Atividade (feed) ===== */

// O `kind` diz a frase que a interface mostra. Um filme de anime (type
// "anime", sem episodio) e' um FILME, nao um episodio 0; uma serie sem numero
// de episodio e' uma serie, nao um filme. So' ha tres frases, e a decisao tem de
// ser a mesma na migracao (ver db/schema.js, migracao 10) e no codigo novo.
function tipoDeAtividade(type, season, episode) {
  if (type === "movie") return "movie";
  if (season != null || episode != null) return "episode";
  return type === "anime" ? "movie" : "series";
}

/**
 * Um titulo marcado como visto na biblioteca conta como FILME para o feed?
 *
 * `movie` e' trivial. O caso dificil e' o anime: na biblioteca o `type` e'
 * "anime" tanto para um filme como para uma serie (o id e' o do MAL), e o
 * cliente e' o unico que sabe qual e' — manda `isMovie` (as listas de filmes
 * de anime levam a marca). Sem isto, um filme de anime visto pela grelha
 * ficava de fora, porque o servidor ve "anime" e nao pode adivinhar.
 */
export function eFilme(type, isMovie) {
  if (type === "movie") return true;
  return type === "anime" && isMovie === true;
}

function toApiActivity(r) {
  return {
    id: r.id,
    user: {
      id: r.user_id,
      username: r.username ?? null,
      avatar: r.avatar ?? null,
    },
    type: r.media_type,
    tmdbId: r.external_id,
    title: r.title ?? null,
    poster: r.poster ?? null,
    // 0 e' o "nao se aplica" do indice unico (ver db/schema.js, migracao 10).
    season: r.season || null,
    episode: r.episode || null,
    kind: r.kind,
    watchedAt: r.watched_at,
  };
}

/**
 * Guarda um episodio no historico privado.
 *
 * O `progress` so' tem uma linha por titulo, por isso a data do episodio 12
 * desaparece quando ele avanca para o 13. Esta tabela fica com uma linha por
 * episodio (rever o mesmo episodio atualiza a data) e com a duracao, que e' o
 * que permite calcular episodios por mes, hora do dia e o plano de maratona.
 *
 * `season = 0` e' "nao se aplica" (anime sem temporada), como no `activity`.
 */
export function recordEpisodeHistory(e) {
  if (e.episode == null) return false;
  const episodio = Number(e.episode);
  const temporada = e.season == null ? 0 : Number(e.season);
  if (!Number.isFinite(episodio) || !Number.isFinite(temporada)) return false;
  const quando = e.watchedAt || now();
  const duracao =
    e.duration == null || !Number.isFinite(Number(e.duration))
      ? null
      : Math.max(0, Math.floor(Number(e.duration)));
  db.prepare(
    `INSERT INTO episode_history
       (user_id, media_type, external_id, title, poster, season, episode,
        watched_at, duration, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, media_type, external_id, season, episode) DO UPDATE SET
       title      = COALESCE(excluded.title, episode_history.title),
       poster     = COALESCE(excluded.poster, episode_history.poster),
       watched_at = excluded.watched_at,
       duration   = COALESCE(excluded.duration, episode_history.duration)`
  ).run(
    e.userId,
    e.type,
    Number(e.tmdbId),
    e.title ?? null,
    e.poster ?? null,
    temporada,
    episodio,
    quando,
    duracao,
    quando
  );
  return true;
}

function toApiEpisodeHistory(r) {
  return {
    id: r.id,
    type: r.media_type,
    tmdbId: r.external_id,
    title: r.title ?? null,
    poster: r.poster ?? null,
    // 0 e' o "nao se aplica" da temporada; a interface ve null, como no feed.
    season: r.season || null,
    episode: r.episode,
    watchedAt: r.watched_at,
    duration: r.duration ?? null,
  };
}

/** Historico privado de episodios, do mais recente para o mais antigo. */
export function listEpisodeHistory(userId, { limit = 1000 } = {}) {
  const n = Math.min(5000, Math.max(1, Math.trunc(Number(limit)) || 1000));
  return db
    .prepare(
      `SELECT * FROM episode_history
       WHERE user_id = ?
       ORDER BY watched_at DESC, id DESC
       LIMIT ?`
    )
    .all(userId, n)
    .map(toApiEpisodeHistory);
}

/**
 * Resumo do historico: totais e os ultimos meses.
 *
 * O mes e' o do CALENDARIO LOCAL de quem pede, e nao o de UTC. Um episodio
 * visto as 22:00 do dia 31 em Portugal cai em UTC no dia 1 do mes seguinte; o
 * resumo diria "dezembro: 0, janeiro: 1" a quem o viu em dezembro. `dayOf` ja'
 * resolve isso para o heatmap e recebe o fuso do pedido.
 *
 * `comDuracao` diz quantas linhas tem duracao. A duracao so' passou a ser
 * gravada com o player novo; as antigas ficam NULL e o total e' menor do que a
 * verdade. A interface tem de dizer isso em vez de apresentar o numero como
 * completo.
 */
export function historySummary(userId, tz, { meses = 12 } = {}) {
  const linhas = db
    .prepare(
      `SELECT media_type, external_id, title, poster, watched_at, duration
         FROM episode_history WHERE user_id = ?`
    )
    .all(userId);
  const porMes = new Map();
  // Uma linha por titulo, para responder "quanto tempo foi para esta serie?"
  // sem o cliente ter de somar 1000 episodios outra vez.
  const porTitulo = new Map();
  let totalSegundos = 0;
  let comDuracao = 0;
  for (const r of linhas) {
    const dia = dayOf(r.watched_at, tz);
    if (!dia) continue;
    const mes = String(dia).slice(0, 7);
    const atual = porMes.get(mes) || { mes, episodios: 0, segundos: 0 };
    atual.episodios++;

    const chave = `${r.media_type}:${r.external_id}`;
    const titulo = porTitulo.get(chave) || {
      type: r.media_type,
      tmdbId: r.external_id,
      title: null,
      poster: null,
      episodios: 0,
      segundos: 0,
      comDuracao: 0,
    };
    titulo.episodios++;
    titulo.title ??= r.title ?? null;
    titulo.poster ??= r.poster ?? null;

    if (r.duration != null && Number.isFinite(Number(r.duration))) {
      const seg = Number(r.duration);
      atual.segundos += seg;
      titulo.segundos += seg;
      titulo.comDuracao++;
      totalSegundos += seg;
      comDuracao++;
    }
    porMes.set(mes, atual);
    porTitulo.set(chave, titulo);
  }
  const todos = [...porMes.values()].sort((a, b) => (a.mes < b.mes ? 1 : -1));
  const titulos = [...porTitulo.values()].sort(
    (a, b) =>
      b.segundos - a.segundos ||
      String(a.title || "").localeCompare(String(b.title || ""))
  );
  return {
    meses: todos.slice(0, Math.max(1, Number(meses) || 12)),
    titulos,
    totalEpisodios: linhas.length,
    totalSegundos,
    comDuracao,
  };
}

/**
 * Posicao de um episodio (segundos), para retomar a meio.
 *
 * Vive numa tabela propria porque o `progress` so' guarda o episodio ATUAL.
 * Um episodio que ficou a meio e foi ultrapassado continua aqui.
 */
export function getEpisodePosition(userId, type, tmdbId, season, episode) {
  if (episode == null) return null;
  const r = db
    .prepare(
      `SELECT position, duration, updated_at FROM episode_progress
        WHERE user_id = ? AND media_type = ? AND external_id = ?
          AND season = ? AND episode = ?`
    )
    .get(userId, type, Number(tmdbId), season == null ? 0 : Number(season), Number(episode));
  if (!r) return null;
  return { position: r.position, duration: r.duration ?? null, updatedAt: r.updated_at };
}

// Uma leitura para a lista inteira. Uma revisita com posição própria tem
// precedência sobre a conclusão anterior do mesmo episódio.
export function listEpisodeProgress(userId, type, tmdbId, season) {
  const rows = db.prepare(
    `SELECT episode, duration, NULL AS position, 1 AS completed
       FROM episode_history
      WHERE user_id = ?1 AND media_type = ?2 AND external_id = ?3 AND season = ?4
      UNION ALL
     SELECT episode, duration, position, 0 AS completed
       FROM episode_progress
      WHERE user_id = ?1 AND media_type = ?2 AND external_id = ?3 AND season = ?4
      ORDER BY completed DESC`
  ).all({ 1: userId, 2: type, 3: tmdbId, 4: season });
  const byEpisode = new Map(rows.map((row) => [
    row.episode,
    { ...row, completed: Boolean(row.completed) },
  ]));
  return [...byEpisode.values()];
}

/** Grava/atualiza a posicao de um episodio. Devolve false se os dados nao servem. */
export function saveEpisodePosition(e) {
  if (e.episode == null) return false;
  const episode = Number(e.episode);
  const season = e.season == null ? 0 : Number(e.season);
  const position = Number(e.position);
  if (!Number.isFinite(episode) || !Number.isFinite(season) || !Number.isFinite(position)) {
    return false;
  }
  const duration =
    e.duration == null || !Number.isFinite(Number(e.duration))
      ? null
      : Math.max(0, Math.floor(Number(e.duration)));
  db.prepare(
    `INSERT INTO episode_progress
       (user_id, media_type, external_id, season, episode, position, duration, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, media_type, external_id, season, episode) DO UPDATE SET
       position   = excluded.position,
       duration   = COALESCE(excluded.duration, episode_progress.duration),
       updated_at = excluded.updated_at`
  ).run(
    e.userId,
    e.type,
    Number(e.tmdbId),
    season,
    episode,
    Math.max(0, Math.floor(position)),
    duration,
    now()
  );
  return true;
}

/** Esquece a posicao de um episodio. Usado no fim e ao apagar o titulo. */
export function clearEpisodePosition(userId, type, tmdbId, season, episode) {
  db.prepare(
    `DELETE FROM episode_progress
      WHERE user_id = ? AND media_type = ? AND external_id = ?
        AND season = ? AND episode = ?`
  ).run(userId, type, Number(tmdbId), season == null ? 0 : Number(season), Number(episode));
}

/**
 * Regista um episodio/filme concluido. Chamado no fim, ANTES de o progresso
 * avancar para o episodio seguinte.
 *
 * O `ON CONFLICT` e' o que impede o feed de encher com o mesmo episodio quando
 * a pessoa carrega duas vezes em "terminei": a segunda vez sobe a data, em vez
 * de criar outra linha.
 *
 * O historico privado nasce do mesmo evento. Se ficasse so' no feed, os
 * graficos dependeriam da parte social; assim os dois ficam sempre iguais.
 */
export function recordActivity(e) {
  const quando = e.watchedAt || now();
  const kind =
    e.kind === "episode" ? "episode" : e.kind === "series" ? "series" : "movie";
  db.prepare(
    `INSERT INTO activity
       (user_id, media_type, external_id, title, poster, season, episode,
        kind, watched_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, media_type, external_id, season, episode) DO UPDATE SET
       title      = COALESCE(excluded.title, activity.title),
       poster     = COALESCE(excluded.poster, activity.poster),
       kind       = excluded.kind,
       watched_at = excluded.watched_at`
  ).run(
    e.userId,
    e.type,
    Number(e.tmdbId),
    e.title ?? null,
    e.poster ?? null,
    e.season ?? 0,
    e.episode ?? 0,
    kind,
    quando,
    quando
  );
  if (kind === "episode") {
    recordEpisodeHistory({
      userId: e.userId,
      type: e.type,
      tmdbId: e.tmdbId,
      title: e.title,
      poster: e.poster,
      season: e.season,
      episode: e.episode,
      duration: e.duration,
      watchedAt: quando,
    });
  }
}

// Feed de quem o utilizador segue.
//
// A PROPRIA atividade NAO entra: o perfil e' o sitio dela, e a Home nao deve
// repetir o que a pessoa acabou de ver. (Antes vinha "o que segues + tu", e na
// Home a primeira coisa que se via era a nossa lista.)
//
// Privacidade: so entram perfis publicos. Seguir um perfil privado NAO da'
// acesso ao diario — a regra e' a mesma de `canViewProfile`: publico -> todos,
// privado -> so o dono.
export function listFeedActivity(viewerId, { limit = 20, offset = 0 } = {}) {
  const rows = db
    .prepare(
      `SELECT a.*, u.username, u.avatar
       FROM activity a
       JOIN users u ON u.id = a.user_id
       WHERE u.is_public = 1
         AND a.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)
       ORDER BY a.watched_at DESC, a.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(viewerId, limit + 1, offset);
  return {
    items: rows.slice(0, limit).map(toApiActivity),
    hasMore: rows.length > limit,
  };
}

export function listUserActivity(userId, { limit = 20, offset = 0 } = {}) {
  const rows = db
    .prepare(
      `SELECT a.*, u.username, u.avatar
       FROM activity a
       JOIN users u ON u.id = a.user_id
       WHERE a.user_id = ?
       ORDER BY a.watched_at DESC, a.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(userId, limit + 1, offset);
  return {
    items: rows.slice(0, limit).map(toApiActivity),
    hasMore: rows.length > limit,
  };
}

export function getProgress(userId, type, tmdbId) {
  const r = db
    .prepare("SELECT * FROM progress WHERE user_id = ? AND media_type = ? AND external_id = ?")
    .get(userId, type, tmdbId);
  return r ? toApiProgress(r) : null;
}

// Garante que a linha existe. Chamar dentro de uma transaccao.
function ensureProgressRow(userId, type, tmdbId) {
  db.prepare(
    `INSERT INTO progress (user_id, media_type, external_id, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, media_type, external_id) DO NOTHING`
  ).run(userId, type, tmdbId, now());
}

function readProgress(userId, type, tmdbId) {
  const r = db
    .prepare("SELECT * FROM progress WHERE user_id = ? AND media_type = ? AND external_id = ?")
    .get(userId, type, tmdbId);
  return toApiProgress(r);
}

// Monta um UPDATE com as colunas que o patch traz, saltando valores undefined.
// E' o que permite distinguir as tres situations:
//   campo ausente / undefined -> nao mexe
//   campo a null              -> limpa
//   campo com valor           -> escreve
function patchProgress(userId, type, tmdbId, patch) {
  const COLS = [
    ["title", "title"],
    ["poster", "poster"],
    ["provider", "provider"],
    ["season", "season"],
    ["episode", "episode"],
    ["position", "position"],
    ["duration", "duration"],
    ["startedAt", "started_at"],
    ["finishedAt", "finished_at"],
    ["status", "status"],
  ];
  const cols = [];
  const params = [];
  for (const [key, col] of COLS) {
    if (patch[key] !== undefined) {
      cols.push(`${col} = ?`);
      params.push(patch[key]);
    }
  }
  // O tempo visto e' um ACUMULO, por isso nao se escreve como as outras colunas:
  // `seconds_watched = seconds_watched + ?`. Escrever `seconds_watched = ?`
  // substituiria o total por um intervalo e o "tempo total" seria sempre o do
  // ultimo save.
  if (patch.secondsWatched !== undefined) {
    cols.push("seconds_watched = COALESCE(seconds_watched, 0) + ?");
    params.push(patch.secondsWatched);
  }
  if (!cols.length) return;
  cols.push("updated_at = ?");
  params.push(now(), userId, type, tmdbId);
  db.prepare(
    `UPDATE progress SET ${cols.join(", ")}
     WHERE user_id = ? AND media_type = ? AND external_id = ?`
  ).run(...params);
}

// Inicio: regista o arranque (so a 1a vez ou num recomeco) e a posicao atual.
// Ao mudar de episodio, limpa a posicao guardada (para nao retomar no meio do
// episodio anterior); se for o mesmo episodio, mantem-na (retoma a meio).
export function startProgress(e) {
  return tx(() => {
    // Garante a linha ANTES de ler: o ON CONFLICT DO NOTHING nao sobrescreve
    // nada, por isso o estado antigo (season/episode/position) fica intacto.
    ensureProgressRow(e.userId, e.type, e.tmdbId);
    const cur = readProgress(e.userId, e.type, e.tmdbId);
    const sameEpisode = cur.season === (e.season ?? null) && cur.episode === (e.episode ?? null);
    const startedAt = !cur.startedAt || cur.status === "finished" ? now() : cur.startedAt;

    patchProgress(e.userId, e.type, e.tmdbId, {
      title: e.title,
      poster: e.poster,
      provider: e.provider,
      season: e.season,
      episode: e.episode,
      // A posicao e a duracao so se mantem se continuamos no mesmo episodio.
      position: sameEpisode ? cur.position : null,
      duration: sameEpisode ? cur.duration : null,
      startedAt,
      finishedAt: null,
      status: "watching",
    });
    return readProgress(e.userId, e.type, e.tmdbId);
  });
}

// Fim: marca acabado. Para episodicos com proximo episodio, avanca a posicao e
// mantem "a ver" (para continuar no episodio seguinte).
export function finishProgress(e) {
  return tx(() => {
    ensureProgressRow(e.userId, e.type, e.tmdbId);
    const cur = readProgress(e.userId, e.type, e.tmdbId);
    // So o `nextEpisode` e' obrigatorio. A TEMPORADA e' opcional, porque no anime
    // os episodios sao globais (1..N) e nao ha temporada: o cliente manda
    // `nextSeason: null` e antes isto era tratado como "nao ha proximo", o que
    // marcava o anime como acabado ao fim de cada episodio e o tirava do
    // "continua a ver" (medido a 2026-10-06, no Dragon Ball).
    const hasNext = e.nextEpisode != null;
    // O feed regista o episodio que acabou AGORA, antes de o progresso apontar
    // para o seguinte. Os valores vem do `e` (o cliente diz o que acabou de
    // ver), mas manter isto antes do `patchProgress` deixa a ordem do codigo a
    // contar a mesma historia que a ordem dos factos: primeiro o que se viu,
    // depois o que fica por ver.
    // A duracao so' pertence a este episodio se a linha ainda aponta para ele.
    // Sem esta guarda, acabar o 13 sem o player ter gravado a duracao nova
    // levava a duracao do 12 para o historico do 13.
    const mesmaPosicao =
      cur.season === (e.season ?? null) && cur.episode === (e.episode ?? null);
    recordActivity({
      userId: e.userId,
      type: e.type,
      tmdbId: e.tmdbId,
      title: e.title ?? cur.title,
      poster: e.poster ?? cur.poster,
      season: e.season ?? null,
      episode: e.episode ?? null,
      kind: tipoDeAtividade(e.type, e.season, e.episode),
      duration: mesmaPosicao ? cur.duration : null,
    });
    patchProgress(e.userId, e.type, e.tmdbId, {
      title: e.title,
      poster: e.poster,
      startedAt: cur.startedAt ?? now(),
      finishedAt: now(),
      // `position: null` apaga a posicao a meio: o proximo episodio comeca do
      // principio, e o "continua a ver" deixa de mostrar uma barra quase cheia.
      position: null,
      // A duracao tambem e' do episodio que acabou. Se o progresso avancar, o
      // proximo episodio ainda nao tem duracao conhecida (a do 12 nao serve);
      // e se a linha nem apontava para ele, nao se sabe quanto durava.
      duration: hasNext ? null : mesmaPosicao ? cur.duration : null,
      season: hasNext ? e.nextSeason ?? cur.season ?? null : e.season,
      episode: hasNext ? e.nextEpisode : e.episode,
      status: hasNext ? "watching" : "finished",
    });
    // O episodio acabou: nao ha' nada para retomar nele. Sem isto, voltar ao 12
    // depois de o acabar abria a barra quase no fim.
    if (e.episode != null) {
      clearEpisodePosition(e.userId, e.type, e.tmdbId, e.season, e.episode);
    }
    return readProgress(e.userId, e.type, e.tmdbId);
  });
}

// Importa uma entrada do diario com datas explicitas (MAL / Letterboxd). Usa a
// data de fim (ou inicio) como updated_at para o diario ficar por ordem de visto.
export function importProgress(e) {
  return tx(() => {
    ensureProgressRow(e.userId, e.type, e.tmdbId);
    // startedAt/finishedAt so entram se vierem no import. Passar null limpa a
    // data (ex.: reimportar do MAL um fim sem dia exato corrige o dia 1 que
    // antes ficou inventado). O Letterboxd nunca passa startedAt: fica intacto.
    patchProgress(e.userId, e.type, e.tmdbId, {
      title: e.title,
      poster: e.poster,
      season: e.season,
      episode: e.episode,
      startedAt: e.startedAt,
      finishedAt: e.finishedAt,
      status: e.status || (e.finishedAt ? "finished" : "watching"),
    });
    db.prepare(
      `UPDATE progress SET updated_at = ?
       WHERE user_id = ? AND media_type = ? AND external_id = ?`
    ).run(e.finishedAt || e.startedAt || now(), e.userId, e.type, e.tmdbId);
    return readProgress(e.userId, e.type, e.tmdbId);
  });
}

// O dia de uma data ISO, sem hora. O diario envia a data ao meio-dia e o player
// grava a hora exata; para decidir se a data mudou, so' o dia interessa.
function diaDaData(iso) {
  return iso ? String(iso).slice(0, 10) : "";
}

// Edicao manual de uma entrada do diario (estado, datas, posicao).
//
// Uma entrada marcada como "terminada" tambem entra no historico privado. A
// data vem da PROPRIA entrada (`finishedAt`), nao do relogio: o formulario do
// diario pode gravar um dia antigo. Sem numero de episodio nao ha o que guardar
// (um filme ou uma serie marcada sem episodio fica de fora).
//
// **Se a entrada ja estava terminada e o dia nao mudou, nao se toca no
// historico.** O player pode ter gravado a hora exata; o formulario do diario
// so' tem o dia e gravaria o meio-dia por cima dela. So' se cria ou move a
// linha quando o estado passa a terminado ou o dia de fim muda.
export function updateProgress(userId, type, tmdbId, patch) {
  return tx(() => {
    ensureProgressRow(userId, type, tmdbId);
    const antes = readProgress(userId, type, tmdbId);
    patchProgress(userId, type, tmdbId, patch);
    const item = readProgress(userId, type, tmdbId);
    const ficouTerminado = antes.status !== "finished" && item.status === "finished";
    const mudouDia = diaDaData(item.finishedAt) !== diaDaData(antes.finishedAt);
    if (item.status === "finished" && item.episode != null && (ficouTerminado || mudouDia)) {
      const mesmaPosicao =
        antes.season === item.season && antes.episode === item.episode;
      recordEpisodeHistory({
        userId,
        type,
        tmdbId,
        title: item.title,
        poster: item.poster,
        season: item.season,
        episode: item.episode,
        watchedAt: item.finishedAt || now(),
        // Se o diario mudou o episodio, a duracao que estava na linha e' do
        // episodio anterior. Nao se copia para o novo.
        duration: mesmaPosicao ? item.duration : null,
      });
    }
    // Marcar como terminado no diario tambem fecha a retoma daquele episodio:
    // quem diz "acabei" nao quer voltar a meio por causa de um save antigo.
    if (item.status === "finished" && item.episode != null) {
      clearEpisodePosition(userId, type, tmdbId, item.season, item.episode);
    }
    return item;
  });
}

// Guarda a posicao atual (segundos) para retomar a meio. Cria a entrada se nao
// existir (ex.: utilizador saiu antes dos 5 min que o diario exige).
export function setProgressPosition(userId, type, tmdbId, { position, duration, season, episode, provider, title, poster }) {
  return tx(() => {
    ensureProgressRow(userId, type, tmdbId);
    const cur = readProgress(userId, type, tmdbId);
    patchProgress(userId, type, tmdbId, {
      title: typeof title === "string" && title.trim() ? title : undefined,
      poster: typeof poster === "string" && poster.trim() ? poster : undefined,
      season,
      episode,
      provider,
      // `position`/`duration` so mexem quando vem valor (como no JSON antigo,
      // onde um undefined nao apagava nada).
      position: position != null ? Math.max(0, Math.floor(position)) : undefined,
      duration: duration != null ? Math.floor(duration) : undefined,
      startedAt: cur.startedAt ?? now(),
      status: !cur.status || cur.status === "finished" ? "watching" : cur.status,
      // Quanto tempo viu desde a ultima gravacao (ver `avancoVisto`). VAZIO quando
      // nao da para afirmar nada — que e' o caso normal quando o player so grava a
      // cada 10-20 s e o utilizador recuou.
      secondsWatched: avancoVisto(cur, position),
    });
    // A posicao por episodio e' o que permite voltar ao 12 depois de passar ao
    // 13. E' gravada no mesmo pedido, sem trabalho extra para o player.
    if (episode != null) {
      saveEpisodePosition({
        userId,
        type,
        tmdbId,
        season,
        episode,
        position,
        duration,
      });
    }
    return readProgress(userId, type, tmdbId);
  });
}

/**
 * Quantos segundos a contar, dado o que se sabia antes e a posicao de agora.
 *
 * Regra, e o que ela deixa de fora esta' escrito de proposito:
 *
 *   - sem posicao anterior, ou sem `duration`: 0. Nao se sabe o intervalo entre
 *     duas gravacoes se nao se sabe onde estavam.
 *   - delta <= 0: 0. Voltar atras para ver de novo NAO conta. E' a decisao que
 *     evita contar a mesma cena tres vezes so' porque a pessoa saltou para tras.
 *   - delta > `TETO`: 0. Salto para a frente. Ninguem viu os 10 minutos que
 *     saltou, e somar o salto e' pior do que nao contar nada — distorca o total
 *     para cima todas as vezes que alguem usa a barra de procura.
 *   - delta normal: conta.
 *
 * O TETO e' a largura de um intervalo de gravacao com folga. O player grava a
 * cada 10-20 s, mas um `save` perdido ou um separador de rede atrasado pode
 * passar 30 s sem gravar nada, e nesse intervalo assiste-se legitimamente a mais
 * do que o tecto. Por isso o tecto e' bem acima do intervalo normal: e' preferivel
 * perder um intervalo de verdade a contar um salto.
 */
const TETO_AVANCO = 120; // segundos

function avancoVisto(cur, position) {
  if (position == null) return undefined;
  const nova = Math.max(0, Math.floor(position));
  // `cur.duration` e' o comprimento do episodio. Sem ele nao se sabe se um salto
  // de 400 s era para a frente (o resto) ou para tras (a rever).
  if (cur.position == null || !cur.duration) return 0;
  const delta = nova - cur.position;
  if (delta <= 0) return 0;
  if (delta > TETO_AVANCO) return 0;
  return delta;
}

export function deleteProgress(userId, type, tmdbId) {
  db.prepare(
    "DELETE FROM progress WHERE user_id = ? AND media_type = ? AND external_id = ?"
  ).run(userId, type, tmdbId);
  // As posicoes dos episodios morrem com o titulo. Sem isto, "remover do
  // continua a ver" deixava dezenas de linhas invisiveis para sempre.
  db.prepare(
    "DELETE FROM episode_progress WHERE user_id = ? AND media_type = ? AND external_id = ?"
  ).run(userId, type, tmdbId);
}
