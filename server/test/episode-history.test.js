// Testes do historico por episodio (migracao 14).
//
// O bug que isto impede: o `progress` tem uma linha por titulo. Acabar o
// episodio 12 avanca a linha para o 13, e a data do 12 deixa de existir. Estes
// testes provam que o 12 fica guardado, que rever o mesmo episodio nao duplica
// e que um filme/serie sem numero de episodio nao entra no historico.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Base isolada: tem de estar definida ANTES do import do store, porque a base
// e' aberta quando o modulo e' avaliado.
process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-episodios-"));

// Fechar o SQLite antes de apagar: no Windows um ficheiro aberto da' EPERM e a
// pasta ficava em %TEMP%.
after(async () => {
  try {
    const { closeDb } = await import("../src/db/index.js");
    closeDb();
  } catch {
    /* sem base aberta */
  }
  try {
    rmSync(process.env.DB_DIR, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  } catch {
    /* ja foi */
  }
});

const store = await import("../src/store.js");
const { db } = await import("../src/db/index.js");
const { MIGRATIONS } = await import("../src/db/schema.js");

const novo = (nome) => store.createUser(nome, "h").id;

test("a migracao 14 cria a tabela e o indice unico", () => {
  const m = MIGRATIONS.find((x) => x.version === 14);
  assert.ok(m, "nao ha migracao 14");

  const cols = db.prepare("PRAGMA table_info(episode_history)").all().map((c) => c.name);
  for (const c of [
    "user_id",
    "media_type",
    "external_id",
    "title",
    "poster",
    "season",
    "episode",
    "watched_at",
    "duration",
    "created_at",
  ]) {
    assert.ok(cols.includes(c), "falta a coluna " + c + " — tem: " + cols.join(","));
  }

  const indices = db.prepare("PRAGMA index_list(episode_history)").all();
  assert.ok(
    indices.some((i) => i.unique === 1),
    "falta o indice unico por episodio"
  );
});

test("acabar o episodio 12 guarda o 12 quando o progresso avanca para o 13", () => {
  const u = novo("hist_12");
  store.setProgressPosition(u, "tv", 501, {
    position: 600,
    duration: 1440,
    season: 1,
    episode: 12,
  });
  store.finishProgress({
    userId: u,
    type: "tv",
    tmdbId: 501,
    title: "Serie do 12",
    season: 1,
    episode: 12,
    nextSeason: 1,
    nextEpisode: 13,
  });

  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 1, "o historico tem de ter o episodio 12");
  assert.equal(h[0].season, 1);
  assert.equal(h[0].episode, 12, "guardou o episodio seguinte em vez do que acabou");
  assert.equal(h[0].duration, 1440, "a duracao do episodio nao foi guardada");

  const p = store.getProgress(u, "tv", 501);
  assert.equal(p.episode, 13, "o progresso continua a avancar");
  assert.equal(p.duration, null, "a duracao do 12 passou para o 13");
});

test("o episodio 12 nao perde a data quando se acaba o 13", () => {
  const u = novo("hist_data");
  const e12 = "2026-01-05T21:30:00.000Z";

  store.recordActivity({
    userId: u,
    type: "tv",
    tmdbId: 502,
    title: "Serie com duas datas",
    season: 2,
    episode: 12,
    kind: "episode",
    watchedAt: e12,
  });
  store.finishProgress({
    userId: u,
    type: "tv",
    tmdbId: 502,
    title: "Serie com duas datas",
    season: 2,
    episode: 13,
    nextSeason: null,
    nextEpisode: null,
  });

  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 2, "faltou um dos dois episodios");
  const do12 = h.find((x) => x.episode === 12);
  assert.ok(do12, "o episodio 12 desapareceu quando o progresso avancou");
  assert.equal(do12.watchedAt, e12, "a data do 12 foi reescrita");
  assert.ok(h.some((x) => x.episode === 13));
});

test("rever o mesmo episodio atualiza a data e nao duplica", () => {
  const u = novo("hist_rever");
  const base = {
    userId: u,
    type: "tv",
    tmdbId: 503,
    title: "Serie revista",
    season: 1,
    episode: 4,
    kind: "episode",
  };
  const primeira = "2026-02-01T20:00:00.000Z";
  const segunda = "2026-02-02T21:00:00.000Z";
  store.recordActivity({ ...base, watchedAt: primeira });
  store.recordActivity({ ...base, watchedAt: segunda });

  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 1, "o mesmo episodio duplicou");
  assert.equal(h[0].watchedAt, segunda);
});

test("uma entrada do diario terminada grava o episodio com a data dela", () => {
  const u = novo("hist_diario");
  const fim = "2025-11-20T12:00:00.000Z";
  store.updateProgress(u, "tv", 507, {
    title: "Serie do diario",
    status: "finished",
    season: 3,
    episode: 8,
    startedAt: "2025-11-01T12:00:00.000Z",
    finishedAt: fim,
  });

  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 1, "o diario nao gravou o episodio");
  assert.equal(h[0].season, 3);
  assert.equal(h[0].episode, 8);
  assert.equal(h[0].watchedAt, fim, "usou a data de agora em vez da data do diario");
  assert.equal(h[0].duration, null);
});

