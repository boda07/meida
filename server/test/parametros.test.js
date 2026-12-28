// As rotas de progresso e de comentarios nao podem deixar NaN entrar na base:
// um valor nao numerico (ex.: "abc") tem de dar 400 (ou null, nos comentarios)
// em vez de chegar ao store. Monta-se o router verdadeiro num Express minimo —
// o mesmo parser e os mesmos handlers do servidor, sem abrir portas fixas.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-parametros-"));
process.env.JWT_SECRET = "t-parametros";

const express = (await import("express")).default;
const { register } = await import("../src/services/auth.js");
const { progressRouter } = await import("../src/routes/progress.js");
const { commentsRouter } = await import("../src/routes/comments.js");
const { closeDb } = await import("../src/db/index.js");

const app = express();
app.use(express.json({ limit: "400kb" }));
app.use("/api", progressRouter);
app.use("/api", commentsRouter);

const servidor = await new Promise((ok) => {
  const s = app.listen(0, "127.0.0.1", () => ok(s));
});
const base = `http://127.0.0.1:${servidor.address().port}/api`;

after(async () => {
  await new Promise((ok) => servidor.close(ok));
  closeDb();
  rmSync(process.env.DB_DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const user = await register("nanuser" + Date.now(), "password123");
const auth = { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` };

async function pedir(metodo, rota, corpo) {
  const r = await fetch(base + rota, {
    method: metodo,
    headers: auth,
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  return { status: r.status, json: await r.json().catch(() => null) };
}

test("progress/start: tmdbId ou season/episode nao numericos dao 400", async () => {
  assert.equal(
    (await pedir("POST", "/progress/start", { type: "movie", tmdbId: "abc" })).status,
    400
  );
  assert.equal(
    (await pedir("POST", "/progress/start", { type: "tv", tmdbId: 1, season: "abc" })).status,
    400
  );
  assert.equal(
    (await pedir("POST", "/progress/start", { type: "tv", tmdbId: 1, season: 1, episode: "x" }))
      .status,
    400
  );
  const ok = await pedir("POST", "/progress/start", { type: "tv", tmdbId: 1, season: 1, episode: 2 });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.item.season, 1);
  assert.equal(ok.json.item.episode, 2);
});

test("progress/finish, position, item, episode e delete recusam NaN", async () => {
  assert.equal(
    (await pedir("POST", "/progress/finish", { type: "movie", tmdbId: "abc" })).status,
    400
  );
  assert.equal(
    (await pedir("POST", "/progress/position", { type: "movie", tmdbId: 1, position: "abc" })).status,
    400
  );
  assert.equal(
    (
      await pedir("POST", "/progress/position", {
        type: "movie",
        tmdbId: 1,
        position: 10,
        duration: "abc",
      })
    ).status,
    400
  );
  assert.equal(
    (
      await pedir("POST", "/progress/position", {
        type: "movie",
        tmdbId: 1,
        position: 10,
        season: "abc",
      })
    ).status,
    400
  );
  assert.equal(
    (await pedir("PATCH", "/progress/item", { type: "movie", tmdbId: "abc" })).status,
    400
  );
  assert.equal((await pedir("GET", "/progress/item?type=movie&tmdb=abc")).status, 400);
  assert.equal(
    (await pedir("GET", "/progress/episode?type=tv&tmdb=abc&season=1&episode=1")).status,
    400
  );
  assert.equal((await pedir("DELETE", "/progress/item?type=movie&tmdb=abc")).status, 400);

  const pos = await pedir("POST", "/progress/position", {
    type: "movie",
    tmdbId: 1,
    position: 10,
    duration: 100,
  });
  assert.equal(pos.status, 200);
  assert.equal(pos.json.item.position, 10);
});

test("comments: season/episode nao numericos viram null e nao NaN", async () => {
  const r = await pedir("GET", "/comments?type=movie&tmdbId=1&season=abc&episode=xyz");
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.json.comments));
});
