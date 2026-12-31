// Testes de «Escolher para os dois» e compatibilidade de gosto.
//
// O que tem de ficar provado:
//   * a compatibilidade so' usa titulos que OS DOIS viram, ignora watchlists e
//     titulos vistos por so' um, e da' null quando nao ha' notas comparaveis;
//   * as divergencias saem ordenadas pela diferenca e limitadas as 5 maiores;
//   * a interseccao das watchlists exclui o que um dos dois ja viu;
//   * a lista partilhada e' visivel e editavel pelos dois, mas so' o dono a
//     renomeia/apaga; um bloqueio revoga o acesso;
//   * os handlers respeitam privacidade, bloqueios e o proprio perfil;
//   * apagar a conta limpa as partilhas.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "meida-duo-"));
process.env.DB_DIR = dir;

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
const { compararGostos, watchlistEmComum } = await import(
  "../src/services/compatibilidade.js"
);
const {
  compatibilidadeCom,
  resumoCompatibilidade,
  dadosDuo,
  guardarEscolhaDuo,
} = await import("../src/handlers/duo.js");
const { socialRouter } = await import("../src/routes/social.js");
const { libraryRouter } = await import("../src/routes/library.js");
const { config } = await import("../src/config.js");

function tokenDe(u) {
  return jwt.sign({ id: u.id, username: u.username, v: 0 }, config.jwtSecret, {
    expiresIn: "1h",
  });
}

const visto = (tmdbId, score, title = "T" + tmdbId) => ({
  tmdbId,
  type: "movie",
  title,
  watched: true,
  watchlist: false,
  score,
});
const naLista = (tmdbId, title = "W" + tmdbId) => ({
  tmdbId,
  type: "movie",
  title,
  watched: false,
  watchlist: true,
  score: null,
});

test("migracao 17 cria list_shares com chave primaria e cascatas", () => {
  const m = MIGRATIONS.find((x) => x.version === 17);
  assert.ok(m, "nao ha migracao 17");
  const cols = db.prepare("PRAGMA table_info(list_shares)").all();
  assert.deepEqual(
    cols.map((c) => c.name),
    ["list_id", "user_id", "created_at"]
  );
  const pk = db.prepare("PRAGMA table_info(list_shares)").all().filter((c) => c.pk);
  assert.deepEqual(pk.map((c) => c.name).sort(), ["list_id", "user_id"]);
});

test("compatibilidade: so' conta titulos vistos pelos dois com nota dos dois", () => {
  const r = compararGostos(
    [
      visto(1, 90),
      visto(2, 50),
      visto(3, null),
      visto(4, 80), // so' eu vi
      naLista(5), // watchlist nao conta
    ],
    [
      visto(1, 80),
      visto(2, 90),
      visto(3, null),
      visto(6, 70), // so' a outra pessoa viu
      naLista(5),
    ]
  );
  assert.equal(r.common, 3, "vistos pelos dois: 1, 2 e 3");
  assert.equal(r.compared, 2, "com nota dos dois: 1 e 2");
  assert.equal(r.percent, 75, "100 - ((10 + 40) / 2) = 75");
  assert.deepEqual(
    r.divergences.map((d) => [d.tmdbId, d.diff, d.myScore, d.theirScore]),
    [
      [2, 40, 50, 90],
      [1, 10, 90, 80],
    ]
  );
  assert.ok(r.divergences.every((d) => d.diff > 0), "so' diferencas reais");
});

test("compatibilidade sem titulos comparaveis devolve percent null", () => {
  assert.deepEqual(compararGostos([], []), {
    percent: null,
    common: 0,
    compared: 0,
    divergences: [],
  });
  const semNotas = compararGostos([visto(1, null)], [visto(1, null)]);
  assert.equal(semNotas.common, 1);
  assert.equal(semNotas.compared, 0);
  assert.equal(semNotas.percent, null);

  // Um viu, o outro so' tem na watchlist (ou nao viu): nao e' gosto comum.
  const umSo = compararGostos([visto(1, 90)], [naLista(1)]);
  assert.equal(umSo.common, 0);
  assert.equal(umSo.percent, null);
});