test("o diario so' grava o historico quando fica terminado e tem episodio", () => {
  const u = novo("hist_diario_estado");
  store.updateProgress(u, "tv", 508, {
    status: "watching",
    season: 1,
    episode: 2,
    finishedAt: "2025-10-01T12:00:00.000Z",
  });
  assert.equal(store.listEpisodeHistory(u).length, 0, "uma entrada a ver entrou no historico");

  store.updateProgress(u, "tv", 509, {
    status: "finished",
    season: 1,
    episode: null,
    finishedAt: "2025-10-02T12:00:00.000Z",
  });
  assert.equal(store.listEpisodeHistory(u).length, 0, "uma serie sem episodio entrou no historico");
});

test("gravar o diario no mesmo dia mantem a hora exata do historico", () => {
  const u = novo("hist_diario_hora");
  // Entrada ja' terminada, como se viesse do player: o progresso tem o dia e o
  // historico tem a hora exata.
  store.importProgress({
    userId: u,
    type: "tv",
    tmdbId: 511,
    title: "Serie com hora",
    season: 1,
    episode: 4,
    status: "finished",
    finishedAt: "2026-05-10T12:00:00.000Z",
  });
  store.recordEpisodeHistory({
    userId: u,
    type: "tv",
    tmdbId: 511,
    title: "Serie com hora",
    season: 1,
    episode: 4,
    watchedAt: "2026-05-10T21:30:00.000Z",
  });

  // O formulario so' tem o dia; grava-o ao meio-dia. Como o dia nao mudou, o
  // historico nao pode ser reescrito para 12:00.
  store.updateProgress(u, "tv", 511, {
    status: "finished",
    season: 1,
    episode: 4,
    finishedAt: "2026-05-10T12:00:00.000Z",
  });

  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 1, "a gravacao no mesmo dia duplicou a linha");
  assert.equal(
    h[0].watchedAt,
    "2026-05-10T21:30:00.000Z",
    "a hora exata do player foi substituida pela do diario"
  );
});

test("editar a data de fim do diario atualiza o historico, sem duplicar", () => {
  const u = novo("hist_diario_data");
  const base = { status: "finished", season: 1, episode: 3 };
  store.updateProgress(u, "tv", 510, {
    ...base,
    finishedAt: "2025-09-01T12:00:00.000Z",
  });
  store.updateProgress(u, "tv", 510, {
    ...base,
    finishedAt: "2025-09-02T12:00:00.000Z",
  });

  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 1, "a segunda edicao duplicou o episodio");
  assert.equal(h[0].watchedAt, "2025-09-02T12:00:00.000Z");
});

test("filmes e series sem numero de episodio nao entram", () => {
  const u = novo("hist_sem_ep");
  store.finishProgress({ userId: u, type: "movie", tmdbId: 504, title: "Filme" });
  store.finishProgress({ userId: u, type: "tv", tmdbId: 505, title: "Serie inteira" });
  assert.equal(store.listEpisodeHistory(u).length, 0);
});

test("anime sem temporada guarda o episodio com a temporada vazia", () => {
  const u = novo("hist_anime");
  store.finishProgress({
    userId: u,
    type: "anime",
    tmdbId: 506,
    title: "Anime",
    season: null,
    episode: 12,
    nextSeason: null,
    nextEpisode: null,
  });
  const h = store.listEpisodeHistory(u);
  assert.equal(h.length, 1);
  assert.equal(h[0].season, null, "a temporada 0 nao pode aparecer como temporada real");
  assert.equal(h[0].episode, 12);
});

test("a migracao 14 preenche o historico a partir do feed", () => {
  const mem = new DatabaseSync(":memory:");
  mem.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY);
    CREATE TABLE activity (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL,
      media_type  TEXT    NOT NULL,
      external_id INTEGER NOT NULL,
      title       TEXT,
      poster      TEXT,
      season      INTEGER NOT NULL DEFAULT 0,
      episode     INTEGER NOT NULL DEFAULT 0,
      kind        TEXT    NOT NULL,
      watched_at  TEXT    NOT NULL,
      created_at  TEXT    NOT NULL
    );
    INSERT INTO users (id) VALUES (1);
  `);
  const ins = mem.prepare(
    `INSERT INTO activity
       (user_id, media_type, external_id, title, poster, season, episode,
        kind, watched_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  ins.run(1, "tv", 900, "Serie", null, 1, 12, "episode", "2026-03-01T20:00:00.000Z", "2026-03-01T20:00:00.000Z");
  ins.run(1, "movie", 901, "Filme", null, 0, 0, "movie", "2026-03-02T20:00:00.000Z", "2026-03-02T20:00:00.000Z");
  ins.run(1, "tv", 902, "Serie sem episodio", null, 0, 0, "series", "2026-03-03T20:00:00.000Z", "2026-03-03T20:00:00.000Z");

  MIGRATIONS.find((x) => x.version === 14).up(mem);

  const rows = mem.prepare("SELECT * FROM episode_history").all();
  assert.equal(rows.length, 1, "entrou um filme ou uma serie sem episodio");
  assert.equal(rows[0].episode, 12);
  assert.equal(rows[0].season, 1);
  assert.equal(rows[0].watched_at, "2026-03-01T20:00:00.000Z");
  assert.equal(rows[0].duration, null, "a duracao antiga nao existe e nao pode ser inventada");
  mem.close();
});
