// Testes do historico por episodio, da retoma por episodio e da saude das
// fontes.
//
// Todos com uma base temporaria: nunca tocar nos dados do servidor partilhado.
// A regra dos meses e' a que mais se engana — o mes de um episodio e' o mes
// LOCAL de quem o viu, e nao o de UTC — por isso o teste usa Sao Paulo (UTC-3)
// e um episodio a 1 de fevereiro as 00:30 UTC, que localmente ainda e' janeiro.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-history-"));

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
const { erro } = await import("../src/services/erros.js");
const { wrappedFor, resumirAno } = await import("../src/wrapped.js");

function novoUtilizador(nome) {
  return store.createUser(nome, "h").id;
}
test("Wrapped agrega géneros em dois idiomas uma vez por título", () => {
  const biblioteca = [["Ação", "Action"], ["Action"], [{ name: "Acção" }], ["Sci-Fi"], ["Ficção científica"]]
    .map((genres, tmdbId) => ({ type: "movie", watched: true, tmdbId, genres, watchedAt: "2026-03-01T10:00:00Z" }));
  const r = resumirAno({ biblioteca, episodios: [], filmes: [], ano: 2026, tz: "UTC" });
  assert.deepEqual(r.generos, [["Action", 3], ["Sci-Fi", 2]]);
});

test("Wrapped usa o ano local, deduplica filmes e só compara amigos elegíveis", () => {
  const userId = novoUtilizador("wrapped-teste");
  const amigoId = novoUtilizador("wrapped-amigo");
  const tz = "America/Sao_Paulo";
  const watchedAt = "2027-01-01T00:30:00Z";
  const { followUser, recordActivity, recordEpisodeHistory, upsertLibrarySafe } = store;
  for (const id of [userId, amigoId]) {
    for (let tmdbId = 1; tmdbId <= 5; tmdbId++) {
      const item = { userId: id, type: "movie", tmdbId, title: `Filme ${tmdbId}`, watchedAt };
      upsertLibrarySafe({ ...item, watched: true, score: 90, genres: ["Drama"] });
      recordActivity({ ...item, kind: "movie" });
    }
  }
  recordEpisodeHistory({ userId, type: "anime", tmdbId: 5, episode: 1, watchedAt, duration: 1200 });
  recordEpisodeHistory({ userId, type: "anime", tmdbId: 5, episode: 2, watchedAt: "2027-01-01T04:30:00Z" });
  followUser(userId, amigoId);
  assert.equal(wrappedFor(userId, 2026, tz).afinidade, null);
  followUser(amigoId, userId);
  const resumo = wrappedFor(userId, 2026, tz);
  assert.deepEqual(resumo.contagem, { filmes: 5, episodios: 1, series: 1, segundos: 1200, comDuracao: 1 });
  assert.equal(resumo.maratona.dia, "2026-12-31");
  assert.equal(resumo.topFilmes.length, 5);
  assert.deepEqual(resumo.generos, [["Drama", 5]]);
  assert.deepEqual(resumo.anos, [2027, 2026]);
  assert.equal(resumo.afinidade?.compared, 5);
  assert.equal(wrappedFor(userId, 2027, tz).contagem.episodios, 1);
  store.blockUser(amigoId, userId);
  assert.equal(wrappedFor(userId, 2026, tz).afinidade, null);
});

test("Wrapped usa a duração de um filme concluído no leitor", () => {
  const userId = novoUtilizador("wrapped-filme");
  const filme = { userId, type: "movie", tmdbId: 7 };
  store.startProgress(filme);
  store.setProgressPosition(userId, filme.type, filme.tmdbId, { position: 3100, duration: 3600 });
  const terminado = store.finishProgress(filme);
  const ano = Number(terminado.finishedAt.slice(0, 4));
  assert.deepEqual(wrappedFor(userId, ano, "UTC").contagem, {
    filmes: 1, episodios: 0, series: 0, segundos: 3600, comDuracao: 1,
  });
});

function resFalso() {
  const res = { statusCode: null, body: null };
  res.status = (c) => {
    res.statusCode = c;
    return res;
  };
  res.json = (b) => {
    res.body = b;
    return res;
  };
  return res;
}

