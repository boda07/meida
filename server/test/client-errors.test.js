// Erros reais do cliente no log do servidor.
//
// Testa o endpoint a sério (Express + fetch), não uma cópia da lógica:
//   - um erro de cliente válido vai para o JSONL com tag `cliente`;
//   - texto do utilizador (query de pesquisa, username, comentário, token,
//     campos extra) nunca chega ao log;
//   - falhas de chunk entram como `chunk`;
//   - corpo inválido dá 400 e não escreve nada;
//   - 30 pedidos por minuto por IP; o 31.º dá 429 e outro IP continua a passar.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";

const DB_DIR = mkdtempSync(join(tmpdir(), "meida-erros-cliente-"));
// O `log.js` lê `DB_DIR` quando é importado: tem de estar definido antes.
process.env.DB_DIR = DB_DIR;

const { clientErrorsRouter } = await import("../src/routes/clientErrors.js");
const { LIMITE_CLIENTE_POR_MINUTO } = await import("../src/services/errosCliente.js");

const app = express();
// No servidor real o `TRUST_PROXY` é configurável; aqui serve para isolar o
// limite por IP com `X-Forwarded-For` sem esperar 60 s.
app.set("trust proxy", 1);
app.use(express.json({ limit: "400kb" }));
app.use("/api", clientErrorsRouter);

let servidor;
let base;
before(async () => {
  servidor = await new Promise((ok) => {
    const s = app.listen(0, "127.0.0.1", () => ok(s));
  });
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  await new Promise((ok) => {
    servidor.close(ok);
    servidor.closeAllConnections?.();
  });
  try {
    rmSync(DB_DIR, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  } catch {
    /* já foi */
  }
});

function lerLog() {
  const dir = join(DB_DIR, "logs");
  let nomes;
  try {
    nomes = readdirSync(dir).filter((n) => n.endsWith(".log"));
  } catch {
    return [];
  }
  return nomes
    .flatMap((n) => readFileSync(join(dir, n), "utf8").split(/\r?\n/).filter(Boolean))
    .map((linha) => JSON.parse(linha));
}

let seqIp = 0;
const ipNovo = () => `203.0.113.${++seqIp}`;

async function enviar(corpo, ip = ipNovo()) {
  const r = await fetch(`${base}/api/client-errors`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(8000),
  });
  return {
    status: r.status,
    headers: r.headers,
    corpo: await r.json().catch(() => null),
  };
}

test("um erro válido é guardado no log com tag cliente", async () => {
  const antes = lerLog().length;
  const r = await enviar({
    tipo: "erro",
    nome: "TypeError",
    mensagem: "Cannot read properties of null (reading 'play')",
    stack:
      "TypeError: Cannot read properties of null\n at tocar (https://app.local/assets/Player-abc.js?v=1:10:2)",
    rota: "/details",
    origem: "https://app.local/assets/Player-abc.js?token=xyz",
    linha: 10,
    coluna: 2,
  });
  assert.equal(r.status, 200);
  assert.deepEqual(r.corpo, { ok: true });

  const logs = lerLog();
  assert.equal(logs.length, antes + 1);
  const ultimo = logs.at(-1);
  assert.equal(ultimo.tag, "cliente");
  assert.equal(ultimo.level, "error");
  assert.equal(ultimo.meta.tipo, "erro");
  assert.equal(ultimo.meta.nome, "TypeError");
  assert.equal(ultimo.meta.rota, "/details");
  assert.equal(ultimo.meta.origem, "/assets/Player-abc.js");
  assert.equal(ultimo.meta.linha, 10);
  assert.equal(ultimo.meta.coluna, 2);
  assert.match(ultimo.meta.mensagem, /Cannot read properties of null/);
  assert.match(ultimo.meta.stack, /\/assets\/Player-abc\.js:10:2/);
  assert.ok(!JSON.stringify(ultimo).includes("token=xyz"));
  assert.match(ultimo.msg, /^erro em \/details: TypeError$/);
});

