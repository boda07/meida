// Testes do feed social (migracao 13): o que quem segues viu, avaliou e
// comentou.
//
// O que tem de ficar provado:
//   * as tres fontes entram na mesma lista, por ordem de tempo;
//   * a propria atividade nao entra, e perfis privados ficam de fora;
//   * um bloqueio (nos dois sentidos) corta o feed;
//   * so' comentarios de topo entram, e um comentario sem retrato vai buscar o
//     titulo a biblioteca/atividade;
//   * uma nota importada, sem `rated_at`, nao aparece como "dada agora";
//   * a paginacao respeita `hasMore` e nao repete.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "meida-feed-social-"));
process.env.DB_DIR = dir;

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
    rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  } catch {
    /* ja foi */
  }
});

const store = await import("../src/store.js");
const { db } = await import("../src/db/index.js");
const { MIGRATIONS } = await import("../src/db/schema.js");

test("a migracao 13 acrescenta a data da nota e o retrato do comentario", () => {
  const m = MIGRATIONS.find((x) => x.version === 13);
  assert.ok(m, "nao ha migracao 13");
  const lib = db.prepare("PRAGMA table_info(library)").all().map((c) => c.name);
  const com = db.prepare("PRAGMA table_info(comments)").all().map((c) => c.name);
  assert.ok(lib.includes("rated_at"), "falta library.rated_at");
  assert.ok(com.includes("title"), "falta comments.title");
  assert.ok(com.includes("poster"), "falta comments.poster");
});

const ana = store.createUser("ana_feed_social", "h").id;
const bruno = store.createUser("bruno_feed_social", "h").id;
const carla = store.createUser("carla_feed_social", "h").id;

store.followUser(bruno, ana);

// Um filme visto, uma nota e um comentario. As datas sao fixas para a ordem
// nao depender de quando o teste corre.
store.recordActivity({
  userId: ana,
  type: "movie",
  tmdbId: 603,
  title: "Matrix",
  poster: "/matrix.jpg",
  kind: "movie",
  watchedAt: "2026-12-09T10:00:00.000Z",
});
store.upsertLibrary({
  userId: ana,
  type: "movie",
  tmdbId: 603,
  title: "Matrix",
  poster: "/matrix.jpg",
  watched: 1,
  watchlist: 0,
  score: 85,
});
store.setLibraryRatedAt(ana, 603, "movie", "2026-12-09T11:00:00.000Z");

const comentario = store.addComment({
  userId: ana,
  type: "movie",
  tmdbId: 603,
  body: "Vale a pena.",
  title: "Matrix",
  poster: "/matrix.jpg",
});
db.prepare("UPDATE comments SET created_at = ? WHERE id = ?").run(
  "2026-12-09T12:00:00.000Z",
  comentario.id
);

test("o feed junta visto + nota + comentario, do mais recente para o antigo", () => {
  const { items, hasMore } = store.listSocialFeed(bruno);
  assert.equal(items.length, 3);
  assert.equal(hasMore, false);
  assert.deepEqual(
    items.map((i) => i.event),
    ["comment", "rating", "watch"]
  );
  assert.ok(items.every((i) => i.user.username === "ana_feed_social"));
  assert.equal(items[0].comment.id, comentario.id);
  assert.equal(items[0].comment.body, "Vale a pena.");
  assert.equal(items[0].title, "Matrix");
  assert.equal(items[1].score, 85);
  assert.equal(items[1].title, "Matrix");
  assert.equal(items[2].kind, "movie");
});

test("a propria atividade nao entra no feed", () => {
  store.recordActivity({
    userId: bruno,
    type: "movie",
    tmdbId: 999,
    title: "Filme do Bruno",
    kind: "movie",
    watchedAt: "2026-12-09T13:00:00.000Z",
  });
  const { items } = store.listSocialFeed(bruno);
  assert.equal(items.filter((i) => i.user.username === "bruno_feed_social").length, 0);
  // A propria continua no perfil.
  assert.ok(store.listUserActivity(bruno).items.length > 0);
});

test("um comentario antigo sem retrato usa o titulo da biblioteca", () => {
  // Sem `title`/`poster`: o servidor procura no que a pessoa ja' tem guardado.
  const c = store.addComment({
    userId: ana,
    type: "movie",
    tmdbId: 603,
    body: "Sem retrato no pedido.",
  });
  assert.equal(c.title, "Matrix", "o retrato devia vir da biblioteca");
  const { items } = store.listSocialFeed(bruno);
  const doComentario = items.find((i) => i.comment?.id === c.id);
  assert.ok(doComentario, "o comentario novo nao entrou no feed");
  assert.equal(doComentario.title, "Matrix");
});

test("uma nota sem `rated_at` (importada) nao entra no feed", () => {
  store.upsertLibrary({
    userId: ana,
    type: "movie",
    tmdbId: 555,
    title: "Importado",
    watched: 1,
    watchlist: 0,
    score: 70,
  });
  const { items } = store.listSocialFeed(bruno);
  assert.equal(items.filter((i) => i.event === "rating" && i.tmdbId === 555).length, 0);
  assert.equal(store.getLibraryItem(ana, 555, "movie")?.score, 70, "a nota em si ficou guardada");
});

test("perfil privado e bloqueio cortam o feed", () => {
  store.setUserProfile(ana, { isPublic: false });
  assert.equal(store.listSocialFeed(bruno).items.length, 0);

  store.setUserProfile(ana, { isPublic: true });
  assert.ok(store.listSocialFeed(bruno).items.length > 0);

  // A Carla segue a Ana; a Ana bloqueia a Carla. O bloqueio apaga o follow e o
  // feed fica vazio (o filtro de bloqueios e' a segunda defesa).
  store.followUser(carla, ana);
  store.blockUser(ana, carla);
  assert.equal(store.listSocialFeed(carla).items.length, 0);
});

test("paginacao devolve hasMore e nao repete", () => {
  const primeira = store.listSocialFeed(bruno, { limit: 1, offset: 0 });
  assert.equal(primeira.items.length, 1);
  assert.equal(primeira.hasMore, true);
  const segunda = store.listSocialFeed(bruno, { limit: 1, offset: 1 });
  assert.equal(segunda.items.length, 1);
  assert.notEqual(segunda.items[0].id, primeira.items[0].id);
  const fim = store.listSocialFeed(bruno, { limit: 1, offset: 50 });
  assert.equal(fim.items.length, 0);
  assert.equal(fim.hasMore, false);
});