test("progresso da temporada combina episódios vistos e posições da conta", () => {
  const userId = novoUtilizador("progresso-temporada");
  const otherUserId = novoUtilizador("progresso-outra-conta");
  const title = { userId, type: "tv", tmdbId: 938, season: 2 };
  store.finishProgress({ ...title, episode: 3, nextSeason: 2, nextEpisode: 4 });
  store.finishProgress({ ...title, episode: 4, nextSeason: 2, nextEpisode: 5 });
  store.saveEpisodePosition({ ...title, episode: 4, position: 780, duration: 1860 });
  store.saveEpisodePosition({ ...title, episode: 5, position: 420, duration: 1800 });
  store.saveEpisodePosition({ ...title, season: 1, episode: 6, position: 90 });
  store.saveEpisodePosition({ ...title, userId: otherUserId, episode: 7, position: 60 });
  store.saveEpisodePosition({ ...title, type: "anime", season: null, episode: 21, position: 50 });

  assert.deepEqual(store.listEpisodeProgress(userId, "tv", 938, 2).sort((a, b) => a.episode - b.episode), [
    { episode: 3, duration: null, position: null, completed: true },
    { episode: 4, duration: 1860, position: 780, completed: false },
    { episode: 5, duration: 1800, position: 420, completed: false },
  ]);
  assert.deepEqual(store.listEpisodeProgress(userId, "anime", 938, 0), [
    { episode: 21, duration: null, position: 50, completed: false },
  ]);
});

/* ===== Resumo por mes ==================================================== */

test("historico: agrupa pelo mes LOCAL, nao pelo mes de UTC", () => {
  const u = novoUtilizador("hist-mes");
  // 1 fev 00:30 UTC = 31 jan 21:30 em Sao Paulo. O episodio e' de janeiro.
  store.recordEpisodeHistory({
    userId: u,
    type: "tv",
    tmdbId: 10,
    title: "Serie",
    season: 1,
    episode: 1,
    watchedAt: "2026-02-01T00:30:00.000Z",
    duration: 1200,
  });
  // 1 fev 03:30 UTC = 1 fev 00:30 local. Este e' de fevereiro.
  store.recordEpisodeHistory({
    userId: u,
    type: "tv",
    tmdbId: 10,
    title: "Serie",
    season: 1,
    episode: 2,
    watchedAt: "2026-02-01T03:30:00.000Z",
    duration: 1800,
  });
  // Segundo episodio de fevereiro: o mes soma 1800 + 600, e nao so' um deles.
  store.recordEpisodeHistory({
    userId: u,
    type: "tv",
    tmdbId: 10,
    title: "Serie",
    season: 1,
    episode: 3,
    watchedAt: "2026-02-20T12:00:00.000Z",
    duration: 600,
  });

  const r = store.historySummary(u, "America/Sao_Paulo");
  assert.deepEqual(
    r.meses.map((m) => [m.mes, m.episodios]),
    [
      ["2026-02", 2],
      ["2026-01", 1],
    ]
  );
  assert.deepEqual(r.meses.map((m) => m.segundos), [2400, 1200]);
  assert.equal(r.totalEpisodios, 3);
  assert.equal(r.totalSegundos, 3600);
  assert.equal(r.comDuracao, 3);
});

test("historico: a duracao que falta nao inventa segundos", () => {
  const u = novoUtilizador("hist-sem-duracao");
  store.recordEpisodeHistory({
    userId: u,
    type: "tv",
    tmdbId: 11,
    season: 1,
    episode: 1,
    watchedAt: "2026-03-01T12:00:00.000Z",
    duration: null,
  });
  const r = store.historySummary(u, "UTC");
  assert.deepEqual(
    r.meses.map((m) => [m.mes, m.episodios, m.segundos]),
    [["2026-03", 1, 0]]
  );
  assert.equal(r.totalEpisodios, 1);
  assert.equal(r.totalSegundos, 0);
  assert.equal(r.comDuracao, 0);
});

test("historico: soma o tempo por titulo e ordena do maior para o menor", () => {
  const u = novoUtilizador("hist-titulos");
  const registos = [
    { type: "tv", tmdbId: 40, title: "Serie A", season: 1, episode: 1, duration: 1200 },
    { type: "tv", tmdbId: 40, title: "Serie A", season: 1, episode: 2, duration: 1800 },
    { type: "anime", tmdbId: 41, title: "Anime B", season: 0, episode: 1, duration: 600 },
    { type: "tv", tmdbId: 42, title: "Serie sem tempo", season: 1, episode: 1, duration: null },
  ];
  for (const [i, r] of registos.entries()) {
    store.recordEpisodeHistory({
      userId: u,
      ...r,
      watchedAt: `2026-05-0${i + 1}T12:00:00.000Z`,
    });
  }

  const r = store.historySummary(u, "UTC");
  assert.deepEqual(
    r.titulos.map((t) => [t.title, t.episodios, t.segundos, t.comDuracao]),
    [
      ["Serie A", 2, 3000, 2],
      ["Anime B", 1, 600, 1],
      ["Serie sem tempo", 1, 0, 0],
    ]
  );
});

