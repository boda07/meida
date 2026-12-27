// Testa o VidRift e o VixSrc DENTRO da app, no Electron, com o adblock real.
//
// Porque existe: o `testar-embeds.mjs` prova a lista e a ligacao dos providers,
// e o `testar-adblock.cjs` prova a lista de dominios. Nenhum dos dois prova o
// que o utilizador ve: o player a tocar dentro do iframe da app, um clique real
// no centro do iframe (que e' o que dispara os popunders) e o video a continuar
// depois desse clique. Este script faz essa verificacao de ponta a ponta:
//
//   1. instala o mesmo `installAdBlock` da app numa sessao limpa do Electron;
//   2. abre a ficha de um filme na app e clica na fonte VidRift/VixSrc;
//   3. espera que o <video> do iframe esteja a tocar sozinho;
//   4. envia um clique real (mouseDown/mouseUp) ao centro do iframe;
//   5. confirma que o video continua a tocar e o tempo avancou;
//   6. confirma que houve anuncios bloqueados, nenhum host de anuncios passou,
//      nenhum popup foi tentado e o CDN de video recebeu pedidos.
//
// Uso:
//   node scripts/testar-electron-embeds.cjs
//   node scripts/testar-electron-embeds.cjs --provider=VixSrc
//   node scripts/testar-electron-embeds.cjs --tmdb=550 --url=http://127.0.0.1:5176
//
// Sem `--url`, constroi a web (`vite build`), arranca um servidor temporario
// (`SERVE_WEB=1`, base de dados temporaria, porta livre) e fecha-o no fim.
// Com `--url`, usa o servidor que ja' estiver a correr e nao constroi nada.
// Sob `npx electron scripts/testar-electron-embeds.cjs`, corre so' o teste.
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const RAIZ = path.resolve(__dirname, "..");
const DORMIR = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(nome, omissao) {
  const p = process.argv.find((a) => a.startsWith(`--${nome}=`));
  return p ? p.slice(nome.length + 3) : omissao;
}

