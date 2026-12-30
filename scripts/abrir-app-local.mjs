// Abre a app local para teste manual, sem tocar na base real nem no FadeHost.
//
// Porque existe: para ver um fluxo no browser com uma conta e' preciso um
// servidor local. Usar o servidor de desenvolvimento (`npm run dev:server`) cai
// na base real (`server/data`); usar o build servido localmente com o
// `runtime-config.json` do repo manda login/biblioteca para o FadeHost; e
// reutilizar uma porta antiga pode apanhar um service worker com um bundle
// velho em cache. Este script faz tudo numa receita so':
//
//   - constroi a web (salvo `--sem-build`);
//   - copia `web/dist` para uma pasta temporaria e escreve la um
//     `runtime-config.json` vazio (`VITE_API_BASE` e `VITE_REMOTE_DATA_BASE`);
//   - arranca o servidor com `DB_DIR` temporario, `SERVE_WEB=1` e uma porta
//     livre nova (origem nova => sem service worker antigo);
//   - semeia a conta de teste (`semear-conta-teste.mjs`) e imprime URL,
//     utilizador e password;
//   - abre o browser na pagina de login (salvo `--sem-abrir`);
//   - com Ctrl+C (ou SIGTERM) para o servidor e apaga a pasta temporaria.
//
// Uso:
//   node scripts/abrir-app-local.mjs
//   npm run abrir:local
//   node scripts/abrir-app-local.mjs --sem-build --sem-abrir
//   node scripts/abrir-app-local.mjs --username=teste --password=senha-teste-123
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { semearContaTeste } from "./semear-conta-teste.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DORMIR = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(nome, omissao) {
  const prefixo = `--${nome}=`;
  const achado = process.argv.find((a) => a.startsWith(prefixo));
  return achado ? achado.slice(prefixo.length) : omissao;
}

function portaLivre() {
  return new Promise((res, rej) => {
    const s = net.createServer();
    s.on("error", rej);
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
}

async function lerSaude(base, limiteMs) {
  const fim = Date.now() + limiteMs;
  while (Date.now() < fim) {
    try {
      const r = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2500) });
      if (r.ok) return await r.json();
    } catch {
      // Ainda a arrancar.
    }
    await DORMIR(250);
  }
  return null;
}

function construirWeb() {
  const vite = path.join(RAIZ, "web", "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(vite)) {
    console.error("[abrir-app-local] falta o Vite em web/node_modules. Corre `npm --prefix web install`.");
    return false;
  }
  console.log("[abrir-app-local] a construir web/dist...");
  const r = spawnSync(process.execPath, [vite, "build"], {
    cwd: path.join(RAIZ, "web"),
    encoding: "utf8",
    timeout: 120000,
  });
  if (r.error || r.status !== 0) {
    console.error("[abrir-app-local] build falhou:");
    console.error((r.stderr || r.stdout || r.error?.message || "").split(/\r?\n/).slice(-12).join("\n"));
    return false;
  }
  return true;
}

function apagarPasta(dir) {
  if (!dir) return;
  for (let i = 0; i < 8; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      // No Windows a base/browser pode ainda estar a largar o ficheiro.
    }
  }
}

function matarProcesso(proc) {
  if (!proc || !proc.pid || proc.exitCode !== null) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      proc.kill("SIGKILL");
    }
  } catch {
    // Ja' morreu.
  }
}

function abrirNoNavegador(url) {
  try {
    let filho;
    if (process.platform === "win32") {
      filho = spawn("cmd", ["/c", "start", "", url], {
        stdio: "ignore",
        detached: true,
        windowsHide: true,
      });
    } else if (process.platform === "darwin") {
      filho = spawn("open", [url], { stdio: "ignore", detached: true });
    } else {
      filho = spawn("xdg-open", [url], { stdio: "ignore", detached: true });
    }
    filho.on("error", () => {});
    filho.unref();
  } catch {
    // Sem browser automatico: a URL fica impressa no ecra.
  }
}

