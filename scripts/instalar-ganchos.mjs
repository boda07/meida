// Instala (ou remove) o hook de pre-commit opcional do repo.
//
//   npm run hooks:instalar
//   node scripts/instalar-ganchos.mjs --remover
//
// So' muda `core.hooksPath` para `.githooks` no repo atual; nao mexe em hooks
// de outros repositorios nem corre em `npm install`.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOOK = path.join(RAIZ, ".githooks", "pre-commit");

function git(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { status: r.status ?? 1, saida: (r.stdout || "") + (r.stderr || "") };
}

const cwd = process.cwd();
const raiz = git(["rev-parse", "--show-toplevel"], cwd);
if (raiz.status !== 0) {
  console.error("Isto nao e' um repositorio git.");
  process.exit(1);
}
const repo = raiz.saida.trim();

if (process.argv.includes("--remover")) {
  const r = git(["config", "--unset", "core.hooksPath"], repo);
  if (r.status === 0) console.log("Hook removido (core.hooksPath desligado).");
  else console.log("Nao havia core.hooksPath para remover.");
} else {
  if (!fs.existsSync(HOOK)) {
    console.error("Falta o hook: " + HOOK);
    process.exit(1);
  }
  if (process.platform !== "win32") {
    try {
      fs.chmodSync(HOOK, 0o755);
    } catch {
      /* melhor esforco */
    }
  }
  const r = git(["config", "core.hooksPath", ".githooks"], repo);
  if (r.status !== 0) {
    console.error("Nao consegui configurar core.hooksPath:\n" + r.saida.trim());
    process.exit(1);
  }
  console.log("Hook de pre-commit instalado: core.hooksPath=.githooks");
  console.log("Corre git diff --cached --check, CJK e ESLint so' nos ficheiros em stage.");
  console.log("Para desligar: node scripts/instalar-ganchos.mjs --remover");
}