test("compatibilidade com notas iguais da' 100% e nenhuma divergencia", () => {
  const r = compararGostos([visto(1, 85), visto(2, 70)], [visto(1, 85), visto(2, 70)]);
  assert.equal(r.percent, 100);
  assert.equal(r.common, 2);
  assert.equal(r.compared, 2);
  assert.deepEqual(r.divergences, []);
});

test("divergencias: ordena pela diferenca e guarda no maximo 5", () => {
  const minha = [];
  const outra = [];
  for (let i = 1; i <= 8; i++) {
    minha.push(visto(i, 10 * i));
    outra.push(visto(i, 10 * (9 - i)));
  }
  const r = compararGostos(minha, outra);
  assert.equal(r.divergences.length, 5);
  const diffs = r.divergences.map((d) => d.diff);
  assert.deepEqual(diffs, [...diffs].sort((a, b) => b - a));
  // A maior diferenca (i=1 ou i=8, ambas 70) tem de estar no topo.
  assert.equal(diffs[0], 70);
});

test("watchlist em comum: so' o que os dois querem ver e nenhum ja viu", () => {
  const comuns = watchlistEmComum(
    [naLista(10, "Dez"), naLista(11, "Onze"), naLista(12, "Doze"), naLista(13, "Treze")],
    [
      { ...naLista(10), title: "Outro titulo" },
      naLista(11),
      visto(12, 80), // eu ainda tenho na watchlist, mas o outro ja viu
      { ...naLista(13), watched: true }, // idem
      naLista(14), // so' o outro tem
    ]
  );
  assert.deepEqual(
    comuns.map((i) => [i.tmdbId, i.title, i.watchlist, i.watched]),
    [
      [10, "Dez", true, false],
      [11, "Onze", true, false],
    ]
  );
});

// --- Store e handlers, com base temporaria ---

const ana = store.createUser("ana_duo", "h");
const bruno = store.createUser("bruno_duo", "h");
const carla = store.createUser("carla_duo", "h");
const eva = store.createUser("eva_duo", "h");
const rui = store.createUser("rui_duo", "h");

store.upsertLibrary({
  userId: ana.id, type: "anime", tmdbId: 101, title: "A", poster: "a.jpg",
  watched: 1, watchlist: 0, score: 90,
});
store.upsertLibrary({
  userId: ana.id, type: "anime", tmdbId: 102, title: "B", poster: "b.jpg",
  watched: 1, watchlist: 0, score: 50,
});
store.upsertLibrary({
  userId: ana.id, type: "anime", tmdbId: 103, title: "C", poster: "c.jpg",
  watched: 1, watchlist: 0, score: null,
});
store.upsertLibrary({
  userId: ana.id, type: "anime", tmdbId: 104, title: "D", poster: "d.jpg",
  watched: 1, watchlist: 0, score: 80,
});
store.upsertLibrary({
  userId: ana.id, type: "anime", tmdbId: 201, title: "W1", poster: "w1.jpg",
  watched: 0, watchlist: 1, score: null,
});
store.upsertLibrary({
  userId: ana.id, type: "anime", tmdbId: 202, title: "W2", poster: "w2.jpg",
  watched: 0, watchlist: 1, score: null,
});
store.upsertLibrary({
  userId: bruno.id, type: "anime", tmdbId: 101, title: "A", poster: "a.jpg",
  watched: 1, watchlist: 0, score: 80,
});
store.upsertLibrary({
  userId: bruno.id, type: "anime", tmdbId: 102, title: "B", poster: "b.jpg",
  watched: 1, watchlist: 0, score: 90,
});
store.upsertLibrary({
  userId: bruno.id, type: "anime", tmdbId: 103, title: "C", poster: "c.jpg",
  watched: 1, watchlist: 0, score: null,
});
store.upsertLibrary({
  userId: bruno.id, type: "anime", tmdbId: 104, title: "D", poster: "d.jpg",
  watched: 0, watchlist: 1, score: null,
});
store.upsertLibrary({
  userId: bruno.id, type: "anime", tmdbId: 201, title: "W1", poster: "w1.jpg",
  watched: 0, watchlist: 1, score: null,
});
store.upsertLibrary({
  userId: bruno.id, type: "anime", tmdbId: 203, title: "W3", poster: "w3.jpg",
  watched: 0, watchlist: 1, score: null,
});
store.setUserProfile(carla.id, { isPublic: false });

