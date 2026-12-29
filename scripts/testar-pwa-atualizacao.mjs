// Regressao da PWA: um build novo tem de ativar o service worker e limpar o
// cache antigo, sem ficar preso ao bundle anterior.
//
// O teste usa o build real (`web/dist`) e um browser Edge/Chrome headless por
// CDP (WebSocket nativo do Node, sem Playwright/Puppeteer), servido por um
// servidor estatico local com `/api` neutro (nunca fala com o FadeHost):
//
//   1. Build A: abre `/login`, espera pelo service worker ativo e pelo precache.
//      O sw.js e' o gerado pelo VitePWA; so' se acrescenta uma entrada antiga
//      (`assets/antigo-velho.js`) para provar a limpeza no build seguinte.
//   2. Recarrega para a pagina ficar controlada pelo SW A. Semeia um cache
//      `workbox-precache-v1-*` antigo e confirma que existe.
//   3. Build B: copia o dist, troca a revisao do `index.html` no sw.js, remove
//      a entrada antiga e poem um `<meta name="x-meida-build" content="B">`.
//   4. Recarrega a pagina. O browser deteta o sw.js novo, o Workbox mostra o
//      estado `waiting`, o `useRegistarServiceWorker` pede SKIP_WAITING e
//      recarrega em `controlling`. A pagina passa a mostrar B, o SW novo fica
//      ativo e o precache perde a revisao antiga, o ficheiro antigo e o cache
//      v1; o cache atual tem a revisao nova.
//
// Uso:
//   node scripts/testar-pwa-atualizacao.mjs
//   node scripts/testar-pwa-atualizacao.mjs --sem-build
//   MEIDA_BROWSER=C:/caminho/chrome.exe node scripts/testar-pwa-atualizacao.mjs
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DORMIR = (ms) => new Promise((r) => setTimeout(r, ms));

let ok = 0;
let falhas = 0;
function verificar(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhas++;
    const texto = extra ? `  ->  ${String(extra).replace(/\s+/g, " ").slice(0, 300)}` : "";
    console.log("  FALHA " + nome + texto);
  }
}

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

function apagarPasta(dir) {
  if (!dir) return;
  for (let i = 0; i < 10; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      // No Windows o perfil do browser pode demorar a largar os ficheiros.
    }
  }
}

async function esperarSaida(proc, ms) {
  if (!proc || proc.exitCode !== null) return true;
  return Promise.race([
    new Promise((res) => proc.once("exit", () => res(true))),
    DORMIR(ms).then(() => false),
  ]);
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
    // ja morreu
  }
}

