// Teste de fumo da app num browser a serio (Edge/Chrome headless, sem dependencias).
//
// Porque existe: os outros testes sao Node e verificacoes de texto. Um bundle
// antigo servido pelo service worker, um chunk que nao carrega, um ecra em
// branco ou um 404 na API so se ve num browser. Este script:
//
//   1. constroi a web (`vite build`) e copia o `web/dist` para uma pasta
//      temporaria com `runtime-config.json` vazio (nunca fala com o FadeHost);
//   2. arranca o servidor com `DB_DIR` temporario, `SERVE_WEB=1` e porta livre;
//   3. semeia uma conta de teste (`semear-conta-teste.mjs`);
//   4. abre o Edge/Chrome headless por CDP (WebSocket nativo do Node, sem
//      Playwright/Puppeteer) e faz login pela interface;
//   5. visita Home, ficha de filme, player e Watch Party;
//   6. falha com erro de consola, pedido falhado (HTTP >= 400 ou erro de rede)
//      ou elemento em falta.
//
// Os pedidos externos (cartazes do TMDB/MAL) sao respondidos com um PNG de 1x1
// e o `/api/sources` + `/api/providers/health` com stubs para o player montar
// sem depender de providers de video. O resto da API e o servidor temporario
// a serio (login, biblioteca, progresso, comentarios, Watch Party/SSE).
//
// Uso:
//   node scripts/testar-fumo-browser.mjs
//   node scripts/testar-fumo-browser.mjs --sem-build
//   MEIDA_BROWSER=C:/caminho/chrome.exe node scripts/testar-fumo-browser.mjs
//
// Requer TMDB configurado (server/.env ou TMDB_API_KEY); sem isso salta com
// aviso, como os outros testes que dependem de APIs externas.
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { semearContaTeste } from "./semear-conta-teste.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DORMIR = (ms) => new Promise((r) => setTimeout(r, ms));

// PNG transparente de 1x1 (para os cartazes externos nao irem a rede).
const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

let ok = 0;
let falhas = 0;
function verificar(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhas++;
    const texto = extra ? `  ->  ${String(extra).replace(/\s+/g, " ").slice(0, 240)}` : "";
    console.log("  FALHA " + nome + texto);
  }
}

function arg(nome, omissao) {
  const prefixo = `--${nome}=`;
  const achado = process.argv.find((a) => a.startsWith(prefixo));
  return achado ? achado.slice(prefixo.length) : omissao;
}

/* ======================================================================== *
 *  Utilitarios de processos e rede
 * ======================================================================== */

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

function pararProcesso(proc) {
  return new Promise((res) => {
    if (!proc || proc.exitCode !== null) return res();
    let fim = false;
    const pronto = () => {
      if (fim) return;
      fim = true;
      res();
    };
    proc.once("exit", pronto);
    try {
      proc.kill();
    } catch {
      pronto();
    }
    setTimeout(pronto, 2500);
  });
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

async function esperarSaida(proc, ms) {
  if (!proc || proc.exitCode !== null) return true;
  return Promise.race([
    new Promise((res) => proc.once("exit", () => res(true))),
    DORMIR(ms).then(() => false),
  ]);
}

function apagarPasta(dir) {
  if (!dir) return;
  for (let i = 0; i < 8; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      // No Windows um ficheiro do perfil/browser pode ainda estar preso.
    }
  }
}

async function lerSaude(base, limiteMs) {
  const fim = Date.now() + limiteMs;
  while (Date.now() < fim) {
    try {
      const r = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2500) });
      if (r.ok) return await r.json();
    } catch {
      // Ainda nao esta' a responder.
    }
    await DORMIR(250);
  }
  return null;
}