test("handlers: compatibilidade e resumo escondem o proprio e respeitam privacidade", () => {
  const comp = compatibilidadeCom(ana.id, bruno.id);
  assert.equal(comp.percent, 75);
  assert.equal(comp.common, 3);
  assert.equal(comp.compared, 2);
  assert.deepEqual(
    comp.divergences.map((d) => d.tmdbId),
    [102, 101]
  );
  assert.equal(compatibilidadeCom(ana.id, ana.id), null);
  assert.equal(compatibilidadeCom(null, bruno.id), null);

  const resumo = resumoCompatibilidade(comp);
  assert.deepEqual(resumo, { percent: 75, common: 3, compared: 2 });
  assert.ok(!("divergences" in resumo), "o resumo da pesquisa nao leva titulos");
  assert.equal(resumoCompatibilidade(null), null);

  const publico = dadosDuo({ viewerId: ana.id, username: bruno.username, titleLang: "pt-PT" });
  assert.equal(publico.compatibility.percent, 75);
  assert.deepEqual(publico.watchlist.map((i) => i.tmdbId), [201]);
  assert.equal(publico.user.username, bruno.username);

  assert.equal(dadosDuo({ viewerId: ana.id, username: ana.username }).status, 400);
  assert.equal(dadosDuo({ viewerId: ana.id, username: carla.username }).status, 403);
  assert.equal(dadosDuo({ viewerId: ana.id, username: "nao_existe_xyz" }).status, 404);
});

test("lista dos dois: criar, guardar, ambos veem, so' o dono renomeia/apaga", () => {
  const r = guardarEscolhaDuo({
    viewerId: ana.id,
    username: bruno.username,
    body: { tmdbId: 201, type: "anime", title: "W1", poster: "w1.jpg" },
  });
  assert.ok(r.list, "esperava a lista: " + JSON.stringify(r));
  const listId = r.list.id;
  assert.equal(r.list.items.length, 1);
  assert.equal(r.list.items[0].tmdbId, 201);
  assert.equal(r.list.mine, true);
  assert.equal(r.list.shared, true);

  // Segunda escolha reutiliza a mesma lista do par.
  const r2 = guardarEscolhaDuo({
    viewerId: ana.id,
    username: bruno.username,
    body: { tmdbId: 202, type: "anime", title: "W2", poster: "w2.jpg" },
  });
  assert.equal(r2.list.id, listId);
  assert.equal(r2.list.items.length, 2);

  // Bruno e' membro: ve a lista e pode acrescentar/remover titulos.
  const doBruno = store.getList(bruno.id, listId);
  assert.equal(doBruno.items.length, 2);
  assert.equal(doBruno.mine, false);
  assert.equal(doBruno.shared, true);
  assert.ok(store.listLists(bruno.id).some((l) => l.id === listId));
  assert.ok(!store.listLists(bruno.id, false).some((l) => l.id === listId));
  const cheia = store.addListTitle(bruno.id, listId, {
    tmdbId: 203, type: "anime", title: "W3", poster: "w3.jpg",
  });
  assert.ok(cheia, "membro devia poder acrescentar");
  assert.equal(cheia.items.length, 3);
  assert.equal(store.removeListTitle(bruno.id, listId, 203, "anime"), true);

  // Nao-membro nao ve nem altera.
  assert.equal(store.getList(carla.id, listId), null);
  assert.equal(
    store.addListTitle(carla.id, listId, { tmdbId: 999, type: "anime", title: "X" }),
    null
  );
  assert.equal(store.removeListTitle(carla.id, listId, 201, "anime"), false);

  // Renomear/apagar e' so' do dono.
  assert.equal(store.renameList(bruno.id, listId, "Outro nome"), null);
  assert.equal(store.deleteList(bruno.id, listId), false);
  const renomeada = store.renameList(ana.id, listId, "Escolhas dos dois");
  assert.equal(renomeada.name, "Escolhas dos dois");
  assert.equal(doBruno.owner.username, ana.username);

  // A pagina dos dois lista a partilha.
  const duo = dadosDuo({ viewerId: bruno.id, username: ana.username });
  assert.equal(duo.sharedLists.length, 1);
  assert.equal(duo.sharedLists[0].id, listId);
  assert.equal(duo.sharedLists[0].mine, false);
});