async function lerJson(url, timeout = 2000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

function construirWeb() {
  const vite = path.join(RAIZ, "web", "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(vite)) {
    console.error("[pwa] falta o Vite em web/node_modules. Corre `npm --prefix web install`.");
    return false;
  }
  console.log("[pwa] a construir web/dist...");
  const r = spawnSync(process.execPath, [vite, "build"], {
    cwd: path.join(RAIZ, "web"),
    encoding: "utf8",
    timeout: 120000,
  });
  if (r.error || r.status !== 0) {
    console.error("[pwa] build falhou:");
    console.error((r.stderr || r.stdout || r.error?.message || "").split(/\r?\n/).slice(-12).join("\n"));
    return false;
  }
  return true;
}

function encontrarBrowser() {
  const escolhido = (process.env.MEIDA_BROWSER || arg("browser", "")).trim();
  if (escolhido) {
    if (fs.existsSync(escolhido)) return escolhido;
    throw new Error(`MEIDA_BROWSER aponta para um ficheiro que nao existe: ${escolhido}`);
  }
  const pf = process.env.ProgramFiles || "C:/Program Files";
  const pf86 = process.env["ProgramFiles(x86)"] || "C:/Program Files (x86)";
  const local = process.env.LOCALAPPDATA || "";
  const candidatos =
    process.platform === "win32"
      ? [
          path.join(pf86, "Microsoft/Edge/Application/msedge.exe"),
          path.join(pf, "Microsoft/Edge/Application/msedge.exe"),
          path.join(pf, "Google/Chrome/Application/chrome.exe"),
          path.join(pf86, "Google/Chrome/Application/chrome.exe"),
          local && path.join(local, "Google/Chrome/Application/chrome.exe"),
          local && path.join(local, "Microsoft/Edge/Application/msedge.exe"),
        ]
      : [
          "/usr/bin/microsoft-edge",
          "/usr/bin/google-chrome",
          "/usr/bin/google-chrome-stable",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ];
  const achado = candidatos.filter(Boolean).find((p) => fs.existsSync(p));
  if (!achado) {
    throw new Error("nao encontrei Edge nem Chrome. Define MEIDA_BROWSER com o caminho do executavel.");
  }
  return achado;
}

/* ------------------------------------------------------------------------ */
/* Cliente CDP minimo (WebSocket nativo do Node 24)                         */
/* ------------------------------------------------------------------------ */

class Cdp {
  constructor(url, nome = "cdp") {
    this.url = url;
    this.nome = nome;
    this.id = 0;
    this.pendentes = new Map();
    this.fechado = false;
  }

  abrir() {
    return new Promise((res, rej) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      const timer = setTimeout(() => {
        try {
          ws.close();
        } catch {
          // ignora
        }
        rej(new Error(`timeout a abrir ${this.nome}`));
      }, 10000);
      ws.addEventListener("open", () => {
        clearTimeout(timer);
        res(this);
      });
      ws.addEventListener("error", () => {
        clearTimeout(timer);
        rej(new Error(`erro no WebSocket ${this.nome}`));
      });
      ws.addEventListener("message", (ev) => {
        let msg;
        try {
          msg = JSON.parse(typeof ev.data === "string" ? ev.data : String(ev.data));
        } catch {
          return;
        }
        if (!msg.id) return;
        const p = this.pendentes.get(msg.id);
        if (!p) return;
        this.pendentes.delete(msg.id);
        if (msg.error) p.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else p.res(msg.result);
      });
      ws.addEventListener("close", () => {
        this.fechado = true;
        for (const p of this.pendentes.values()) p.rej(new Error(`${this.nome} fechou`));
        this.pendentes.clear();
      });
    });
  }

  send(method, params = {}, timeout = 20000) {
    if (this.fechado) return Promise.reject(new Error(`${this.nome} fechado`));
    const id = ++this.id;
    return new Promise((res, rej) => {
      const timer = setTimeout(() => {
        this.pendentes.delete(id);
        rej(new Error(`timeout CDP ${method}`));
      }, timeout);
      this.pendentes.set(id, {
        res: (v) => {
          clearTimeout(timer);
          res(v);
        },
        rej: (e) => {
          clearTimeout(timer);
          rej(e);
        },
      });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (e) {
        clearTimeout(timer);
        this.pendentes.delete(id);
        rej(e);
      }
    });
  }

  fechar() {
    try {
      this.ws?.close();
    } catch {
      // ignora
    }
  }
}

/* ------------------------------------------------------------------------ */
/* Servidor estatico e duas versoes do build                                */
/* ------------------------------------------------------------------------ */

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function criarServidorEstatico() {
  let dist = "";
  const servidor = http.createServer((req, res) => {
    try {
      const u = new URL(req.url, "http://127.0.0.1");
      if (u.pathname.startsWith("/api/")) {
        const semSessao = u.pathname === "/api/auth/me";
        res.writeHead(semSessao ? 401 : 200, {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        });
        res.end(JSON.stringify(semSessao ? { error: "Nao autenticado." } : {}));
        return;
      }
      let rel = decodeURIComponent(u.pathname);
      if (rel === "/") rel = "/index.html";
      let ficheiro = path.join(dist, rel);
      if (!ficheiro.startsWith(dist)) {
        res.writeHead(403);
        res.end("403");
        return;
      }
      if ((!fs.existsSync(ficheiro) || !fs.statSync(ficheiro).isFile()) && !path.extname(rel)) {
        ficheiro = path.join(dist, "index.html"); // rotas SPA (/login, /details/...)
      }
      if (!fs.existsSync(ficheiro) || !fs.statSync(ficheiro).isFile()) {
        res.writeHead(404);
        res.end("404");
        return;
      }
      const dados = fs.readFileSync(ficheiro);
      const ext = path.extname(ficheiro).toLowerCase();
      res.writeHead(200, {
        "content-type": TIPOS[ext] || "application/octet-stream",
        "content-length": dados.length,
        // O sw.js tem de ser sempre revalidado para o build novo ser detetado.
        "cache-control": rel === "/sw.js" ? "no-store" : "no-cache",
      });
      res.end(dados);
    } catch (e) {
      res.writeHead(500);
      res.end("500 " + (e?.message || e));
    }
  });
  return {
    servidor,
    definirDist(d) {
      dist = d;
    },
  };
}

