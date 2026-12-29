// Testes do sub/dub por episodio.
//
// A lista vem do `embed_ids` que o Anikoto ja' guarda por serie. O teste
// escreve a linha a mao e confirma o mapeamento — sem rede, sem depender do
// site estar de pe'.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "meida-audios-"));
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

const { db } = await import("../src/db/index.js");
const { audiosAnikoto } = await import("../src/services/anikoto.js");

test("audios: le sub/dub guardados por episodio", async () => {
  db.prepare(
    `INSERT INTO anikoto_series
       (anikoto_id, mal_id, ani_id, titulo, embed_ids, ultima_pagina, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    101,
    555,
    null,
    "Teste",
    JSON.stringify({
      1: { sub: "a", dub: null },
      2: { sub: "b", dub: "c" },
      3: { sub: null, dub: null },
    }),
    1,
    new Date().toISOString()
  );

  assert.deepEqual(await audiosAnikoto({ mal: 555 }), [
    { episode: 1, sub: true, dub: false },
    { episode: 2, sub: true, dub: true },
  ]);
});

test("audios: titulo desconhecido devolve lista vazia", async () => {
  assert.deepEqual(await audiosAnikoto({ mal: 999999 }), []);
});