async function lerJson(url, timeout = 2000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

function construirWeb() {
  const vite = path.join(RAIZ, "web", "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(vite)) {
    console.error("[fumo-browser] falta o Vite em web/node_modules. Corre `npm --prefix web install`.");
    return false;
  }
  console.log("[fumo-browser] a construir web/dist...");
  const r = spawnSync(process.execPath, [vite, "build"], {
    cwd: path.join(RAIZ, "web"),
    encoding: "utf8",
    timeout: 120000,
  });
  if (r.error || r.status !== 0) {
    console.error("[fumo-browser] build falhou:");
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
    throw new Error(
      "nao encontrei Edge nem Chrome. Define MEIDA_BROWSER com o caminho do executavel."
    );
  }
  return achado;
}

/* ======================================================================== *
 *  Cliente CDP minimo (WebSocket nativo do Node 24)
 * ======================================================================== */

class Cdp {
  constructor(url, nome = "cdp") {
    this.url = url;
    this.nome = nome;
    this.id = 0;
    this.pendentes = new Map();
    this.ouvintes = new Set();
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
      ws.addEventListener("message", (ev) => this.aoMensagem(ev));
      ws.addEventListener("close", () => {
        this.fechado = true;
        for (const p of this.pendentes.values()) p.rej(new Error(`${this.nome} fechou`));
        this.pendentes.clear();
      });
    });
  }

  aoMensagem(ev) {
    let msg;
    try {
      msg = JSON.parse(typeof ev.data === "string" ? ev.data : String(ev.data));
    } catch {
      return;
    }
    if (msg.id) {
      const p = this.pendentes.get(msg.id);
      if (!p) return;
      this.pendentes.delete(msg.id);
      if (msg.error) p.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
      else p.res(msg.result);
      return;
    }
    if (msg.method) {
      for (const fn of [...this.ouvintes]) {
        try {
          fn(msg.method, msg.params);
        } catch {
          // Um ouvinte nao pode derrubar o cliente CDP.
        }
      }
    }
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

  on(fn) {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  }

  fechar() {
    try {
      this.ws?.close();
    } catch {
      // ignora
    }
  }
}

/* ======================================================================== *
 *  Fluxo principal
 * ======================================================================== */