function prepararVersoes(dirTmp) {
  const distA = path.join(dirTmp, "dist-a");
  const distB = path.join(dirTmp, "dist-b");
  fs.cpSync(path.join(RAIZ, "web", "dist"), distA, { recursive: true });
  // Nunca apontar para o FadeHost num teste local.
  for (const d of [distA]) {
    fs.writeFileSync(
      path.join(d, "runtime-config.json"),
      JSON.stringify({ VITE_API_BASE: "", VITE_REMOTE_DATA_BASE: "" })
    );
  }

  const marcarIndex = (dir, marca) => {
    const idx = path.join(dir, "index.html");
    const meta = `<meta name="x-meida-build" content="${marca}">`;
    let html = fs.readFileSync(idx, "utf8");
    html = html.includes('name="x-meida-build"')
      ? html.replace(/<meta name="x-meida-build" content="[^"]*">/, meta)
      : html.replace("</head>", `${meta}\n</head>`);
    fs.writeFileSync(idx, html);
  };
  marcarIndex(distA, "A");
  const ping = (v) =>
    `\nself.addEventListener("message", (e) => { if (e.data && e.data.type === "x-versao" && e.ports && e.ports[0]) e.ports[0].postMessage("${v}"); });\n`;

  // Entrada antiga so' no build A: o build B nao a tem no precache.
  const antigo = "assets/antigo-velho.js";
  fs.writeFileSync(path.join(distA, antigo), "export const velho = 1;\n");
  const swPathA = path.join(distA, "sw.js");
  let swA = fs.readFileSync(swPathA, "utf8");
  if (!swA.includes("precacheAndRoute([")) {
    throw new Error("sw.js sem precacheAndRoute: o build mudou de formato");
  }
  swA = swA.replace("precacheAndRoute([", `precacheAndRoute([{url:"${antigo}",revision:null},`);
  // Responde `x-versao` para o teste saber QUAL service worker controla a
  // pagina (os dois tem o mesmo scriptURL `/sw.js`).
  swA += ping("A");
  fs.writeFileSync(swPathA, swA);

  fs.cpSync(distA, distB, { recursive: true });
  fs.rmSync(path.join(distB, antigo));
  marcarIndex(distB, "B");

  const swPathB = path.join(distB, "sw.js");
  let swB = fs.readFileSync(swPathB, "utf8");
  swB = swB.replace(ping("A"), "");
  const entrada = `{url:"${antigo}",revision:null},`;
  if (!swB.includes(entrada)) throw new Error("entrada antiga nao ficou no sw.js A");
  swB = swB.replace(entrada, "");
  const revMatch = /\{url:"index\.html",revision:"([^"]+)"\}/.exec(swB);
  if (!revMatch) throw new Error("sw.js sem revisao do index.html");
  const revA = revMatch[1];
  const revB = `revisao-b-${Date.now().toString(36)}`;
  swB = swB.replace(
    `{url:"index.html",revision:"${revA}"}`,
    `{url:"index.html",revision:"${revB}"}`
  );
  if (swB === fs.readFileSync(swPathB, "utf8")) throw new Error("sw.js B nao mudou");
  swB += ping("B");
  fs.writeFileSync(swPathB, swB);

  return { distA, distB, revA, revB, antigo };
}

