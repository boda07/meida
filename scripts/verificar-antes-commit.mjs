// Verificacao barata de pre-commit, so' sobre os ficheiros em stage:
//   1. git diff --cached --check (espacos em branco);
//   2. node scripts/verificar-cjk.mjs nos ficheiros de texto alterados;
//   3. ESLint nos ficheiros .js/.mjs/.cjs/.jsx alterados.
//
// Opcional: instalar com `npm run hooks:instalar` (core.hooksPath=.githooks).
// Sem instalacao, corre-se a mao: `node scripts/verificar-antes-commit.mjs`.
// Le o indice do git (o que vai no commit), mas o CJK/ESLint leem o ficheiro
// atual do disco (um `git add -p` com versao parcial nao e' reescrito).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ESLINT = path.join(RAIZ, "node_modules", "eslint", "bin", "eslint.js");
const VERIFICAR_CJK = path.join(RAIZ, "scripts", "verificar-cjk.mjs");

const EXT_LINT = /\.(?:js|mjs|cjs|jsx)$/i;
const EXT_BINARIAS =
  /\.(?:png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|pdf|zip|gz|7z|exe|dll|node|mp4|webm|mov|mp3|wav|ogg|jar|wasm)$/i;

function correr(cmd, args, opcoes = {}) {
  const r = spawnSync(cmd, args, {
    encoding: "utf8",
    timeout: 120000,
    ...opcoes,
  });
  return {
    status: r.status ?? 1,
    saida: (r.stdout || "") + (r.stderr || ""),
    erro: r.error,
  };
}

function git(args, cwd) {
  return correr("git", ["-c", "core.quotepath=false", ...args], { cwd });
}

/** Ficheiros de texto que existem no disco e nao sao binarios. */
export function ficheirosDeTexto(ficheiros, cwd = process.cwd()) {
  const saida = [];
  for (const f of ficheiros) {
    if (EXT_BINARIAS.test(f)) continue;
    const cheio = path.join(cwd, f);
    try {
      const stat = fs.statSync(cheio);
      if (!stat.isFile()) continue;
      const fd = fs.openSync(cheio, "r");
      const buf = Buffer.alloc(Math.min(8000, stat.size));
      try {
        fs.readSync(fd, buf, 0, buf.length, 0);
      } finally {
        fs.closeSync(fd);
      }
      if (buf.includes(0)) continue; // binario sem extensao conhecida
      saida.push(f);
    } catch {
      // desapareceu entre o diff e a leitura: ignora
    }
  }
  return saida;
}

/** So' os ficheiros que o ESLint sabe ler e que existem no disco. */
export function ficheirosParaLint(ficheiros, cwd = process.cwd()) {
  return ficheiros.filter((f) => {
    if (!EXT_LINT.test(f) || f.endsWith(".d.ts")) return false;
    try {
      return fs.statSync(path.join(cwd, f)).isFile();
    } catch {
      return false;
    }
  });
}

export function ficheirosEmStage(cwd = process.cwd()) {
  const r = git(["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"], cwd);
  if (r.status !== 0) return { ok: false, erro: r.saida || r.erro?.message || "git diff falhou", ficheiros: [] };
  return {
    ok: true,
    ficheiros: r.saida.split("\0").map((s) => s.trim()).filter(Boolean),
  };
}

export function verificar({ cwd = process.cwd(), log = console.log, err = console.error } = {}) {
  const base = git(["rev-parse", "--show-toplevel"], cwd);
  if (base.status !== 0) {
    err("[pre-commit] isto nao e' um repositorio git.");
    return 1;
  }

  // 1) Espacos em branco no que vai a commit (equivalente a `git diff --check`).
  const check = git(["diff", "--cached", "--check"], cwd);
  if (check.status !== 0) {
    err("[pre-commit] git diff --cached --check encontrou problemas:");
    const texto = (check.saida || "").trim();
    if (texto) err(texto);
    return 1;
  }
  log("[pre-commit] git diff --cached --check OK");

  const { ok, erro, ficheiros } = ficheirosEmStage(cwd);
  if (!ok) {
    err("[pre-commit] nao consegui listar os ficheiros em stage: " + erro);
    return 1;
  }
  if (!ficheiros.length) {
    log("[pre-commit] nada em stage.");
    return 0;
  }

  // 2) CJK / UTF-8 partido nos ficheiros de texto alterados.
  const texto = ficheirosDeTexto(ficheiros, cwd);
  if (texto.length) {
    const cjk = correr(process.execPath, [VERIFICAR_CJK, ...texto], { cwd });
    if (cjk.status !== 0) {
      err("[pre-commit] CJK/UTF-8 partido encontrado:");
      if (cjk.saida) err(cjk.saida.trim());
      return 1;
    }
    log(`[pre-commit] CJK/encoding OK (${texto.length} ficheiro(s))`);
  } else {
    log("[pre-commit] CJK/encoding: sem ficheiros de texto em stage");
  }

  // 3) ESLint so' nos JS/JSX alterados.
  const js = ficheirosParaLint(ficheiros, cwd);
  if (js.length) {
    if (!fs.existsSync(ESLINT)) {
      err("[pre-commit] falta o ESLint da raiz; corre `npm install`.");
      return 1;
    }
    const lint = correr(process.execPath, [ESLINT, ...js], { cwd });
    if (lint.status !== 0) {
      err("[pre-commit] ESLint falhou nos ficheiros alterados:");
      if (lint.saida) err(lint.saida.trim());
      return 1;
    }
    log(`[pre-commit] ESLint OK (${js.length} ficheiro(s))`);
  } else {
    log("[pre-commit] ESLint: sem ficheiros JS/JSX em stage");
  }
  return 0;
}

const executadoDiretamente =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (executadoDiretamente) {
  process.exitCode = verificar();
}
