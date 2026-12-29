// Hook de pre-commit opcional: corre check de espacos, CJK e ESLint so' no que
// esta' em stage. Testa o script a serio dentro de repositorios git temporarios.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOOK_SCRIPT = path.join(RAIZ, "scripts", "verificar-antes-commit.mjs");
const INSTALADOR = path.join(RAIZ, "scripts", "instalar-ganchos.mjs");

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhou++;
    console.log("  FALHA " + nome + (extra ? "  ->  " + String(extra).slice(0, 500) : ""));
  }
}

function criarRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-gancho-"));
  const git = (args) => spawnSync("git", args, { cwd: dir, encoding: "utf8", timeout: 20000 });
  const r1 = git(["init", "-q"]);
  if (r1.status !== 0) throw new Error("git init falhou: " + (r1.stderr || r1.stdout));
  git(["config", "user.email", "teste@example.invalid"]);
  git(["config", "user.name", "Teste"]);
  git(["config", "commit.gpgsign", "false"]);
  // Config minima do ESLint para o repo temporario (o binario e' o da raiz).
  fs.writeFileSync(
    path.join(dir, "eslint.config.mjs"),
    'export default [{ rules: { "no-unused-vars": "error" } }];\n'
  );
  return { dir, git };
}

function escrever(dir, ficheiro, conteudo) {
  const cheio = path.join(dir, ficheiro);
  fs.mkdirSync(path.dirname(cheio), { recursive: true });
  fs.writeFileSync(cheio, conteudo);
}

function correrHook(dir) {
  const r = spawnSync(process.execPath, [HOOK_SCRIPT], {
    cwd: dir,
    encoding: "utf8",
    timeout: 60000,
  });
  return { status: r.status ?? 1, saida: (r.stdout || "") + (r.stderr || "") };
}

const repos = [];
try {
  console.log("");
  console.log("  1) ficheiro limpo em stage passa");

  {
    const { dir, git } = criarRepo();
    repos.push(dir);
    escrever(dir, "ok.js", "export const ola = 1;\n");
    git(["add", "-A"]);
    const r = correrHook(dir);
    ok_("exit 0", r.status === 0, r.saida);
    ok_("corre o check de espacos", r.saida.includes("git diff --cached --check OK"), r.saida);
    ok_("corre CJK e ESLint", r.saida.includes("CJK") && r.saida.includes("ESLint OK"), r.saida);
  }

  console.log("");
  console.log("  2) ESLint so' nos ficheiros alterados");

  {
    const { dir, git } = criarRepo();
    repos.push(dir);
    escrever(dir, "ok.js", "export const ola = 1;\n");
    escrever(dir, "solto.js", "const naoUsadoSolto = 1;\n"); // nao vai para stage
    git(["add", "ok.js", "eslint.config.mjs"]);
    const r = correrHook(dir);
    ok_("ficheiro nao staged com erro de lint nao bloqueia", r.status === 0, r.saida);

    escrever(dir, "mau.js", "const naoUsado = 1;\n");
    git(["add", "mau.js"]);
    const r2 = correrHook(dir);
    ok_("JS em stage com erro de lint bloqueia (exit 1)", r2.status === 1, r2.saida);
    ok_("mostra o erro do ESLint", r2.saida.includes("no-unused-vars") && r2.saida.includes("mau.js"), r2.saida);
  }

  {
    const { dir, git } = criarRepo();
    repos.push(dir);
    escrever(dir, "mau.js", "const naoUsado = 1;\n");
    escrever(dir, "nota.md", "# titulo\n");
    git(["add", "mau.js", "nota.md"]);
    const r = correrHook(dir);
    ok_("so' o .js em stage e' lintado", r.status === 1 && r.saida.includes("mau.js") && !r.saida.includes("nota.md"), r.saida);
  }

  console.log("");
  console.log("  3) espacos em branco e CJK bloqueiam");

  {
    const { dir, git } = criarRepo();
    repos.push(dir);
    escrever(dir, "mau.md", "linha com espaco   \n");
    git(["add", "mau.md"]);
    const r = correrHook(dir);
    ok_("espaco no fim da linha bloqueia", r.status === 1 && r.saida.includes("mau.md") && r.saida.includes("whitespace"), r.saida);
  }

  {
    const { dir, git } = criarRepo();
    repos.push(dir);
    // CJK gerado em runtime: o proprio teste fica ASCII.
    const cjk = String.fromCodePoint(0x4e2d);
    escrever(dir, "nota.md", "# titulo\n" + cjk + "\n");
    git(["add", "nota.md"]);
    const r = correrHook(dir);
    ok_("CJK em ficheiro de texto bloqueia", r.status === 1 && /SUJO|CJK/.test(r.saida), r.saida);
  }

  console.log("");
  console.log("  4) ficheiros binarios em stage sao ignorados pelo CJK");

  {
    const { dir, git } = criarRepo();
    repos.push(dir);
    fs.writeFileSync(path.join(dir, "imagem.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]));
    git(["add", "imagem.png"]);
    const r = correrHook(dir);
    ok_("binario conhecido nao vai ao verificador de CJK", r.status === 0 && r.saida.includes("sem ficheiros de texto"), r.saida);
  }

  console.log("");
  console.log("  5) instalador opcional e wiring");

  {
    const { dir } = criarRepo();
    repos.push(dir);
    const r = spawnSync(process.execPath, [INSTALADOR], { cwd: dir, encoding: "utf8", timeout: 20000 });
    const cfg = spawnSync("git", ["config", "--get", "core.hooksPath"], { cwd: dir, encoding: "utf8" });
    ok_("instalador liga core.hooksPath=.githooks", r.status === 0 && cfg.stdout.trim() === ".githooks", r.stdout + r.stderr + cfg.stdout);
    const rem = spawnSync(process.execPath, [INSTALADOR, "--remover"], { cwd: dir, encoding: "utf8", timeout: 20000 });
    const cfg2 = spawnSync("git", ["config", "--get", "core.hooksPath"], { cwd: dir, encoding: "utf8" });
    ok_("--remover desliga core.hooksPath", rem.status === 0 && cfg2.status !== 0, rem.stdout + rem.stderr);
  }

  {
    const hook = fs.readFileSync(path.join(RAIZ, ".githooks", "pre-commit"), "utf8");
    const pkg = JSON.parse(fs.readFileSync(path.join(RAIZ, "package.json"), "utf8"));
    ok_(".githooks/pre-commit chama o script", /verificar-antes-commit\.mjs/.test(hook));
    ok_("package.json tem hooks:instalar", /node scripts\/instalar-ganchos\.mjs/.test(pkg.scripts["hooks:instalar"] || ""));
    ok_("o hook nao e' instalado automaticamente no npm install", !/postinstall|prepare/.test(JSON.stringify(Object.keys(pkg.scripts))));
  }
} finally {
  for (const dir of repos) {
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
    } catch {
      /* fica no temp */
    }
  }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