/* ======================================================================== *
 *  Lado Node: prepara a app (build + servidor temporario) e lanca o Electron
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

async function lerSaude(base, limiteMs) {
  const fim = Date.now() + limiteMs;
  while (Date.now() < fim) {
    try {
      const r = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2500) });
      if (r.ok) return await r.json();
    } catch {
      // Ainda nao esta' a responder.
    }
    await DORMIR(300);
  }
  return null;
}

function construirWeb() {
  const vite = path.join(RAIZ, "web", "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(vite)) {
    console.error("[electron-embeds] falta o Vite em web/node_modules. Corre `npm --prefix web install`.");
    return false;
  }
  console.log("[electron-embeds] a construir web/dist...");
  const r = spawnSync(process.execPath, [vite, "build"], { cwd: path.join(RAIZ, "web"), stdio: "inherit" });
  if (r.error) {
    console.error("[electron-embeds] build falhou:", r.error.message);
    return false;
  }
  return r.status === 0;
}

function pararProcesso(proc) {
  if (!proc || proc.exitCode !== null) return Promise.resolve();
  return new Promise((res) => {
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

function apagarPasta(dir) {
  if (!dir) return;
  for (let i = 0; i < 3; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      // No Windows o ficheiro pode ainda estar preso: tenta outra vez.
    }
  }
}

async function orquestrar() {
  const alvo = arg("url", "").replace(/\/+$/, "");
  const provider = arg("provider", "ambos");
  const tmdb = arg("tmdb", "550");

  let base = alvo;
  let servidor = null;
  let dirTmp = null;
  let crianca = null;
  let saidaServidor = "";
  let limpo = false;

  const limpar = async () => {
    if (limpo) return;
    limpo = true;
    await pararProcesso(servidor);
    apagarPasta(dirTmp);
  };

  try {
    if (!base) {
      if (!construirWeb()) {
        process.exitCode = 1;
        return;
      }
      const porta = await portaLivre();
      base = `http://127.0.0.1:${porta}`;
      dirTmp = fs.mkdtempSync(path.join(os.tmpdir(), "meida-electron-embeds-"));
      servidor = spawn(process.execPath, ["src/index.js"], {
        cwd: path.join(RAIZ, "server"),
        env: {
          ...process.env,
          PORT: String(porta),
          HOST: "127.0.0.1",
          DB_DIR: dirTmp,
          SERVE_WEB: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
      });
      servidor.stdout.on("data", (d) => { saidaServidor += d.toString(); });
      servidor.stderr.on("data", (d) => { saidaServidor += d.toString(); });

      const saude = await lerSaude(base, 45000);
      if (!saude) {
        console.error("[electron-embeds] o servidor temporario nao arrancou.");
        console.error(saidaServidor.split(/\r?\n/).filter((l) => /Error|FALHA|EADDR|SQLITE/i.test(l)).slice(-8).join("\n"));
        process.exitCode = 1;
        return;
      }
      if (!saude.tmdbConfigured) {
        console.error("[electron-embeds] o servidor arrancou sem TMDB configurado (server/.env).");
        process.exitCode = 1;
        return;
      }
      console.log(`[electron-embeds] servidor temporario em ${base}`);
    } else {
      const saude = await lerSaude(base, 12000);
      if (!saude) {
        console.error(`[electron-embeds] a app nao responde em ${base}/api/health.`);
        process.exitCode = 1;
        return;
      }
    }

    let binElectron;
    try {
      binElectron = require("electron");
    } catch {
      binElectron = null;
    }
    if (typeof binElectron !== "string" || !fs.existsSync(binElectron)) {
      console.error(
        "[electron-embeds] Electron nao instalado. Corre `npm install` e `node node_modules/electron/install.js`."
      );
      process.exitCode = 1;
      return;
    }

    crianca = spawn(binElectron, [__filename, `--url=${base}`, `--provider=${provider}`, `--tmdb=${tmdb}`], {
      cwd: RAIZ,
      env: { ...process.env },
      stdio: "inherit",
    });
    const codigo = await new Promise((res) => {
      crianca.once("error", (e) => {
        console.error("[electron-embeds] nao consegui lancar o Electron:", e.message);
        res(1);
      });
      crianca.once("exit", (c) => res(c === null ? 1 : c));
    });
    process.exitCode = codigo;
  } catch (e) {
    console.error("[electron-embeds] erro:", e.message);
    process.exitCode = 1;
  } finally {
    await pararProcesso(crianca);
    await limpar();
  }
}

/* ======================================================================== *
 *  Lado Electron: o teste dentro da janela escondida
 * ======================================================================== */