/* ------------------------------------------------------------------------ */
/* Fluxo principal                                                          */
/* ------------------------------------------------------------------------ */

async function principal() {
  const semBuild = process.argv.includes("--sem-build");
  const limiteTotal = Date.now() + 120000;
  let dirTmp = null;
  let servidor = null;
  let navegador = null;
  let pageCdp = null;
  let browserCdp = null;
  let limpo = false;
  let saidaBrowser = "";
  let estado;

  const limpar = async () => {
    if (limpo) return;
    limpo = true;
    try {
      if (browserCdp && !browserCdp.fechado) {
        await Promise.race([browserCdp.send("Browser.close", {}, 2000), DORMIR(1200)]).catch(() => {});
      }
    } catch {
      // ignora
    }
    try {
      pageCdp?.fechar();
      browserCdp?.fechar();
    } catch {
      // ignora
    }
    if (navegador && !(await esperarSaida(navegador, 3000))) matarProcesso(navegador);
    await new Promise((res) => {
      if (!servidor) return res();
      servidor.close(res);
      servidor.closeAllConnections?.();
    });
    apagarPasta(dirTmp);
  };

  try {
    if (!semBuild && !construirWeb()) {
      process.exitCode = 1;
      return;
    }
    if (!fs.existsSync(path.join(RAIZ, "web", "dist", "index.html"))) {
      console.error("[pwa] falta web/dist/index.html. Corre `npm run build` ou remove --sem-build.");
      process.exitCode = 1;
      return;
    }

    dirTmp = fs.mkdtempSync(path.join(os.tmpdir(), "meida-pwa-atualizacao-"));
    const versoes = prepararVersoes(dirTmp);
    const porta = await portaLivre();
    const base = `http://127.0.0.1:${porta}`;
    const estatico = criarServidorEstatico();
    estatico.definirDist(versoes.distA);
    servidor = estatico.servidor;
    await new Promise((res, rej) => {
      servidor.once("error", rej);
      servidor.listen(porta, "127.0.0.1", res);
    });

    // ── Browser headless + CDP ─────────────────────────────────────────────
    const binBrowser = encontrarBrowser();
    const perfil = path.join(dirTmp, "perfil-browser");
    const debugPorta = await portaLivre();
    navegador = spawn(
      binBrowser,
      [
        "--headless=new",
        "--disable-gpu",
        "--mute-audio",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-default-apps",
        "--disable-sync",
        "--disable-component-update",
        "--disable-background-networking",
        "--disable-features=Translate,msEdgeSidebarV2,msEdgeCollections",
        "--remote-allow-origins=*",
        `--remote-debugging-port=${debugPorta}`,
        `--user-data-dir=${perfil}`,
        "--window-size=1280,900",
        "about:blank",
      ],
      { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env } }
    );
    navegador.stderr.on("data", (d) => {
      saidaBrowser += d.toString().slice(-4000);
    });
    navegador.stdout.on("data", (d) => {
      saidaBrowser += d.toString().slice(-4000);
    });

    let versao = null;
    const fimEspera = Date.now() + 25000;
    while (Date.now() < fimEspera) {
      try {
        versao = await lerJson(`http://127.0.0.1:${debugPorta}/json/version`, 1500);
        if (versao?.webSocketDebuggerUrl) break;
      } catch {
        // ainda a arrancar
      }
      await DORMIR(200);
    }
    if (!versao?.webSocketDebuggerUrl) throw new Error("o browser nao abriu o porto de depuracao (CDP)");

    let alvos = [];
    for (let i = 0; i < 20 && !alvos.some((t) => t.type === "page"); i++) {
      try {
        alvos = await lerJson(`http://127.0.0.1:${debugPorta}/json/list`, 1500);
      } catch {
        alvos = [];
      }
      if (!alvos.some((t) => t.type === "page")) await DORMIR(150);
    }
    const alvo = alvos.find((t) => t.type === "page");
    if (!alvo?.webSocketDebuggerUrl) throw new Error("o browser nao criou nenhuma aba");

    browserCdp = await new Cdp(versao.webSocketDebuggerUrl, "browser").abrir();
    pageCdp = await new Cdp(alvo.webSocketDebuggerUrl, "page").abrir();
    await pageCdp.send("Page.enable");
    await pageCdp.send("Runtime.enable");
    await pageCdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `(() => {
        try {
          window.__pwaLog = JSON.parse(sessionStorage.getItem("__pwaLog") || "[]");
          const add = (s) => {
            window.__pwaLog.push(s);
            try { sessionStorage.setItem("__pwaLog", JSON.stringify(window.__pwaLog.slice(-30))); } catch {}
          };
          add("doc");
          navigator.serviceWorker?.addEventListener("controllerchange", () => add("controllerchange"));
          navigator.serviceWorker?.addEventListener("message", (e) => add("msg:" + JSON.stringify(e.data)));
        } catch {}
      })();`,
    });

    const js = async (expressao, timeout = 15000) => {
      const r = await pageCdp.send(
        "Runtime.evaluate",
        { expression: expressao, returnByValue: true, awaitPromise: true },
        timeout
      );
      if (r.exceptionDetails) {
        throw new Error(
          "erro JS: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)
        );
      }
      return r.result?.value;
    };

    const esperar = async (expressao, limite = 15000) => {
      const fim = Math.min(Date.now() + limite, limiteTotal);
      for (;;) {
        try {
          if (await js(expressao)) return true;
        } catch {
          // contexto destruido durante uma navegacao/recarga
        }
        if (Date.now() >= fim) return false;
        await DORMIR(200);
      }
    };

    const lerEstado = () =>
      js(`(async () => {
        if (!("serviceWorker" in navigator)) return { suportado: false };
        const reg = await navigator.serviceWorker.getRegistration();
        const nomes = await caches.keys();
        let chaves = [];
        const nomePre = nomes.find((n) => n.includes("precache"));
        if (nomePre) {
          const cache = await caches.open(nomePre);
          chaves = (await cache.keys()).map((r) => decodeURIComponent(r.url));
        }
        let versaoControlador = null;
        const ctrl = navigator.serviceWorker.controller;
        if (ctrl) {
          versaoControlador = await new Promise((resolve) => {
            const canal = new MessageChannel();
            const timer = setTimeout(() => resolve("(sem resposta)"), 1200);
            canal.port1.onmessage = (ev) => {
              clearTimeout(timer);
              resolve(ev.data);
            };
            try {
              ctrl.postMessage({ type: "x-versao" }, [canal.port2]);
            } catch {
              clearTimeout(timer);
              resolve(null);
            }
          });
        }
        return {
          suportado: true,
          ativo: !!reg?.active,
          estado: reg?.active?.state || null,
          controlado: !!ctrl,
          versaoControlador,
          nomes,
          chaves,
          marca: document.querySelector('meta[name="x-meida-build"]')?.content || null,
        };
      })()`);

    // ── 1) Build A: primeiro carregamento, SW instala e preenche o precache ──
    await pageCdp.send("Page.navigate", { url: `${base}/login` });
    const carregouA = await esperar(
      'document.readyState === "complete" && document.querySelector(\'meta[name="x-meida-build"]\')?.content === "A"',
      20000
    );
    verificar("build A carrega em /login", Boolean(carregouA));

    const swAtivoA = await esperar(
      `(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        const nomes = await caches.keys();
        const nome = nomes.find((n) => n.includes("precache"));
        if (!reg || !reg.active || reg.active.state !== "activated" || !nome) return false;
        const chaves = await (await caches.open(nome)).keys();
        return chaves.some((r) => decodeURIComponent(r.url).includes("antigo-velho.js"))
          && chaves.some((r) => decodeURIComponent(r.url).includes(${JSON.stringify(versoes.revA)}));
      })()`,
      30000
    );
    estado = await lerEstado();
    verificar("o service worker do build A fica ativo", swAtivoA && estado.ativo && estado.estado === "activated", JSON.stringify({ swAtivoA, estado }));
    verificar("o precache A tem o index e o ficheiro antigo", estado.chaves.some((u) => u.includes(versoes.revA)) && estado.chaves.some((u) => u.includes(versoes.antigo)), JSON.stringify(estado.chaves.slice(0, 5)));

    // ── 2) Recarrega para ficar controlado por A; semia cache antigo ────────
    await pageCdp.send("Page.reload", { ignoreCache: false });
    const controladoA = await esperar(
      'document.readyState === "complete" && !!navigator.serviceWorker.controller && !!navigator.serviceWorker.controller.scriptURL.endsWith("/sw.js")',
      20000
    );
    estado = await lerEstado();
    verificar("a pagina fica controlada pelo service worker A", Boolean(controladoA) && estado.versaoControlador === "A", JSON.stringify({ controladoA, versaoControlador: estado.versaoControlador }));
    await js(`(async () => {
      const nome = "workbox-precache-v1-" + location.origin + "/";
      const c = await caches.open(nome);
      await c.put("/velho", new Response("versao antiga"));
      return true;
    })()`);

    // ── 3) Publica o build B e recarrega (fluxo real de update) ─────────────
    estatico.definirDist(versoes.distB);
    await pageCdp.send("Page.reload", { ignoreCache: false });
    const virouB = await esperar(
      'document.readyState === "complete" && document.querySelector(\'meta[name="x-meida-build"]\')?.content === "B"',
      40000
    );
    verificar("o build B e' servido depois do novo SW ativar (a pagina recarrega sozinha)", Boolean(virouB));

    const swNovo = await esperar(
      `(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        return !!(reg && reg.active && reg.active.state === "activated" && navigator.serviceWorker.controller);
      })()`,
      15000
    );
    estado = await lerEstado();
    verificar("o service worker do build B fica ativo e controla a pagina", swNovo && estado.ativo && estado.controlado && estado.versaoControlador === "B", JSON.stringify({ swNovo, ativo: estado.ativo, estado: estado.estado, controlado: estado.controlado, versaoControlador: estado.versaoControlador, marca: estado.marca }));

    const temRevB = estado.chaves.some((u) => u.includes(versoes.revB));
    const temRevA = estado.chaves.some((u) => u.includes(versoes.revA));
    const temAntigo = estado.chaves.some((u) => u.includes(versoes.antigo));
    verificar("o precache tem a revisao nova do index.html", temRevB, JSON.stringify(estado.chaves.slice(0, 8)));
    verificar("o precache antigo (revisao A e ficheiro removido) foi limpo", !temRevA && !temAntigo, JSON.stringify({ temRevA, temAntigo, chaves: estado.chaves.slice(0, 8) }));
    const cachesAntigos = estado.nomes.filter((n) => n.includes("-precache-") && !n.includes("-precache-v2-"));
    verificar("o cache de precache antigo (v1) foi apagado", cachesAntigos.length === 0, JSON.stringify(estado.nomes));

    if (falhas > 0) {
      console.log("\n[pwa] diagnostico:");
      console.log("  estado: " + JSON.stringify(estado).slice(0, 700));
      const logPwa = await js('sessionStorage.getItem("__pwaLog")').catch(() => null);
      if (logPwa) console.log("  pwaLog: " + String(logPwa).slice(0, 1200));
      if (saidaBrowser) console.log("  browser: " + saidaBrowser.split(/\r?\n/).slice(-4).join(" | "));
    }
  } catch (e) {
    falhas++;
    console.error("[pwa] erro: " + (e?.message || e));
  } finally {
    await limpar();
  }

  console.log(`\n[pwa] ${ok} OK, ${falhas} falha(s)`);
  process.exitCode = falhas ? 1 : 0;
}

principal().catch((e) => {
  console.error("[pwa] erro inesperado: " + (e?.stack || e));
  process.exitCode = 1;
});
