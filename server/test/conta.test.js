// As duas saidas de emergencia da conta: repor a password (admin) e apagar a
// propria conta.
//
// A base e' temporaria e isolada por ficheiro de teste, como no store.test.js.
// O foco esta' no que e' dificil de ver numa revisao: o token antigo deixa de
// valer, o texto dos comentarios sai e as respostas de outras pessoas ficam.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-conta-"));

const store = await import("../src/store.js");
const { login, register, resetPassword, deleteAccount, userFromToken, optionalAuth } =
  await import("../src/services/auth.js");
const { config } = await import("../src/config.js");
const { db, closeDb } = await import("../src/db/index.js");

after(() => {
  closeDb();
  rmSync(process.env.DB_DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test("repor a password fecha as sessoes antigas", async () => {
  const a = await register("conta_reset", "password123");
  assert.ok(userFromToken(a.token), "o token do registo vale antes da reposicao");

  const r = await resetPassword("conta_reset", "password456");
  assert.equal(r.ok, true);
  assert.equal(r.user.username, "conta_reset");
  assert.equal(userFromToken(a.token), null, "o token antigo deixa de valer");

  await assert.rejects(
    () => login("conta_reset", "password123"),
    (e) => e.status === 401
  );
  const novo = await login("conta_reset", "password456");
  assert.ok(userFromToken(novo.token), "o token novo vale");
  assert.equal(novo.user.username, "conta_reset");
});

test("repor a password exige um utilizador e 8-72 caracteres", async () => {
  await assert.rejects(
    () => resetPassword("conta_nao_existe", "password123"),
    (e) => e.status === 404
  );
  await register("conta_curta", "password123");
  await assert.rejects(
    () => resetPassword("conta_curta", "curta"),
    (e) => e.status === 400
  );
});

test("apagar a conta limpa os dados e fecha a sessao", async () => {
  const a = await register("conta_sai", "password123");
  const b = await register("conta_fica", "password123");
  const c = await register("conta_bloqueia", "password123");

  // Dados pessoais e relacoes dos dois lados.
  store.followUser(a.user.id, b.user.id);
  store.followUser(b.user.id, a.user.id);
  store.blockUser(a.user.id, c.user.id);
  store.setMalTokens(a.user.id, { accessToken: "x" });
  store.upsertLibrary({
    userId: a.user.id,
    tmdbId: 101,
    type: "movie",
    title: "A",
    watched: true,
  });
  const lista = store.createList(a.user.id, "Lista A");
  store.addListTitle(a.user.id, lista.id, { tmdbId: 101, type: "movie", title: "A" });

  // Um fio com uma resposta de OUTRA pessoa. E' o caso que impede o hard delete.
  const raiz = store.addComment({
    userId: a.user.id,
    type: "movie",
    tmdbId: 101,
    body: "Raiz da conta",
  });
  const resposta = store.addComment({
    userId: b.user.id,
    type: "movie",
    tmdbId: 101,
    parentId: raiz.id,
    body: "Resposta de B",
  });
  store.likeComment(b.user.id, raiz.id);
  store.likeComment(a.user.id, resposta.id);

  assert.equal(store.getUserSession(a.user.id).tokenVersion, 0);

  // A password errada nao apaga nada.
  await assert.rejects(
    () => deleteAccount(a.user.id, "errada"),
    (e) => e.status === 401
  );
  assert.ok(store.getUserById(a.user.id), "password errada nao apaga");

  assert.deepEqual(await deleteAccount(a.user.id, "password123"), { ok: true });

  // A conta e a sessao fecham.
  assert.equal(store.getUserById(a.user.id), null);
  assert.equal(store.getUserSession(a.user.id), null);
  assert.equal(store.getUserByUsername("conta_sai"), null);
  assert.equal(userFromToken(a.token), null);
  await assert.rejects(
    () => login("conta_sai", "password123"),
    (e) => e.status === 401
  );

  // A linha ficou como tumulo, mas o nome antigo e o perfil ja nao existem.
  const tumulo = db
    .prepare("SELECT username, deleted_at FROM users WHERE id = ?")
    .get(a.user.id);
  assert.ok(tumulo.deleted_at);
  assert.match(tumulo.username, /^apagado:/);
  assert.equal(store.getProfileByUsername(tumulo.username), null);

  // Dados pessoais fora. `users` fica com a linha minima do tumulo.
  const contar = (sql, ...args) => db.prepare(sql).get(...args).c;
  assert.equal(contar("SELECT COUNT(*) c FROM library WHERE user_id = ?", a.user.id), 0);
  assert.equal(contar("SELECT COUNT(*) c FROM lists WHERE user_id = ?", a.user.id), 0);
  assert.equal(contar("SELECT COUNT(*) c FROM list_items WHERE list_id = ?", lista.id), 0);
  assert.equal(contar("SELECT COUNT(*) c FROM user_tokens WHERE user_id = ?", a.user.id), 0);
  assert.equal(
    contar(
      "SELECT COUNT(*) c FROM follows WHERE follower_id = ? OR followee_id = ?",
      a.user.id,
      a.user.id
    ),
    0
  );
  assert.equal(
    contar(
      "SELECT COUNT(*) c FROM notifications WHERE user_id = ? OR actor_id = ?",
      a.user.id,
      a.user.id
    ),
    0
  );
  assert.equal(
    contar(
      "SELECT COUNT(*) c FROM blocks WHERE blocker_id = ? OR blocked_id = ?",
      a.user.id,
      a.user.id
    ),
    0
  );
  assert.equal(contar("SELECT COUNT(*) c FROM comment_likes WHERE user_id = ?", a.user.id), 0);
  assert.equal(contar("SELECT COUNT(*) c FROM comment_likes WHERE comment_id = ?", raiz.id), 0);

  // A conversa dos outros sobrevive: a raiz fica apagada, a resposta de B fica.
  const fio = store.listComments({ type: "movie", tmdbId: 101, viewerId: b.user.id });
  assert.equal(fio.length, 1);
  assert.equal(fio[0].deleted, true);
  assert.equal(fio[0].body, null);
  assert.equal(fio[0].author.deleted, true);
  assert.equal(fio[0].replies.length, 1);
  assert.equal(fio[0].replies[0].body, "Resposta de B");
  assert.equal(fio[0].replies[0].author.deleted, false);

  // O tumulo nao entra na pesquisa nem nas listas de relacoes.
  assert.equal(store.searchUsers("apagado", 20, b.user.id).length, 0);
  assert.equal(store.listNotifications(b.user.id).some((n) => n.actor?.id === a.user.id), false);
  assert.equal(store.listBlocked(c.user.id).length, 0);
});

test("optionalAuth reconhece um token remoto quando os dados estao na nuvem", async () => {
  // Em modo remoto o JWT e' assinado pelo servidor da nuvem (outro segredo);
  // `requireAuth` ja' caia para `localUserFromToken`, mas `optionalAuth` nao —
  // os pedidos anonimos opcionais (comentarios, perfis) nunca viam o token.
  config.remoteDataUrl = "https://exemplo.invalid";
  try {
    const payload = Buffer.from(JSON.stringify({ id: 4242 })).toString("base64url");
    const token = `x.${payload}.y`;

    let chamado = false;
    const req = { headers: { authorization: `Bearer ${token}` } };
    optionalAuth(req, {}, () => {
      chamado = true;
    });
    assert.equal(chamado, true);
    assert.equal(req.user?.id, 4242, "o token remoto tem de dar utilizador no optionalAuth");

    // Sem o modo remoto o mesmo token (sem assinatura valida) nao vale.
    config.remoteDataUrl = "";
    const req2 = { headers: { authorization: `Bearer ${token}` } };
    optionalAuth(req2, {}, () => {});
    assert.equal(req2.user, null);
  } finally {
    config.remoteDataUrl = "";
  }
});