async function principal() {
  const semBuild = process.argv.includes("--sem-build");
  const soDiarioWrapped = process.argv.includes("--diario-wrapped");
  const limiteTotal = Date.now() + 180000;

  let base = "";
  let dirTmp = null;
  let servidor = null;
  let navegador = null;
  let pageCdp = null;
  let browserCdp = null;
  let saidaServidor = "";
  let saidaBrowser = "";
  let limpo = false;

  const estado = {
    console: [],
    falhasRede: [],
    pedidos: new Map(),
    streamOk: false,
    embedOk: false,
  };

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
    await pararProcesso(servidor);
    if (servidor && servidor.exitCode === null) matarProcesso(servidor);
    apagarPasta(dirTmp);
  };

  try {
    if (!semBuild && !construirWeb()) {
      process.exitCode = 1;
      return;
    }
    if (!fs.existsSync(path.join(RAIZ, "web", "dist", "index.html"))) {
      console.error("[fumo-browser] falta web/dist/index.html. Corre `npm run build` ou remove --sem-build.");
      process.exitCode = 1;
      return;
    }

    const porta = await portaLivre();
    base = `http://127.0.0.1:${porta}`;
    dirTmp = fs.mkdtempSync(path.join(os.tmpdir(), "meida-fumo-browser-"));
    const distTmp = path.join(dirTmp, "dist");
    fs.cpSync(path.join(RAIZ, "web", "dist"), distTmp, { recursive: true });
    // Nunca falar com o servidor de dados remoto (FadeHost) num teste local.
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
        JWT_SECRET: `fumo-browser-${Date.now()}`,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    servidor.stdout.on("data", (d) => {
      saidaServidor += d.toString();
    });
    servidor.stderr.on("data", (d) => {
      saidaServidor += d.toString();
    });

    const saude = await lerSaude(base, 45000);
    if (!saude) {
      console.error("[fumo-browser] o servidor temporario nao arrancou.");
      console.error(saidaServidor.split(/\r?\n/).filter(Boolean).slice(-10).join("\n"));
      process.exitCode = 1;
      return;
    }
    if (!saude.tmdbConfigured && !soDiarioWrapped) {
      console.log(
        "[fumo-browser] TMDB nao configurado (server/.env ou TMDB_API_KEY) — teste saltado."
      );
      process.exitCode = 0;
      return;
    }
    console.log(`[fumo-browser] servidor temporario em ${base}`);

    const conta = await semearContaTeste({ base });
    console.log(`[fumo-browser] conta de teste ${conta.username} semeada`);
    const capaDiario = await fetch(`${base}/api/progress/position`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${conta.token}` },
      body: JSON.stringify({
        type: "anime", tmdbId: 7202601, title: "Capa de regressão", episode: 2,
        poster: `${base}/logo.png?diario=fumo`, position: 3,
      }),
    });
    verificar("guarda a capa enviada pelo player no Diário", capaDiario.ok &&
      (await capaDiario.json()).item?.poster?.endsWith("logo.png?diario=fumo"));

    // ── Browser headless + CDP ─────────────────────────────────────────────
    const binBrowser = encontrarBrowser();
    const perfil = path.join(dirTmp, "perfil-browser");
    const debugPorta = await portaLivre();
    const args = [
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
      "--lang=pt-PT",
      "about:blank",
    ];
    navegador = spawn(binBrowser, args, {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    });
    navegador.stderr.on("data", (d) => {
      saidaBrowser += d.toString();
    });
    navegador.stdout.on("data", (d) => {
      saidaBrowser += d.toString();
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
    if (!versao?.webSocketDebuggerUrl) {
      throw new Error("o browser nao abriu o porto de depuracao (CDP)");
    }

    let alvos = [];
    for (let i = 0; i < 20 && !alvos.some((t) => t.type === "page"); i++) {
      try {
        alvos = await lerJson(`http://127.0.0.1:${debugPorta}/json/list`, 1500);
      } catch {
        alvos = [];
      }
      if (!alvos.some((t) => t.type === "page")) await DORMIR(150);
    }
    if (!alvos.some((t) => t.type === "page")) {
      await fetch(`http://127.0.0.1:${debugPorta}/json/new?about:blank`, {
        method: "PUT",
        signal: AbortSignal.timeout(3000),
      }).catch(() => {});
      alvos = await lerJson(`http://127.0.0.1:${debugPorta}/json/list`, 2000).catch(() => []);
    }
    const alvo = alvos.find((t) => t.type === "page");
    if (!alvo?.webSocketDebuggerUrl) throw new Error("o browser nao criou nenhuma aba");

    browserCdp = await new Cdp(versao.webSocketDebuggerUrl, "browser").abrir();
    pageCdp = await new Cdp(alvo.webSocketDebuggerUrl, "page").abrir();

    const js = async (expressao) => {
      const r = await pageCdp.send(
        "Runtime.evaluate",
        { expression: expressao, returnByValue: true, awaitPromise: true },
        15000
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
          // Durante uma navegacao o contexto pode ser destruido: tenta outra vez.
        }
        if (Date.now() >= fim) return false;
        await DORMIR(150);
      }
    };

    const preencher = (selector, valor) =>
      js(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(el, ${JSON.stringify(valor)});
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return el.value === ${JSON.stringify(valor)};
      })()`);

    const clicar = (selector) =>
      js(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        el.click();
        return true;
      })()`);

    const navegarAte = async (url) => {
      await pageCdp.send("Page.navigate", { url });
      const caminho = new URL(url).pathname;
      return esperar(
        `location.pathname === ${JSON.stringify(caminho)} && document.readyState === "complete" && !!document.body`,
        25000
      );
    };

    // ── Intercepcao de rede, consola e erros ───────────────────────────────
    const ehLocal = (url) => url.startsWith(base + "/");

    const tratarPausa = async (params) => {
      const url = params.request?.url || "";
      try {
        if (!ehLocal(url)) {
          if (params.resourceType === "Image") {
            await pageCdp.send("Fetch.fulfillRequest", {
              requestId: params.requestId,
              responseCode: 200,
              responseHeaders: [
                { name: "Content-Type", value: "image/png" },
                { name: "Access-Control-Allow-Origin", value: "*" },
              ],
              body: PNG_1X1,
            });
          } else {
            await pageCdp.send("Fetch.fulfillRequest", {
              requestId: params.requestId,
              responseCode: 204,
              responseHeaders: [{ name: "Access-Control-Allow-Origin", value: "*" }],
              body: "",
            });
          }
          return;
        }
        if (soDiarioWrapped && new URL(url).pathname === "/api/catalog") {
          await pageCdp.send("Fetch.fulfillRequest", {
            requestId: params.requestId,
            responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "application/json" }],
            body: Buffer.from(JSON.stringify({ rows: [] })).toString("base64"),
          });
          return;
        }
        if (url.includes("/api/sources")) {
          const corpo = JSON.stringify({
            embeds: [
              {
                provider: "fumo",
                name: "Fonte de teste",
                embedUrl: `${base}/api/health?fumo=embed`,
              },
            ],
          });
          await pageCdp.send("Fetch.fulfillRequest", {
            requestId: params.requestId,
            responseCode: 200,
            responseHeaders: [
              { name: "Content-Type", value: "application/json; charset=utf-8" },
              { name: "Cache-Control", value: "no-store" },
            ],
            body: Buffer.from(corpo).toString("base64"),
          });
          return;
        }
        if (url.includes("/api/providers/health")) {
          const corpo = JSON.stringify({ providers: [] });
          await pageCdp.send("Fetch.fulfillRequest", {
            requestId: params.requestId,
            responseCode: 200,
            responseHeaders: [
              { name: "Content-Type", value: "application/json; charset=utf-8" },
              { name: "Cache-Control", value: "no-store" },
            ],
            body: Buffer.from(corpo).toString("base64"),
          });
          return;
        }
        await pageCdp.send("Fetch.continueRequest", { requestId: params.requestId });
      } catch {
        // O pedido pode ter sido cancelado pela navegacao; nao rebenta o teste.
      }
    };

    pageCdp.on((method, params) => {
      if (method === "Runtime.exceptionThrown") {
        const d = params.exceptionDetails || {};
        const desc = d.exception?.description || d.text || "excecao";
        estado.console.push("excecao: " + String(desc).split("\n")[0]);
      } else if (method === "Runtime.consoleAPICalled") {
        if (params.type === "error" || params.type === "assert") {
          const txt = (params.args || [])
            .map((a) => a.value ?? a.description ?? a.type ?? "")
            .join(" ")
            .trim();
          estado.console.push("consola: " + (txt || params.type));
        }
      } else if (method === "Log.entryAdded") {
        const e = params.entry || {};
        if (e.level === "error") {
          estado.console.push("log: " + (e.text || "") + (e.url ? " (" + e.url + ")" : ""));
        }
      } else if (method === "Network.requestWillBeSent") {
        estado.pedidos.set(params.requestId, {
          url: params.request?.url || "",
          method: params.request?.method || "",
        });
      } else if (method === "Network.responseReceived") {
        const r = params.response || {};
        if (r.url) {
          estado.pedidos.set(params.requestId, {
            ...(estado.pedidos.get(params.requestId) || {}),
            url: r.url,
            status: r.status,
          });
        }
        if (r.status >= 400) estado.falhasRede.push({ url: r.url, status: r.status });
        if (r.url?.includes("/api/wp/stream") && r.status === 200) estado.streamOk = true;
        if (r.url?.includes("/api/health") && r.url?.includes("fumo=embed") && r.status === 200) {
          estado.embedOk = true;
        }
      } else if (method === "Network.loadingFailed") {
        const erro = params.errorText || "falhou";
        if (!/ERR_ABORTED/.test(erro)) {
          const req = estado.pedidos.get(params.requestId);
          estado.falhasRede.push({ url: req?.url || "(desconhecido)", erro });
        }
      } else if (method === "Fetch.requestPaused") {
        tratarPausa(params).catch(() => {});
      }
    });

    await pageCdp.send("Page.enable");
    await pageCdp.send("Runtime.enable");
    await pageCdp.send("Log.enable");
    await pageCdp.send("Network.enable");
    // Com o service worker a controlar a pagina, os fetch saem do alvo do SW e
    // deixam de ser apanhados pelo Fetch deste alvo (o /api/sources ia ao
    // servidor a serio). Aqui interessa a app, nao a cache offline da PWA.
    await pageCdp.send("Network.setBypassServiceWorker", { bypass: true });
    await pageCdp.send("Network.setExtraHTTPHeaders", {
      headers: { "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.5" },
    });
    await pageCdp.send("Emulation.setLocaleOverride", { locale: "pt-PT" }).catch(() => {});
    await pageCdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await pageCdp.send("Fetch.enable", {
      patterns: [{ urlPattern: "*", requestStage: "Request" }],
    });

    // ── 1) Login pela interface ────────────────────────────────────────────
    const abriuLogin = await navegarAte(`${base}/login`);
    const temFormulario = abriuLogin && (await esperar('!!document.querySelector(".auth-card h1")', 20000));
    verificar("abre /login e mostra o formulario", Boolean(temFormulario));

    let entrou = false;
    if (temFormulario) {
      const u = await preencher('.auth-card input:not([type="password"])', conta.username);
      const p = await preencher('.auth-card input[type="password"]', conta.password);
      const c = await clicar('.auth-card button[type="submit"]');
      verificar("preenche e submete o login", Boolean(u && p && c));
      entrou = await esperar(
        'location.pathname === "/" && !!document.querySelector(".home-page")',
        25000
      );
      verificar("login entra na Home", Boolean(entrou));
    }

    // ── 2) Home ────────────────────────────────────────────────────────────
    if (entrou && !soDiarioWrapped) {
      verificar("Home tem o cabecalho", Boolean(await esperar('!!document.querySelector("header.nav-bar")', 8000)));
      const continuaOk = await esperar(
        `document.querySelectorAll(".cw-card").length >= ${conta.progresso.length}`,
        20000
      );
      const cwTitulos = continuaOk
        ? await js(
            `[...document.querySelectorAll(".cw-card .card-title")].map((e) => e.textContent.trim()).join(" | ")`
          )
        : "";
      verificar(
        `Home mostra "Continua a ver" com ${conta.progresso.length} titulos semeados`,
        continuaOk,
        cwTitulos
      );
      const catalogoOk = await esperar('document.querySelectorAll(".rows a.row-more").length >= 1', 25000);
      verificar("Home mostra pelo menos uma linha do catalogo", catalogoOk);
      const contrasteHero = await js(`(() => {
        const hero = document.querySelector(".hero");
        const ativa = hero?.querySelector('.hero-bg[style*="opacity: 1"]');
        return !!ativa && Number(getComputedStyle(hero, "::before").zIndex) >
          Number(getComputedStyle(ativa).zIndex);
      })()`);
      verificar("gradiente de legibilidade cobre a imagem do destaque", contrasteHero);
      if (continuaOk) {
        const tituloVisivel = await js(`(() => {
          const titulo = document.querySelector(".cw-card .card-title");
          return !!titulo && titulo.getClientRects().length > 0 &&
            getComputedStyle(titulo.closest(".cw-caption")).opacity === "1";
        })()`);
        verificar("titulo de Continua a ver fica visivel sem hover", tituloVisivel);
        await js('document.querySelector(".cw-card").scrollIntoView({ block: "center", behavior: "instant" })');
        const capasInteiras = await esperar(`(() => {
          const cartoes = [...document.querySelectorAll(".cw-card")];
          const capaLocal = cartoes.map((cartao) => cartao.querySelector(".imagem-capa"))
            .find((capa) => capa?.src.endsWith("logo.png?diario=fumo"));
          return capaLocal?.naturalWidth > 0 && getComputedStyle(capaLocal).objectFit === "contain";
        })()`, 12000);
        const capasDiagnostico = capasInteiras ? "" : await js(`JSON.stringify([...document.querySelectorAll(".cw-card")].map((cartao) => {
          const capa = cartao.querySelector(".imagem-capa");
          return { titulo: cartao.querySelector(".card-title")?.textContent, largura: capa?.naturalWidth, fit: capa && getComputedStyle(capa).objectFit };
        }))`);
        verificar("Continua a ver preserva o enquadramento da imagem de reserva", Boolean(capasInteiras), capasDiagnostico);
        await js('window.scrollTo({ top: 0, behavior: "instant" })');
      }
      if (catalogoOk) {
        await pageCdp.send("Emulation.setEmulatedMedia", {
          features: [{ name: "prefers-reduced-motion", value: "reduce" }],
        });
        const movimentoReduzido = await js(`(() => {
          const fila = document.querySelector(".catalog-page.home .rows > .row");
          const card = document.querySelector(".rows .card");
          return !!fila && !!card &&
            parseFloat(getComputedStyle(fila).animationDuration) <= 0.00001 &&
            parseFloat(getComputedStyle(card).transitionDuration) <= 0.00001;
        })()`);
        verificar("movimento reduzido limita animacoes e transicoes da Home", movimentoReduzido);
        await pageCdp.send("Emulation.setEmulatedMedia", { features: [] });
      }
    }

    // ── 2b) Comparar notas: os botoes ↑/↓ atualizam o par mostrado ─────────
    if (entrou && !soDiarioWrapped) {
      const abriuComparar = await navegarAte(`${base}/compare`);
      const temComparar =
        abriuComparar &&
        (await esperar(
          '!!document.querySelector(".cmp-left .compare-mine") && !!document.querySelector(".compare-center input") && !!document.querySelector(".compare-center .cmp-up") && !!document.querySelector(".compare-center .cmp-down")',
          15000
        ));
      verificar("/compare mostra o par com os botoes de subir e baixar", Boolean(temComparar));
      if (temComparar) {
        const antes = await js(`(() => {
          const input = document.querySelector(".compare-center input");
          const nota = document.querySelector(".cmp-left .compare-mine");
          return { input: input ? Number(input.value) : null, texto: nota ? nota.textContent.trim() : "" };
        })()`);
        const clicouUp = await clicar(".compare-center .cmp-up");
        const subiu =
          clicouUp &&
          (await esperar(
            `(() => { const i = document.querySelector(".compare-center input"); return !!i && Number(i.value) === ${antes.input + 1}; })()`,
            6000
          ));
        const textoUp = await js(
          'document.querySelector(".cmp-left .compare-mine")?.textContent.trim() || ""'
        );
        verificar(
          "botao ↑ aumenta a nota da esquerda e atualiza o cartao",
          Boolean(subiu && textoUp.includes(`${antes.input + 1}/100`)),
          `antes=${JSON.stringify(antes)} depois=${JSON.stringify(textoUp)}`
        );
        const clicouDown = await clicar(".compare-center .cmp-down");
        const desceu =
          clicouDown &&
          (await esperar(
            `(() => { const i = document.querySelector(".compare-center input"); return !!i && Number(i.value) === ${antes.input}; })()`,
            6000
          ));
        const textoDown = await js(
          'document.querySelector(".cmp-left .compare-mine")?.textContent.trim() || ""'
        );
        verificar(
          "botao ↓ baixa a nota da esquerda de volta",
          Boolean(desceu && textoDown.includes(`${antes.input}/100`)),
          `depois=${JSON.stringify(textoDown)}`
        );
      }
    }

    // ── 3) Ficha + player ──────────────────────────────────────────────────
    if (entrou && !soDiarioWrapped) {
      const abriuFicha = await navegarAte(`${base}/details/movie/550`);
      const tituloOk =
        abriuFicha &&
        (await esperar(
          '(() => { const h = document.querySelector(".details h1"); return !!h && Boolean(h.textContent.trim() || h.querySelector("img[alt]")?.alt.trim()); })()',
          30000
        ));
      const titulo = tituloOk ? await js('(() => { const h = document.querySelector(".details h1"); return h.textContent.trim() || h.querySelector("img[alt]")?.alt.trim(); })()') : "";
      verificar("ficha /details/movie/550 mostra o titulo", tituloOk, titulo);
      verificar("ficha sem aviso de erro", !(await js('!!document.querySelector(".status.error")')));

      // Modal "Comparar avaliação": ↑ também ajusta a nota do título atual.
      const botaoComparar = await js(`(() => {
        const b = [...document.querySelectorAll("button")].find((x) => x.textContent.includes("Comparar avaliação"));
        if (!b) return false;
        b.click();
        return true;
      })()`);
      const modalOk =
        botaoComparar &&
        (await esperar(
          '!!document.querySelector(".compare-modal .compare-center input") && !!document.querySelector(".compare-modal .compare-side .compare-mine")',
          10000
        ));
      verificar("ficha abre o modal Comparar avaliação", Boolean(modalOk));
      if (modalOk) {
        const antesModal = await js(`(() => {
          const input = document.querySelector(".compare-modal .compare-center input");
          const nota = document.querySelector(".compare-modal .compare-side .compare-mine");
          return { input: input ? Number(input.value) : null, texto: nota ? nota.textContent.trim() : "" };
        })()`);
        await clicar(".compare-modal .compare-center .cmp-up");
        const subiuModal = await esperar(
          `(() => { const i = document.querySelector(".compare-modal .compare-center input"); return !!i && Number(i.value) === ${antesModal.input + 1}; })()`,
          8000
        );
        const textoModal = await js(
          'document.querySelector(".compare-modal .compare-side .compare-mine")?.textContent.trim() || ""'
        );
        verificar(
          "modal Comparar avaliação: botão ↑ atualiza a nota",
          Boolean(subiuModal && textoModal.includes(`${antesModal.input + 1}/100`)),
          `antes=${JSON.stringify(antesModal)} depois=${JSON.stringify(textoModal)}`
        );
        await clicar(".compare-modal .modal-close");
        await esperar('!document.querySelector(".compare-modal")', 5000);
      }

      if (tituloOk) {
        const notaAlterada = await js(`(() => {
          const campo = document.querySelector('.lib-score input[type="number"]');
          if (!campo) return null;
          const nota = campo.value === "73" ? 74 : 73;
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(campo, String(nota));
          campo.dispatchEvent(new Event("input", { bubbles: true }));
          return nota;
        })()`);
        const notaGravada = notaAlterada && (await clicar(".lib-score button")) && await esperar(
          `document.querySelector(".lib-rating-mine")?.textContent.includes("${notaAlterada}")`,
          8000
        );
        verificar("a ficha permite escrever e guardar a nota diretamente", Boolean(notaGravada));
        verificar("ficha só abre o player depois de Reproduzir", !(await js('!!document.querySelector(".watch-player")')));
        await clicar(".details-play");
        await esperar('!!document.querySelector(".menu-reproducao")', 8000);
        const fonteOk = await esperar(
          '[...document.querySelectorAll(".sources-list .source-btn")].some((b) => b.textContent.includes("Fonte de teste"))',
          12000
        );
        verificar("ficha mostra a fonte de teste no seletor", fonteOk);

        let iframeOk = await esperar('!!document.querySelector(".player iframe")', 8000);
        if (!iframeOk && (await js('!!document.querySelector(".player-arrancar")'))) {
          await clicar(".player-arrancar");
          iframeOk = await esperar('!!document.querySelector(".player iframe")', 8000);
        }
        const srcIframe = iframeOk ? await js('document.querySelector(".player iframe").getAttribute("src") || ""') : "";
        verificar(
          "player monta o iframe da fonte",
          Boolean(iframeOk && srcIframe.includes("/api/health") && srcIframe.includes("fumo=embed")),
          srcIframe
        );
        if (iframeOk) {
          const fimIframe = Date.now() + 8000;
          while (Date.now() < fimIframe && !estado.embedOk) await DORMIR(150);
          verificar("iframe do player carrega (pedido 200)", Boolean(estado.embedOk));
        }
      }
    }

    // ── 4) Watch Party (painel do cabecalho + criar sala) ──────────────────
    if (entrou && !soDiarioWrapped) {
      const botaoOk = await esperar('!!document.querySelector(".wp > button.icon-btn")', 8000);
      if (botaoOk) await clicar(".wp > button.icon-btn");
      const painelOk = botaoOk && (await esperar('!!document.querySelector(".wp-panel .wp-block")', 10000));
      verificar("Watch Party abre o painel no cabecalho", Boolean(painelOk));
      if (painelOk) {
        const nickPosto = await js(`(() => {
          const el = document.querySelectorAll(".wp-panel .field input")[0];
          if (!el) return false;
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
          setter.call(el, "Fumo");
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          return el.value === "Fumo";
        })()`);
        const clicouCriar = nickPosto && (await clicar(".wp-panel .wp-block"));
        verificar("Watch Party preenche o nome e carrega em Criar sala", Boolean(clicouCriar));
        const salaOk = await esperar(
          '(() => { const s = document.querySelector(".wp-code span"); return !!s && /^[A-Z0-9]{8}$/.test(s.textContent.trim()); })()',
          12000
        );
        if (salaOk) {
          const codigo = await js('document.querySelector(".wp-code span").textContent.trim()');
          verificar("Watch Party cria a sala (codigo de 8 caracteres)", /^[A-Z0-9]{8}$/.test(codigo), codigo);
          const membroOk = await esperar(
            '(() => { const m = document.querySelector(".wp-member-host"); return !!m && m.textContent.includes("Fumo"); })()',
            10000
          );
          verificar("Watch Party mostra o membro como host", Boolean(membroOk));
          verificar("Watch Party inclui a contagem no nome acessivel", await js(`(() => {
            const b = document.querySelector(".wp-on");
            const n = b?.querySelector(".wp-badge")?.textContent?.trim();
            return n === "1" && b.getAttribute("aria-label")?.includes(n);
          })()`));
          const fimSse = Date.now() + 6000;
          while (Date.now() < fimSse && !estado.streamOk) await DORMIR(150);
          verificar("Watch Party abre o stream SSE com 200", Boolean(estado.streamOk));
          verificar("Watch Party sem mensagem de erro no painel", !(await js('!!document.querySelector(".wp-panel .auth-error")')));
        } else {
          verificar("Watch Party cria a sala (codigo de 8 caracteres)", false);
        }
      }
    }

    // O Diário e o Wrapped usam as rotas reais do servidor temporário.
    if (entrou) {
      const abriuPerfil = await navegarAte(`${base}/u/${encodeURIComponent(conta.username)}`);
      const diarioOk = abriuPerfil && await esperar(
        `[...document.querySelectorAll(".profile-tab")].some((b) => /^(Diário|Diary)$/.test(b.textContent.trim()))`,
        12000
      );
      verificar("perfil tem separador Diário", Boolean(diarioOk));
      if (diarioOk) {
        await js(`[...document.querySelectorAll(".profile-tab")].find((b) => /^(Diário|Diary)$/.test(b.textContent.trim())).click()`);
        const seletor = '.diary-poster img[src$="logo.png?diario=fumo"]';
        const capaExiste = await esperar(`!!document.querySelector(${JSON.stringify(seletor)})`, 8000);
        if (capaExiste) await js(`document.querySelector(${JSON.stringify(seletor)}).scrollIntoView()`);
        const capaVisivel = capaExiste && await esperar(`(() => {
          const img = document.querySelector(${JSON.stringify(seletor)});
          if (!img?.naturalWidth || !img.hasAttribute("data-carregada")) return false;
          const a = img.getBoundingClientRect();
          const b = img.parentElement.getBoundingClientRect();
          const iguais = (x, y) => Math.abs(x - y) < 1;
          return a.width > 0 && iguais(a.width, b.width) && iguais(a.height, b.height) &&
            iguais(a.left, b.left) && iguais(a.top, b.top);
        })()`, 8000);
        verificar("Diário carrega a imagem dentro da moldura da capa", Boolean(capaVisivel));
      }

      const abriuWrapped = await navegarAte(`${base}/wrapped`);
      if (abriuWrapped && await esperar('!!document.querySelector(".wrapped-header select")', 8000)) {
        await js(`(() => {
          const anos = document.querySelector(".wrapped-header select");
          if (anos.value !== "2026" && [...anos.options].some((opcao) => opcao.value === "2026")) {
            anos.value = "2026";
            anos.dispatchEvent(new Event("change", { bubbles: true }));
          }
        })()`);
      }
      const resumoVisivel = abriuWrapped && await esperar(`(() => {
        const pagina = document.querySelector(".wrapped-page");
        if (!pagina || pagina.querySelector('[role="alert"]')) return false;
        return !!pagina.querySelector(".wrapped-slide") ||
          /ainda não tens filmes|haven't completed any films/i.test(pagina.textContent);
      })()`, 12000);
      verificar("Wrapped mostra o resumo ou o estado vazio com dados reais", Boolean(resumoVisivel));
    }

    // ── 6) Consola e rede ──────────────────────────────────────────────────
    const consola = [...new Set(estado.console)];
    const rede = [];
    const vistos = new Set();
    for (const f of estado.falhasRede) {
      const chave = `${f.status || ""}|${f.erro || ""}|${f.url}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      rede.push(f);
    }
    verificar("sem erros de consola no browser", consola.length === 0, consola.join(" | "));
    verificar(
      "sem pedidos falhados (HTTP >= 400 ou erro de rede)",
      rede.length === 0,
      rede.map((f) => `${f.status ? "HTTP " + f.status : f.erro} ${f.url}`).join(" | ")
    );

    if (falhas > 0) {
      const url = await js("location.href").catch(() => "?");
      const texto = await js("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 500)").catch(() => "");
      console.log(`\n[fumo-browser] diagnostico: ${url}`);
      for (const e of consola.slice(0, 10)) console.log("  consola: " + e);
      for (const f of rede.slice(0, 10)) {
        console.log(`  rede: ${f.status ? "HTTP " + f.status : f.erro} ${f.url}`);
      }
      if (texto) console.log("  ecra: " + texto);
      const errosServidor = saidaServidor.split(/\r?\n/).filter((l) => /Error|FALHA|EADDR|SQLITE/i.test(l)).slice(-6);
      for (const l of errosServidor) console.log("  servidor: " + l);
      if (saidaBrowser && !alvo) console.log("  browser: " + saidaBrowser.split(/\r?\n/).slice(-4).join(" | "));
    }
  } catch (e) {
    falhas++;
    console.error("[fumo-browser] erro: " + (e?.message || e));
  } finally {
    await limpar();
  }

  console.log(`\n[fumo-browser] ${ok} OK, ${falhas} falha(s)`);
  process.exitCode = falhas ? 1 : 0;
}

principal().catch((e) => {
  console.error("[fumo-browser] erro inesperado: " + (e?.stack || e));
  process.exitCode = 1;
});