test("o log não guarda texto do utilizador nem campos extra", async () => {
  const r = await enviar({
    tipo: "erro",
    nome: "TypeError<script>alert(1)</script>",
    mensagem:
      "GET https://app.local/api/search?q=segredo1 falhou em /u/nome_secreto e /details/movie/550?x=1 com Bearer eyJaaaaaaaa.bbbbbbbb.cccccccc",
    stack:
      "Error: x\n at f (https://app.local/assets/Player-abc.js?t=segredo2:10:5)\n at /u/nome_secreto",
    rota: "/u/nome_secreto?x=1",
    origem: "https://app.local/assets/Onboarding-abc.js?token=segredo3",
    linha: "nao-e-numero",
    texto: "comentario privado do utilizador",
    usuario: "white",
    token: "segredo4",
  });
  assert.equal(r.status, 200);

  const ultimo = lerLog().at(-1);
  const bruto = JSON.stringify(ultimo);
  assert.ok(!/segredo/.test(bruto), bruto);
  assert.ok(!/nome_secreto/.test(bruto), bruto);
  assert.ok(!/comentario privado/.test(bruto), bruto);
  assert.ok(!/"white"/.test(bruto), bruto);
  assert.ok(!("texto" in ultimo.meta));
  assert.ok(!("usuario" in ultimo.meta));
  assert.ok(!("token" in ultimo.meta));
  assert.ok(!("linha" in ultimo.meta), "linha inválida não entra");
  assert.match(ultimo.meta.nome, /^[A-Za-z0-9_$.-]+$/);
  assert.equal(ultimo.meta.rota, "/u");
  assert.equal(ultimo.meta.origem, "/assets/Onboarding-abc.js");
  const urlLog = new URL(
    ultimo.meta.mensagem.split(/\s+/).find((p) => /^https?:\/\//.test(p)) || "https://invalido.local"
  );
  assert.equal(urlLog.origin, "https://app.local");
  assert.equal(urlLog.pathname, "/api/search");
  assert.equal(urlLog.search, "");
  assert.ok(ultimo.meta.mensagem.includes("/u/"));
  assert.ok(ultimo.meta.mensagem.includes("[token]"));
  assert.ok(!ultimo.meta.mensagem.includes("?q="));
  assert.match(ultimo.meta.stack, /\/assets\/Player-abc\.js:10:5/);
  assert.ok(!ultimo.meta.stack.includes("segredo2"));

  // A origem também pode vir de um caminho com username: fica só o prefixo.
  const r2 = await enviar({
    tipo: "erro",
    nome: "Error",
    origem: "https://app.local/u/outro_nome/player.js?token=segredo5",
  });
  assert.equal(r2.status, 200);
  const ultimo2 = lerLog().at(-1);
  assert.equal(ultimo2.meta.origem, "/u/");
  assert.ok(!JSON.stringify(ultimo2).includes("outro_nome"));
  assert.ok(!JSON.stringify(ultimo2).includes("segredo5"));
});

test("falha de chunk e' aceite como tipo chunk", async () => {
  const r = await enviar({
    tipo: "chunk",
    nome: "ChunkLoadError",
    mensagem: "Loading chunk 42 failed.",
    rota: "/",
    origem: "/assets/Onboarding-abc.js",
  });
  assert.equal(r.status, 200);
  const ultimo = lerLog().at(-1);
  assert.equal(ultimo.meta.tipo, "chunk");
  assert.equal(ultimo.meta.origem, "/assets/Onboarding-abc.js");
  assert.match(ultimo.msg, /^chunk em \/: ChunkLoadError$/);
});

test("relatorio invalido da 400 e nao escreve log", async () => {
  const antes = lerLog().length;
  const r = await enviar({ tipo: "inventado", mensagem: "x" });
  assert.equal(r.status, 400);
  assert.equal(r.corpo?.code, "relatorio-invalido");
  const r2 = await enviar(["nao", "e", "objeto"]);
  assert.equal(r2.status, 400);
  assert.equal(lerLog().length, antes);
});

test("rate limit: 30 por minuto por IP; o 31.o e' 429 e outro IP passa", async () => {
  const ip = "198.51.100.77";
  const antes = lerLog().length;
  for (let n = 1; n <= LIMITE_CLIENTE_POR_MINUTO; n++) {
    const r = await enviar({ tipo: "erro", nome: "TypeError", mensagem: "x" }, ip);
    assert.equal(r.status, 200, `pedido ${n}`);
  }
  const bloqueado = await enviar({ tipo: "erro", nome: "TypeError", mensagem: "x" }, ip);
  assert.equal(bloqueado.status, 429);
  assert.ok(Number(bloqueado.headers.get("retry-after")) > 0);
  assert.equal(lerLog().length, antes + LIMITE_CLIENTE_POR_MINUTO);

  const outro = await enviar({ tipo: "erro", nome: "TypeError", mensagem: "x" });
  assert.equal(outro.status, 200);
  assert.equal(lerLog().length, antes + LIMITE_CLIENTE_POR_MINUTO + 1);
});
