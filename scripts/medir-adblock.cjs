// Mede o que o bloqueador de anuncios APANHA e o que lhe ESCAPA num player.
//
// Porque existe: a lista de `electron/adblock.cjs` e' escrita a mao, com os
// dominios medidos em cada player. Os players trocam de dominios de anuncios
// sem avisar, e o resultado e' silencioso: o utilizador ve anuncios e nao ha
// nada no log a dizer o que passou. Isto carrega a pagina real numa janela
// Electron escondida, com o MESMO `installAdBlock` da app, e no fim imprime:
//   - os hosts que o bloqueador cancelou (o que ja' esta' na lista);
//   - os hosts que passaram, com a contagem (onde estao os anuncios novos).
//
// Uso: `npx electron scripts/medir-adblock.cjs --url="https://moviesapi.to/movie/27205"`
//      `MEDIR_SEGUNDOS=25 MEDIR_CLICAR=1 npx electron scripts/medir-adblock.cjs --url=...`
//
// Nao faz parte da app: nao e' empacotado (o `build.files` so' leva electron/**).
const { app, BrowserWindow, session } = require("electron");
const { installAdBlock } = require("../electron/adblock.cjs");

function arg(nome, omissao) {
  const p = process.argv.find((a) => a.startsWith(`--${nome}=`));
  return p ? p.slice(nome.length + 3) : omissao;
}

const ALVO = arg("url", "https://moviesapi.to/movie/27205");
const SEGUNDOS = Number(process.env.MEDIR_SEGUNDOS || 20);
const CLICAR = process.env.MEDIR_CLICAR === "1";
// Hosts cujos pedidos se quer ver um a um (para decidir se um CDN "duvidoso"
// serve so' unidades de anuncio ou tambem o player). Ex: MEDIR_VER=a.com,b.com
const VER = new Set(String(process.env.MEDIR_VER || "").split(",").filter(Boolean));

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.disableHardwareAcceleration();

const bloqueados = new Map();
const passaram = new Map();
const deQuem = new Map();
// O que cada host serviu (content-type + um exemplo de caminho). E' isto que
// separa um anuncio de um CDN de video: sem o MIME, bloquear `bicea.org` porque
// o nome nao inspira confianca e' como se mete um player preto em producao.
const serviu = new Map();

function contar(mapa, chave) {
  mapa.set(chave, (mapa.get(chave) || 0) + 1);
}