test("historico: rever o mesmo episodio atualiza a data em vez de duplicar", () => {
  const u = novoUtilizador("hist-rever");
  const base = {
    userId: u,
    type: "anime",
    tmdbId: 12,
    season: 0,
    episode: 5,
    duration: 1440,
  };
  store.recordEpisodeHistory({ ...base, watchedAt: "2026-01-01T20:00:00.000Z" });
  store.recordEpisodeHistory({ ...base, watchedAt: "2026-01-08T20:00:00.000Z" });
  const r = store.historySummary(u, "UTC");
  assert.equal(r.totalEpisodios, 1);
  assert.equal(r.meses[0].episodios, 1);
});

/* ===== Retoma por episodio ============================================== */

test("retoma: a posicao do 12 sobrevive a passagem para o 13", () => {
  const u = novoUtilizador("retoma-12");
  store.saveEpisodePosition({
    userId: u,
    type: "tv",
    tmdbId: 20,
    season: 1,
    episode: 12,
    position: 300,
    duration: 1440,
  });
  store.startProgress({
    userId: u,
    type: "tv",
    tmdbId: 20,
    title: "Serie",
    season: 1,
    episode: 13,
  });
  const p = store.getEpisodePosition(u, "tv", 20, 1, 12);
  assert.equal(p.position, 300);
  assert.equal(p.duration, 1440);
});

test("retoma: o player grava a posicao do episodio no mesmo pedido", () => {
  const u = novoUtilizador("retoma-player");
  store.setProgressPosition(u, "tv", 21, {
    position: 120,
    duration: 1500,
    season: 2,
    episode: 3,
  });
  assert.equal(store.getEpisodePosition(u, "tv", 21, 2, 3).position, 120);
});

test("retoma: acabar o episodio apaga a posicao dele", () => {
  const u = novoUtilizador("retoma-fim");
  store.setProgressPosition(u, "tv", 22, {
    position: 1400,
    duration: 1500,
    season: 1,
    episode: 4,
  });
  store.finishProgress({
    userId: u,
    type: "tv",
    tmdbId: 22,
    title: "Serie",
    season: 1,
    episode: 4,
    nextSeason: 1,
    nextEpisode: 5,
  });
  assert.equal(store.getEpisodePosition(u, "tv", 22, 1, 4), null);
});

test("retoma: marcar como terminado no diario tambem apaga", () => {
  const u = novoUtilizador("retoma-diario");
  store.setProgressPosition(u, "tv", 23, {
    position: 900,
    duration: 1400,
    season: 1,
    episode: 6,
  });
  store.updateProgress(u, "tv", 23, {
    status: "finished",
    season: 1,
    episode: 6,
    finishedAt: "2026-04-01T12:00:00.000Z",
  });
  assert.equal(store.getEpisodePosition(u, "tv", 23, 1, 6), null);
});

test("retoma: apagar o titulo apaga todas as posicoes dele", () => {
  const u = novoUtilizador("retoma-apagar");
  store.saveEpisodePosition({
    userId: u,
    type: "tv",
    tmdbId: 24,
    season: 1,
    episode: 1,
    position: 100,
  });
  store.saveEpisodePosition({
    userId: u,
    type: "tv",
    tmdbId: 24,
    season: 1,
    episode: 2,
    position: 200,
  });
  store.deleteProgress(u, "tv", 24);
  assert.equal(store.getEpisodePosition(u, "tv", 24, 1, 1), null);
  assert.equal(store.getEpisodePosition(u, "tv", 24, 1, 2), null);
});

/* ===== Saude das fontes ================================================= */

test("fontes: a mediana do arranque e as travagens por sessao", () => {
  const u = novoUtilizador("fontes-1");
  for (const [startMs, stalls, completed] of [
    [1000, 0, true],
    [3000, 2, false],
    [2000, 1, true],
  ]) {
    assert.equal(
      store.recordPlaySession({
        userId: u,
        type: "tv",
        tmdbId: 30,
        season: 1,
        episode: 1,
        source: "Fonte A",
        startMs,
        stalls,
        completed,
      }),
      true
    );
  }
  const [f] = store.sourceHealth(u);
  assert.equal(f.fonte, "Fonte A");
  assert.equal(f.sessoes, 3);
  assert.equal(f.arranqueP50, 2000);
  assert.equal(f.travagensPorSessao, 1);
  assert.equal(f.conclusao, 67);
});

test("fontes: uma sessao invalida nao entra", () => {
  const u = novoUtilizador("fontes-2");
  assert.equal(
    store.recordPlaySession({
      userId: u,
      type: "tv",
      tmdbId: 31,
      source: "   ",
      startMs: 100,
    }),
    false
  );
  assert.deepEqual(store.sourceHealth(u), []);
});

/* ===== Codigos de erro ================================================== */

test("erro: devolve a mensagem e o codigo estavel", () => {
  const res = resFalso();
  erro(res, 400, "parametros-em-falta", "faltam type e tmdb");
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    error: "faltam type e tmdb",
    code: "parametros-em-falta",
  });
});
