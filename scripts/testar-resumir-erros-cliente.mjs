// Resumo dos erros de cliente no log do servidor.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  formatarResumo,
  resumirErrosCliente,
} from "./resumir-erros-cliente.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "scripts", "resumir-erros-cliente.mjs");

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhou++;
    console.log("  FALHA " + nome + (extra ? "  ->  " + extra : ""));
  }
}

console.log("");
console.log("  1) agrupa por tipo, rota e mensagem");
{
  const log = [
    JSON.stringify({ t: "2026-12-29T10:00:00.000", tag: "api", level: "info", msg: "ignorado" }),
    "linha estragada",
    JSON.stringify({
      t: "2026-12-29T10:00:01.000",
      level: "error",
      tag: "cliente",
      msg: "chunk em /: ChunkLoadError",
      meta: { tipo: "chunk", nome: "ChunkLoadError", rota: "/", mensagem: "Loading chunk 42 failed.", origem: "/assets/Onboarding-abc.js" },
    }),
    JSON.stringify({
      t: "2026-12-29T10:00:02.000",
      level: "error",
      tag: "cliente",
      msg: "chunk em /: ChunkLoadError",
      meta: { tipo: "chunk", nome: "ChunkLoadError", rota: "/", mensagem: "Loading chunk 42 failed.", origem: "/assets/Onboarding-def.js" },
    }),
    JSON.stringify({
      t: "2026-12-29T10:00:03.000",
      level: "error",
      tag: "cliente",
      msg: "erro em /details: TypeError",
      meta: { tipo: "erro", nome: "TypeError", rota: "/details", mensagem: "Cannot read properties of null", stack: "" },
    }),
    JSON.stringify({
      t: "2026-12-29T10:00:04.000",
      level: "error",
      tag: "cliente",
      msg: "erro em /details: TypeError",
      meta: { tipo: "erro", nome: "TypeError", rota: "/details", mensagem: "Cannot read properties of null", stack: "" },
    }),
    JSON.stringify({
      t: "2026-12-29T10:00:05.000",
      level: "error",
      tag: "cliente",
      msg: "erro em /search: Error",
      meta: { tipo: "erro", nome: "Error", rota: "/search" },
    }),
  ].join("\n");

  const r = resumirErrosCliente(log);
  ok_("conta so' os registos tag=cliente", r.total === 5, String(r.total));
  ok_("conta linhas invalidas (mas nao rebenta)", r.invalidas === 1, String(r.invalidas));
  ok_("3 grupos: chunk / e erro /details e erro /search", r.grupos.length === 3, JSON.stringify(r.grupos.map((g) => [g.tipo, g.rota])));
  const chunk = r.grupos.find((g) => g.tipo === "chunk");
  ok_("chunk agrupado por tipo+rota+mensagem com contagem", chunk.contagem === 2 && chunk.rota === "/" && chunk.mensagem === "Loading chunk 42 failed.", JSON.stringify(chunk));
  ok_("guarda a origem mais recente", chunk.origem === "/assets/Onboarding-def.js", chunk.origem);
  ok_("ultima hora atualizada", chunk.ultima === "2026-12-29T10:00:02.000", chunk.ultima);
  const detalhe = r.grupos.find((g) => g.rota === "/details");
  ok_("erro /details agrupado 2x", detalhe.contagem === 2 && detalhe.nome === "TypeError", JSON.stringify(detalhe));
  const semMsg = r.grupos.find((g) => g.rota === "/search");
  ok_("mensagem em falta vira (sem mensagem)", semMsg.mensagem === "(sem mensagem)", semMsg.mensagem);
  ok_("ordenado por contagem decrescente", r.grupos[0].contagem >= r.grupos[1].contagem && r.grupos[1].contagem >= r.grupos[2].contagem);
}

console.log("");
console.log("  2) formato em arvore tipo -> rota -> mensagem");
{
  const r = resumirErrosCliente(
    JSON.stringify({ t: "2026-12-29T10:42:11.000", tag: "cliente", meta: { tipo: "chunk", nome: "ChunkLoadError", rota: "/", mensagem: "Loading chunk 42 failed.", origem: "/assets/Onboarding-abc.js" } }) +
      "\n" +
      JSON.stringify({ t: "2026-12-29T10:43:00.000", tag: "cliente", meta: { tipo: "chunk", nome: "ChunkLoadError", rota: "/", mensagem: "Loading chunk 42 failed." } })
  );
  const txt = formatarResumo(r, ["server/data/logs/2026-12-29.log"]);
  ok_("mostra o ficheiro", txt.includes("server/data/logs/2026-12-29.log"));
  ok_("mostra total", txt.includes("2 erro(s) de cliente"));
  ok_("mostra tipo, rota, contagem e mensagem", /chunk — 2/.test(txt) && /\/ — 2/.test(txt) && /2x\s+ChunkLoadError: Loading chunk 42 failed\./.test(txt), txt);
  ok_("mostra hora e origem", txt.includes("ultima 10:43:00") && txt.includes("/assets/Onboarding-abc.js"), txt);
  const vazio = formatarResumo(resumirErrosCliente('{"tag":"api"}'), []);
  ok_("log sem erros de cliente diz isso", vazio.includes("Sem erros de cliente"));
}

console.log("");
console.log("  3) CLI: ficheiro, pasta (ultimo ou --todos) e --json");
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-resumir-log-"));
  try {
    const ontem = path.join(dir, "2026-12-28.log");
    const hoje = path.join(dir, "2026-12-29.log");
    fs.writeFileSync(
      ontem,
      JSON.stringify({ t: "2026-12-28T09:00:00.000", tag: "cliente", meta: { tipo: "erro", nome: "Error", rota: "/", mensagem: "Ontem" } }) + "\n"
    );
    fs.writeFileSync(
      hoje,
      JSON.stringify({ t: "2026-12-29T10:00:00.000", tag: "cliente", meta: { tipo: "erro", nome: "TypeError", rota: "/details", mensagem: "Hoje" } }) + "\n" +
        JSON.stringify({ t: "2026-12-29T10:01:00.000", tag: "api", level: "info", msg: "nao entra" }) + "\n"
    );
    const correr = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: RAIZ, encoding: "utf8", timeout: 15000 });

    const rUltimo = correr([dir]);
    ok_("pasta sem --todos le so' o ultimo .log (exit 0)", rUltimo.status === 0 && rUltimo.stdout.includes("Hoje") && !rUltimo.stdout.includes("Ontem"), rUltimo.stdout + rUltimo.stderr);
    ok_("nao mostra registos de outras tags", !rUltimo.stdout.includes("nao entra"));

    const rTodos = correr([dir, "--todos"]);
    ok_("--todos junta os dois dias", rTodos.status === 0 && rTodos.stdout.includes("Hoje") && rTodos.stdout.includes("Ontem"), rTodos.stdout);

    const rJson = correr([hoje, "--json"]);
    const dados = JSON.parse(rJson.stdout);
    ok_("--json devolve grupos e total", rJson.status === 0 && dados.total === 1 && dados.grupos[0].mensagem === "Hoje" && dados.grupos[0].rota === "/details", rJson.stdout);

    const rFicheiro = correr([ontem]);
    ok_("aceita um ficheiro diretamente", rFicheiro.status === 0 && rFicheiro.stdout.includes("Ontem") && !rFicheiro.stdout.includes("Hoje"));

    const rFalta = correr([path.join(dir, "nao-existe.log")]);
    ok_("caminho inexistente sai 1 com mensagem", rFalta.status === 1 && rFalta.stderr.includes("Nao encontrei o log"), rFalta.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
