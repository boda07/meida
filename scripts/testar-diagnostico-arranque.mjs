import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as espera } from "node:timers/promises";
import diagnostico from "../electron/diagnostico-arranque.cjs";
import { marcarArranque, medirPedidoArranque } from "../web/src/lib/temposArranque.js";

const pasta = await mkdtemp(path.join(os.tmpdir(), "meida-tempos-"));
try {
  const logger = diagnostico.diagnosticoArranque(pasta);
  const env = logger.abrir();
  logger.marcar("app-ready");
  const local = new URL("http://127.0.0.1:5175/");
  globalThis.window = {
    location: local,
    electronAPI: { registarArranque: logger.receberWeb },
  };
  marcarArranque("home-filas");
  marcarArranque("home-filas");
  const segredo = "valor-privado-de-teste";
  medirPedidoArranque("/api/catalog", new URL(`/api/catalog?api_key=${segredo}`, local))(200);
  medirPedidoArranque("/api/auth/me", new URL(`https://outro.invalid/api/auth/me?token=${segredo}`))(401);
  assert.equal(medirPedidoArranque("/api/users/privado", local), null);
  marcarArranque("pedido", { pedido: segredo, destino: "remoto", status: 200, duracao: 1 });
  marcarArranque("pedido", { pedido: "logo", destino: segredo, status: 200, duracao: 1 });
  marcarArranque(segredo);

  let linhas = [];
  let texto = "";
  for (let i = 0; i < 50 && linhas.length < 4; i++) {
    await espera(25);
    texto = await readFile(env.MEIDA_TEMPOS_ARRANQUE_FICHEIRO, "utf8").catch(() => "");
    linhas = texto.trim().split("\n").filter(Boolean).map(JSON.parse);
  }
  assert.equal(linhas.length, 4);
  assert.ok(linhas.every((linha) => Number.isFinite(linha.ms) && linha.ms >= 0));
  assert.equal(linhas.filter((linha) => linha.evento === "home-filas").length, 1);
  assert.deepEqual(linhas.filter((linha) => linha.evento === "pedido").map(({ pedido, destino, status }) => [pedido, destino, status]), [
    ["catalog", "local", 200],
    ["auth/me", "remoto", 401],
  ]);
  assert.ok(!texto.includes(segredo));
} finally {
  delete globalThis.window;
  await rm(pasta, { recursive: true, force: true });
}
console.log("Tempos do Electron e do frontend, destino local/remoto e exclusão de dados privados verificados.");