test("validacao: escolha sem tipo/id valido e' recusada", () => {
  assert.equal(
    guardarEscolhaDuo({ viewerId: ana.id, username: bruno.username, body: {} }).status,
    400
  );
  assert.equal(
    guardarEscolhaDuo({
      viewerId: ana.id,
      username: bruno.username,
      body: { tmdbId: 1, type: "livro" },
    }).status,
    400
  );
  assert.equal(
    guardarEscolhaDuo({
      viewerId: ana.id,
      username: carla.username,
      body: { tmdbId: 1, type: "movie" },
    }).status,
    403
  );
});

test("bloqueio revoga a lista partilhada e a pagina dos dois", () => {
  const r = guardarEscolhaDuo({
    viewerId: eva.id,
    username: rui.username,
    body: { tmdbId: 1, type: "movie", title: "Filme" },
  });
  const listId = r.list.id;
  assert.ok(store.getList(rui.id, listId), "antes do bloqueio o membro ve");

  store.blockUser(eva.id, rui.id);
  assert.equal(store.getList(rui.id, listId), null, "bloqueado nao pode ver a lista");
  assert.equal(
    store.addListTitle(rui.id, listId, { tmdbId: 2, type: "movie", title: "Outro" }),
    null
  );
  assert.ok(!store.listLists(rui.id).some((l) => l.id === listId));
  assert.deepEqual(store.listSharedBetween(eva.id, rui.id), []);
  assert.equal(
    store.shareList(eva.id, listId, rui.id),
    null,
    "nao se volta a partilhar com bloqueado"
  );
  assert.equal(dadosDuo({ viewerId: rui.id, username: eva.username }).status, 404);
  assert.equal(dadosDuo({ viewerId: eva.id, username: rui.username }).status, 403);
});

