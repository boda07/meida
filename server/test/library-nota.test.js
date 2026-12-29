// Dar nota marca como visto (regra do `guardarItem`).
//
// O caso que isto guarda: quem punha 85 num filme na ficha tinha de carregar
// primeiro em "Marcar como visto" — dois cliques para uma acao so'. A regra
// ficou no servidor para valer em todas as portas (ficha, menu do player,
// atalho "o" da Library, /compare). Corre com base temporaria, como os outros
// testes do servidor (cada ficheiro e' um processo e tem a sua).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-test-"));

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
const { guardarItem } = await import("../src/handlers/library.js");

let proximoId = 5000;
function novoId() {
  return proximoId++;
}
function novoUtilizador(nome) {
  return store.createUser(nome, "hash-falso");
}
function gravar(userId, body) {
  const r = guardarItem({ userId, body: { tmdbId: novoId(), type: "movie", ...body } });
  assert.ok(r.item, "esperava um item: " + JSON.stringify(r));
  return r.item;
}

test("dar nota a um titulo que nao estava visto marca-o como visto", () => {
  const u = novoUtilizador("nota1");
  const it = gravar(u.id, { title: "Filme A", score: 85 });
  assert.equal(it.score, 85);
  assert.equal(it.watched, true);
  assert.ok(it.watchedAt, "marcar como visto tem de gravar a data");
});

test("dar nota tira o titulo da watchlist", () => {
  const u = novoUtilizador("nota2");
  // O MESMO titulo nas duas chamadas: com ids diferentes o teste passava
  // sempre (o segundo item nascia visto e fora da watchlist).
  const id = novoId();
  gravar(u.id, { tmdbId: id, title: "Filme B", watchlist: true });
  const it = gravar(u.id, { tmdbId: id, score: 70 });
  assert.equal(it.watched, true);
  assert.equal(it.watchlist, false);
});

test("dar nota a um titulo em pausa ou abandonado marca-o como visto e limpa o estado", () => {
  const u = novoUtilizador("nota3");
  const id = novoId();
  gravar(u.id, { tmdbId: id, title: "Filme C", status: "paused" });
  const it = gravar(u.id, { tmdbId: id, score: 90 });
  assert.equal(it.watched, true);
  assert.equal(it.status, null);
});

test("tirar a nota nao marca como visto", () => {
  const u = novoUtilizador("nota4");
  const it = gravar(u.id, { title: "Filme D", score: null });
  assert.equal(it.watched, false);
  assert.equal(it.score, null);
});

test("watched: false explicito continua a desmarcar, mesmo indo com nota", () => {
  const u = novoUtilizador("nota5");
  const id = novoId();
  gravar(u.id, { tmdbId: id, title: "Filme E", watched: true, score: 60 });
  const it = gravar(u.id, { tmdbId: id, watched: false, score: 60 });
  assert.equal(it.watched, false);
  assert.equal(it.score, 60);
});

test("dar nota outra vez a um titulo ja visto nao reescreve a data de visionamento", () => {
  const u = novoUtilizador("nota6");
  // Mesmo titulo (o `tmdbId` tem de ser o mesmo): antes eram dois itens
  // diferentes e a comparacao das datas so' passava no mesmo milissegundo.
  const id = novoId();
  const antes = gravar(u.id, { tmdbId: id, title: "Filme F", watched: true });
  const depois = gravar(u.id, { tmdbId: id, score: 95 });
  assert.equal(depois.watched, true);
  assert.equal(depois.watchedAt, antes.watchedAt);
});