function host(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

app.whenReady().then(async () => {
  const ses = session.defaultSession;
  // Como numa instalacao nova: sem cache, sem service workers antigos. Um SW ja'
  // instalado responde por baixo do webRequest e os pedidos nem chegavam a ser
  // vistos — era uma medicao mentirosa.
  await ses.clearStorageData();
  await ses.clearCache();

  const quantos = installAdBlock(ses, (h) => contar(bloqueados, h));
  console.log(`[medir] adblock ativo (${quantos} dominios) em ${ALVO}`);
  console.log(`[medir] ${SEGUNDOS}s${CLICAR ? " + clique a meio" : ""}\n`);

  ses.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (d, cb) => {
    const h = host(d.url);
    if (h) {
      const tipo = String((d.responseHeaders || {})["Content-Type"] || (d.responseHeaders || {})["content-type"] || "?")
        .split(";")[0]
        .trim();
      const reg = serviu.get(h) || { tipos: new Set(), exemplo: d.url };
      reg.tipos.add(tipo || "?");
      serviu.set(h, reg);
    }
    cb({ responseHeaders: d.responseHeaders });
  });

  ses.webRequest.onBeforeSendHeaders({ urls: ["*://*/*"] }, (d, cb) => {
    const h = host(d.url);
    if (h) {
      contar(passaram, h);
      if (!deQuem.has(h)) deQuem.set(h, host(d.referrer || d.initiator || "") || "-");
      if (VER.has(h) || process.env.MEDIR_TODOS === "1") console.log(`   [url] ${d.url}`);
    }
    cb({ requestHeaders: d.requestHeaders });
  });

  const win = new BrowserWindow({
    show: false,
    width: 1100,
    height: 720,
    webPreferences: { sandbox: true, nodeIntegration: false, contextIsolation: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.loadURL(ALVO).catch((e) => console.log("[medir] loadURL falhou:", e.message));

  if (CLICAR) {
    // Os popunders so' disparam a um clique. O clique e' na janela escondida do
    // teste, nunca no ecra da pessoa.
    setTimeout(async () => {
      try {
        const [w, h] = win.getContentSize();
        win.webContents.sendInputEvent({ type: "mouseDown", x: w / 2, y: h / 2, button: "left", clickCount: 1 });
        win.webContents.sendInputEvent({ type: "mouseUp", x: w / 2, y: h / 2, button: "left", clickCount: 1 });
        console.log("[medir] clique enviado ao centro do player");
      } catch (e) {
        console.log("[medir] clique falhou:", e.message);
      }
    }, Math.min(8000, (SEGUNDOS * 1000) / 2));
  }

  setTimeout(() => {
    const ordenar = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
    console.log("\n=== BLOQUEADOS (ja' na lista) ===");
    for (const [h, n] of ordenar(bloqueados)) console.log(`  ${String(n).padStart(3)}  ${h}`);
    if (!bloqueados.size) console.log("  (nenhum)");

    console.log("\n=== PASSARAM (candidatos a anuncio) ===");
    for (const [h, n] of ordenar(passaram)) {
      const reg = serviu.get(h);
      const tipos = reg ? [...reg.tipos].join(",") : "?";
      console.log(`  ${String(n).padStart(3)}  ${h}   (via ${deQuem.get(h)}) [${tipos}]`);
      if (reg) console.log(`       ex: ${reg.exemplo}`);
    }
    // O que interessa nao e' "pediu segmentos", e' o video avancar: um player
    // com o HLS a ser pedido mas o <video> parado em 0 continua um player preto.
    // O player vive num <iframe> do vidnest.pro, por isso o documento principal
    // nao tem <video>: a sonda tem de descer aos frames.
    const sonda = `(() => { const v = document.querySelector("video");
      return v ? { t: +v.currentTime.toFixed(1), pronto: v.readyState, pausa: v.paused, dur: Math.round(v.duration || 0) } : null; })()`;
    const frames = [];
    (function juntar(f) {
      frames.push(f);
      for (const filho of f.frames || []) juntar(filho);
    })(win.webContents.mainFrame);

    const ler = () =>
      Promise.all(
        frames.map((f) =>
          f
            .executeJavaScript(sonda)
            .then((r) => ({ frame: f.url || "?", ...(r || { existe: false }) }))
            .catch(() => ({ frame: f.url || "?", erro: true }))
        )
      );

    (async () => {
      const antes = await ler();
      console.log("\n=== VIDEO ===\n  " + JSON.stringify(antes, null, 1).replace(/\n/g, "\n  "));

      if (process.env.MEDIR_REPRODUZIR === "1") {
        // Autoplay por politica nao prova nada: o player carrega e fica em pausa
        // (readyState 4, currentTime 0) mesmo com o stream perfeito. Aqui forca-se
        // o play e ve-se se o tempo ANDA — e' isso que separa "carregou" de
        // "da' para ver".
        const comVideo = antes.filter((f) => f.dur);
        for (const f of comVideo) {
          const frame = frames.find((x) => (x.url || "?") === f.frame);
          if (!frame) continue;
          await frame
            .executeJavaScript("document.querySelector('video')?.play?.().then(()=>'play ok').catch(e=>'play falhou: '+e.message)")
            .then((r) => console.log(`\n[reproduzir] ${f.frame} -> ${r}`))
            .catch(() => {});
        }
        await new Promise((r) => setTimeout(r, 6000));
        const depois = await ler();
        console.log("\n=== VIDEO (6 s depois do play) ===\n  " + JSON.stringify(depois, null, 1).replace(/\n/g, "\n  "));
      }
      app.quit();
    })().catch((e) => {
      console.log("\n=== VIDEO ===\n  nao foi possivel ler:", e.message);
      app.quit();
    });
  }, SEGUNDOS * 1000);
});