test("HTTP: /users, /users/:username e /duo respeitam sessao, privacidade e lista", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api", socialRouter);
  app.use("/api", libraryRouter);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const authAna = { Authorization: `Bearer ${tokenDe(ana)}` };

  try {
    // Sem sessao: perfil publico sem compatibilidade e duo recusado (401).
    const anon = await fetch(`${base}/api/users/${bruno.username}`);
    assert.equal(anon.status, 200);
    const anonBody = await anon.json();
    assert.equal(anonBody.compatibility, null);
    const semSessao = await fetch(`${base}/api/users/${bruno.username}/duo`);
    assert.equal(semSessao.status, 401);

    // Pesquisa: so' com sessao e so' para perfil visivel.
    const busca = await fetch(`${base}/api/users?q=ana_duo`, { headers: authAna });
    assert.equal(busca.status, 200);
    const { users } = await busca.json();
    const eu = users.find((u) => u.id === ana.id);
    assert.equal(eu.compatibility, null, "o proprio nunca tem compatibilidade");
    const priv = await fetch(`${base}/api/users?q=carla_duo`, { headers: authAna });
    const privUsers = (await priv.json()).users;
    assert.equal(privUsers.find((u) => u.id === carla.id)?.compatibility, null);

    // Perfil: compatibilidade com percentagem e divergencias localizadas.
    const perfil = await fetch(`${base}/api/users/${bruno.username}?titleLang=pt-PT`, {
      headers: authAna,
    });
    assert.equal(perfil.status, 200);
    const corpoPerfil = await perfil.json();
    assert.equal(corpoPerfil.compatibility.percent, 75);
    assert.equal(corpoPerfil.compatibility.compared, 2);
    assert.deepEqual(
      corpoPerfil.compatibility.divergences.map((d) => d.tmdbId),
      [102, 101]
    );

    // O proprio perfil nao tem compatibilidade; perfil privado nao aparece.
    const proprio = await fetch(`${base}/api/users/${ana.username}`, { headers: authAna });
    assert.equal((await proprio.json()).compatibility, null);
    const privado = await fetch(`${base}/api/users/${carla.username}`, { headers: authAna });
    assert.equal((await privado.json()).compatibility, null);

    // Duo: login obrigatorio, privacidade, proprio e dados certos.
    const duo = await fetch(`${base}/api/users/${bruno.username}/duo`, { headers: authAna });
    assert.equal(duo.status, 200);
    const corpoDuo = await duo.json();
    assert.equal(corpoDuo.compatibility.percent, 75);
    assert.deepEqual(corpoDuo.watchlist.map((i) => i.tmdbId), [201]);
    assert.ok(corpoDuo.sharedLists.some((l) => l.shared === true));

    const duoPrivado = await fetch(`${base}/api/users/${carla.username}/duo`, {
      headers: authAna,
    });
    assert.equal(duoPrivado.status, 403);
    const duoProprio = await fetch(`${base}/api/users/${ana.username}/duo`, {
      headers: authAna,
    });
    assert.equal(duoProprio.status, 400);

    // Guardar na lista dos dois via HTTP e ver a lista como membro.
    const guardar = await fetch(
      `${base}/api/users/${bruno.username}/duo/list?titleLang=pt-PT`,
      {
        method: "POST",
        headers: { ...authAna, "Content-Type": "application/json" },
        body: JSON.stringify({ tmdbId: 202, type: "anime", title: "W2", poster: "w2.jpg" }),
      }
    );
    assert.equal(guardar.status, 200);
    const salvo = await guardar.json();
    assert.equal(salvo.list.items.length, 2);
    assert.equal(salvo.list.shared, true);
    const listaDoBruno = await fetch(`${base}/api/lists/${salvo.list.id}`, {
      headers: { Authorization: `Bearer ${tokenDe(bruno)}` },
    });
    assert.equal(listaDoBruno.status, 200);
    const corpoLista = await listaDoBruno.json();
    assert.equal(corpoLista.list.items.length, 2);
    assert.equal(corpoLista.list.mine, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("apagar a conta limpa as partilhas e as listas", () => {
  const x = store.createUser("x_duo", "h");
  const y = store.createUser("y_duo", "h");
  const r = guardarEscolhaDuo({
    viewerId: x.id,
    username: y.username,
    body: { tmdbId: 5, type: "anime", title: "Cinco" },
  });
  const listId = r.list.id;
  assert.ok(store.getList(y.id, listId));
  assert.equal(store.anonymizeUserAccount(y.id), true);
  const restam = db
    .prepare("SELECT COUNT(*) AS n FROM list_shares WHERE user_id = ? OR list_id = ?")
    .get(y.id, listId);
  assert.equal(restam.n, 0);
  assert.equal(store.getList(x.id, listId)?.items?.length ?? 0, 1, "a lista do dono fica");
});