function iniciarElectron() {
  const { app, BrowserWindow, session } = require("electron");
  const { installAdBlock, adHostFor, AD_HOSTS } = require(path.join(RAIZ, "electron", "adblock.cjs"));

  const BASE = arg("url", "http://127.0.0.1:5176").replace(/\/+$/, "");
  const TMDB = arg("tmdb", "550");
  const PEDIDO = arg("provider", "ambos");
  const ESPERA_CLIQUE_MS = Number(arg("espera", "5000"));
  const TEMPO_MAX_MS = Number(arg("timeout", "150000"));

  // Cada provider tem os hosts medidos em 2026-12-18. Os `obrigatorios` sao os
  // que o bloqueador tem de apanhar para o teste provar que o adblock trabalha
  // (e nao apenas que a pagina nao pediu anuncios por acaso).
  const CONFIG = {
    VidRift: {
      nome: "VidRift",
      frame: "embed.vidrift.net",
      iframeHost: "vidrift.net",
      videoCdn: ["hscow.com"],
      anuncios: [
        "kappascurrane.rest",
        "sebundydis.com",
        "eryngosseamrog.cyou",
        "eideticappealsoreodon.cfd",
        "intellipopup.com",
        "usrpubtrck.com",
        "yamaexchange.com",
        "s8ey.com",
      ],
      obrigatorios: ["kappascurrane.rest", "sebundydis.com"],
    },
    VixSrc: {
      nome: "VixSrc",
      frame: "vixsrc.to/embed/",
      iframeHost: "vixsrc.to",
      videoCdn: ["vix-content.net"],
      anuncios: ["spbgc.com", "my.rtmark.net", "bef77.com", "analytics.vixcloud.cc"],
      obrigatorios: ["spbgc.com", "analytics.vixcloud.cc"],
    },
  };

  let ok = 0;
  let falhas = 0;
  function verificar(nome, cond, extra = "") {
    if (cond) {
      ok++;
      console.log("  OK    " + nome);
    } else {
      falhas++;
      console.log("  FALHA " + nome + (extra ? "  ->  " + extra : ""));
    }
  }

  const host = (url) => {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return null;
    }
  };
  const contar = (mapa, chave) => mapa.set(chave, (mapa.get(chave) || 0) + 1);
  const pertence = (h, dominio) => h === dominio || h.endsWith("." + dominio);

  function framesDe(win) {
    const out = [];
    (function juntar(f) {
      out.push(f);
      for (const filho of f.frames || []) juntar(filho);
    })(win.webContents.mainFrame);
    return out;
  }

  // Le o <video> do iframe do provider (o VixSrc tem um iframe dentro de outro).
  async function estadoVideo(win, cfg) {
    const frames = framesDe(win).filter((f) => (f.url || "").includes(cfg.frame));
    let semVideo = null;
    for (const f of frames) {
      try {
        const v = await f.executeJavaScript(`(() => {
          const el = document.querySelector("video");
          if (!el) return null;
          return {
            t: +el.currentTime.toFixed(1),
            pausa: el.paused,
            dur: Math.round(el.duration || 0),
            pronto: el.readyState,
          };
        })()`);
        if (v) return { frame: f.url, video: v };
        if (!semVideo) semVideo = { frame: f.url, video: null };
      } catch (e) {
        if (!semVideo) semVideo = { frame: f.url, video: null, erro: e.message };
      }
    }
    return semVideo || {
      frame: null,
      video: null,
      frames: framesDe(win).map((f) => f.url).filter(Boolean).slice(0, 8),
    };
  }

  async function esperarVideo(win, cfg, condicao, limiteMs = 25000) {
    const fim = Date.now() + limiteMs;
    let ultimo = null;
    while (Date.now() < fim) {
      ultimo = await estadoVideo(win, cfg);
      if (condicao(ultimo)) return ultimo;
      await DORMIR(400);
    }
    return ultimo;
  }

  async function clicarNoIframe(win, cfg) {
    const info = await win.webContents.executeJavaScript(`(() => {
      const f = document.querySelector('iframe[src*="${cfg.iframeHost}"]');
      if (!f) return { erro: "iframe do player nao encontrado" };
      f.scrollIntoView({ block: "center", inline: "center" });
      const r = f.getBoundingClientRect();
      const x = Math.round(r.left + r.width / 2);
      const y = Math.round(r.top + r.height / 2);
      const alvo = document.elementFromPoint(x, y);
      return {
        x, y,
        w: Math.round(r.width),
        h: Math.round(r.height),
        src: f.src,
        alvo: alvo ? alvo.tagName : null,
        dentro: alvo === f,
      };
    })()`).catch((e) => ({ erro: e.message }));

    if (!info || info.erro) return { ok: false, ...info };
    if (info.w < 50 || info.h < 50) return { ok: false, ...info, erro: "iframe demasiado pequeno" };
    if (!info.dentro) return { ok: false, ...info, erro: `o centro do iframe esta' tapado por ${info.alvo}` };

    win.webContents.sendInputEvent({ type: "mouseDown", x: info.x, y: info.y, button: "left", clickCount: 1 });
    win.webContents.sendInputEvent({ type: "mouseUp", x: info.x, y: info.y, button: "left", clickCount: 1 });
    return { ok: true, ...info };
  }

  async function correrProvider(nome) {
    const cfg = CONFIG[nome];
    console.log(`\n=== ${nome} ===`);

    const ses = session.fromPartition(`teste-embeds-${nome.toLowerCase()}-${Date.now()}`);
    await ses.clearStorageData();
    await ses.clearCache();

    const bloqueados = new Map();
    const passaram = new Map();
    const deQuem = new Map();
    const popups = [];
    const navegacoes = [];

    const quantos = installAdBlock(ses, (h) => contar(bloqueados, h));
    verificar(`${nome}: adblock ativo (${quantos} dominios)`, quantos === AD_HOSTS.length && quantos > 0);

    ses.webRequest.onBeforeSendHeaders({ urls: ["*://*/*"] }, (d, cb) => {
      const h = host(d.url);
      if (h) {
        contar(passaram, h);
        if (!deQuem.has(h)) deQuem.set(h, host(d.referrer || d.initiator || "") || "-");
      }
      cb({ requestHeaders: d.requestHeaders });
    });

    const win = new BrowserWindow({
      show: false,
      width: 1280,
      height: 900,
      webPreferences: {
        session: ses,
        sandbox: true,
        nodeIntegration: false,
        contextIsolation: true,
      },
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
      popups.push(url);
      return { action: "deny" };
    });
    win.webContents.on("will-navigate", (event, url) => {
      if (!url.startsWith(BASE + "/") && url !== BASE) {
        navegacoes.push(url);
        event.preventDefault();
      }
    });

    try {
      const urlApp = `${BASE}/details/movie/${TMDB}?electron-embeds=${Date.now()}`;
      const carregou = await win.loadURL(urlApp).then(() => true).catch((e) => {
        console.log(`  [${nome}] loadURL falhou: ${e.message}`);
        return false;
      });
      verificar(`${nome}: ficha do filme ${TMDB} abriu`, carregou);
      if (!carregou) return;

      let clicou = false;
      for (let i = 0; i < 50 && !clicou; i++) {
        clicou = await win.webContents.executeJavaScript(`(() => {
          const b = [...document.querySelectorAll(".sources-list button")]
            .find((x) => x.textContent.trim() === ${JSON.stringify(cfg.nome)});
          if (!b) return false;
          b.click();
          return true;
        })()`).catch(() => false);
        if (!clicou) await DORMIR(300);
      }
      verificar(`${nome}: botao da fonte encontrado e clicado`, clicou);
      if (!clicou) return;

      const antes = await esperarVideo(
        win,
        cfg,
        (e) => e.video && e.video.pronto >= 2 && !e.video.pausa && e.video.t >= 0.5,
        25000
      );
      const vAntes = antes?.video;
      verificar(
        `${nome}: video a tocar antes do clique`,
        Boolean(vAntes && vAntes.pronto >= 2 && !vAntes.pausa && vAntes.t >= 0.5),
        JSON.stringify(antes)
      );
      if (!vAntes) return;
      console.log(`  antes: t=${vAntes.t}s pausa=${vAntes.pausa} pronto=${vAntes.pronto} dur=${vAntes.dur}s`);

      const clique = await clicarNoIframe(win, cfg);
      verificar(
        `${nome}: clique real enviado ao centro do iframe`,
        Boolean(clique?.ok),
        JSON.stringify(clique)
      );
      if (!clique?.ok) return;
      console.log(`  clique: (${clique.x},${clique.y}) dentro do iframe=${clique.dentro}`);

      await DORMIR(ESPERA_CLIQUE_MS);

      const depois = await estadoVideo(win, cfg);
      const vDepois = depois?.video;
      const avancou = Boolean(
        vDepois &&
          !vDepois.pausa &&
          vDepois.pronto >= 2 &&
          vDepois.t >= vAntes.t + 2.5
      );
      verificar(
        `${nome}: video continua a tocar depois do clique`,
        avancou,
        `antes=${JSON.stringify(vAntes)} depois=${JSON.stringify(vDepois)}`
      );
      console.log(`  depois: t=${vDepois?.t}s pausa=${vDepois?.pausa} pronto=${vDepois?.pronto}`);

      verificar(
        `${nome}: o iframe continua no player`,
        String(depois?.frame || "").includes(cfg.frame),
        String(depois?.frame || "(sem frame do provider)")
      );
      verificar(`${nome}: nenhum popup tentado`, popups.length === 0, popups.join(", "));
      verificar(
        `${nome}: nenhuma navegacao para fora da app`,
        navegacoes.length === 0,
        navegacoes.join(", ")
      );

      const hostsBloqueados = [...bloqueados.keys()];
      const obrigatoriosApanhados = cfg.obrigatorios.filter((h) => bloqueados.has(h));
      verificar(
        `${nome}: anuncios conhecidos bloqueados`,
        obrigatoriosApanhados.length > 0,
        `esperados=${cfg.obrigatorios.join(",")} bloqueados=${hostsBloqueados.join(",") || "(nenhum)"}`
      );
      const vazados = [...passaram.keys()].filter((h) => adHostFor("https://" + h + "/"));
      verificar(
        `${nome}: nenhum dominio de anuncios passou`,
        vazados.length === 0,
        vazados.join(", ")
      );
      const cdnOk = [...passaram.keys()].some((h) => cfg.videoCdn.some((d) => pertence(h, d)));
      verificar(
        `${nome}: CDN de video recebeu pedidos`,
        cdnOk,
        [...passaram.keys()].join(", ")
      );

      const ordenar = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
      console.log(
        `  bloqueados: ${ordenar(bloqueados).map(([h, n]) => `${h} (${n})`).join(", ") || "(nenhum)"}`
      );
      const passouSemLocal = ordenar(passaram).filter(([h]) => h !== "127.0.0.1");
      console.log(
        `  passaram: ${passouSemLocal.map(([h, n]) => `${h} (${n}) via ${deQuem.get(h)}`).join(", ") || "(nenhum)"}`
      );
    } finally {
      try {
        win.destroy();
      } catch {
        // Ja' fechada.
      }
    }
  }

  app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
  app.disableHardwareAcceleration();
  // A janela escondida e' destruida no fim de cada provider; sem este ouvinte
  // o Electron fecharia a app entre o VidRift e o VixSrc.
  app.on("window-all-closed", () => {});

  app.whenReady().then(async () => {
    // Rede de seguranca: um teste que pendura nao pode deixar o Electron vivo.
    const relogio = setTimeout(() => {
      console.error(`\n[electron-embeds] tempo esgotado (${TEMPO_MAX_MS} ms).`);
      app.exit(2);
    }, TEMPO_MAX_MS);

    try {
      const mapa = { vidrift: "VidRift", vixsrc: "VixSrc", ambos: "ambos" };
      const pedido = mapa[PEDIDO.toLowerCase()];
      if (!pedido) {
        console.error(`[electron-embeds] provider invalido: ${PEDIDO}. Usa VidRift, VixSrc ou ambos.`);
        app.exit(1);
        return;
      }
      const lista = pedido === "ambos" ? ["VidRift", "VixSrc"] : [pedido];
      console.log(`[electron-embeds] app=${BASE} filme=${TMDB} providers=${lista.join(", ")}`);

      for (const nome of lista) await correrProvider(nome);

      console.log(`\n[electron-embeds] ${ok} OK, ${falhas} falha(s)`);
      clearTimeout(relogio);
      app.exit(falhas ? 1 : 0);
    } catch (e) {
      console.error("[electron-embeds] erro inesperado:", e && e.stack ? e.stack : e);
      clearTimeout(relogio);
      app.exit(1);
    }
  });
}

if (process.versions.electron) {
  iniciarElectron();
} else {
  orquestrar();
}