async function principal() {
  const semBuild = process.argv.includes("--sem-build");
  const semAbrir = process.argv.includes("--sem-abrir");
  const username = arg("username", undefined);
  const password = arg("password", undefined);

  if (!semBuild && !construirWeb()) {
    process.exitCode = 1;
    return;
  }
  if (!fs.existsSync(path.join(RAIZ, "web", "dist", "index.html"))) {
    console.error(
      "[abrir-app-local] falta web/dist/index.html. Corre `npm run build` ou remove --sem-build."
    );
    process.exitCode = 1;
    return;
  }

  const porta = await portaLivre();
  const base = `http://127.0.0.1:${porta}`;
  const dirTmp = fs.mkdtempSync(path.join(os.tmpdir(), "meida-teste-manual-"));
  let servidor = null;
  let saidaServidor = "";
  let limpo = false;

  const limpar = async () => {
    if (limpo) return;
    limpo = true;
    if (servidor && servidor.exitCode === null) {
      await new Promise((res) => {
        let fim = false;
        const pronto = () => {
          if (fim) return;
          fim = true;
          res();
        };
        servidor.once("exit", pronto);
        try {
          servidor.kill();
        } catch {
          pronto();
        }
        setTimeout(pronto, 2500);
      });
      if (servidor.exitCode === null) matarProcesso(servidor);
    }
    try {
      servidor?.stdout?.destroy();
      servidor?.stderr?.destroy();
    } catch {
      // ignora
    }
    apagarPasta(dirTmp);
  };

  let aoSair = null;
  let aoTerminar = null;
  try {
    const distTmp = path.join(dirTmp, "dist");
    fs.cpSync(path.join(RAIZ, "web", "dist"), distTmp, { recursive: true });
    // A copia do dist leva o runtime-config vazio: contas, biblioteca e
    // comentarios ficam neste servidor temporario, nunca no FadeHost.
    fs.writeFileSync(
      path.join(distTmp, "runtime-config.json"),
      JSON.stringify({ VITE_API_BASE: "", VITE_REMOTE_DATA_BASE: "" })
    );

    servidor = spawn(process.execPath, ["src/index.js"], {
      cwd: path.join(RAIZ, "server"),
      env: {
        ...process.env,
        PORT: String(porta),
        HOST: "127.0.0.1",
        DB_DIR: path.join(dirTmp, "db"),
        SERVE_WEB: "1",
        WEB_DIST: distTmp,
        MEIDA_REMOTE_DATA_BASE: "",
        MEIDA_REMOTE_DATA_URL: "",
        JWT_SECRET: `teste-manual-${Date.now()}`,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const guardarLog = (d) => {
      saidaServidor += d.toString();
      if (saidaServidor.length > 12000) saidaServidor = saidaServidor.slice(-12000);
    };
    servidor.stdout.on("data", guardarLog);
    servidor.stderr.on("data", guardarLog);

    const caudaServidor = () =>
      saidaServidor
        .split(/\r?\n/)
        .filter((l) => /Error|FALHA|EADDR|SQLITE/i.test(l))
        .slice(-8)
        .join("\n");

    const saude = await lerSaude(base, 45000);
    if (!saude) {
      console.error("[abrir-app-local] o servidor temporario nao arrancou.");
      const cauda = caudaServidor();
      if (cauda) console.error(cauda);
      throw new Error("servidor nao respondeu a /api/health");
    }

    const conta = await semearContaTeste({ base, username, password });

    console.log("");
    console.log("MEIDA local para teste manual (base temporaria, sem FadeHost)");
    console.log(`  URL:        ${base}`);
    console.log(`  Login:      ${base}/login`);
    console.log(`  Utilizador: ${conta.username}`);
    // Password de teste publica (senha-fumo-123) ou a indicada em --password;
    // nunca se imprime `conta.password` (CodeQL js/clear-text-logging).
    console.log(`  Password:   ${password ? "(a indicada em --password)" : "senha-fumo-123"}`);
    console.log(
      `  Conta:      ${conta.biblioteca.length} titulos com nota >= 80, ${conta.watchlist.length} na watchlist, ${conta.progresso.length} no "Continua a ver"`
    );
    if (!saude.tmdbConfigured) {
      console.log(
        "  Aviso:      TMDB nao configurado (server/.env) — o catalogo e as fichas nao carregam da internet."
      );
    }
    console.log("  Ctrl+C para parar o servidor e apagar a base temporaria.");
    console.log("");

    if (!semAbrir) abrirNoNavegador(`${base}/login`);

    await new Promise((resolve) => {
      let terminado = false;
      const fim = (codigo, mensagem) => {
        if (terminado) return;
        terminado = true;
        if (mensagem) console.error(mensagem);
        process.exitCode = codigo;
        resolve();
      };
      aoSair = () => fim(0, "\n[abrir-app-local] a parar...");
      aoTerminar = (codigo, sinal) => {
        const cauda = caudaServidor();
        fim(
          1,
          `[abrir-app-local] o servidor terminou inesperadamente (codigo ${codigo}${sinal ? ", " + sinal : ""}).` +
            (cauda ? "\n" + cauda : "")
        );
      };
      process.once("SIGINT", aoSair);
      process.once("SIGTERM", aoSair);
      if (process.platform === "win32") process.once("SIGBREAK", aoSair);
      servidor.once("exit", aoTerminar);
    });
  } catch (e) {
    console.error("[abrir-app-local] erro: " + (e?.message || e));
    process.exitCode = 1;
  } finally {
    if (aoSair) {
      process.removeListener("SIGINT", aoSair);
      process.removeListener("SIGTERM", aoSair);
      if (process.platform === "win32") process.removeListener("SIGBREAK", aoSair);
    }
    if (aoTerminar) servidor?.removeListener("exit", aoTerminar);
    await limpar();
    console.log("[abrir-app-local] servidor parado e base temporaria apagada.");
  }
}

principal().catch((e) => {
  console.error("[abrir-app-local] erro inesperado: " + (e?.stack || e));
  process.exitCode = 1;
});
