// Teste de reproducao REAL no Electron escondido, com o MESMO adblock da app.
//
// Porque existe: a sonda de APIs externas classifica os players pela pagina
// HTTP, mas uma pagina 200 nao prova que o <video> toca. O VidAPI dava 200 com
// uma pagina de erro, o VidRift so' responde dentro de um iframe, o vidnest.fun
// agora redirecciona para vidnest.org e o site expulsa para about:blank quem tem
// DevTools/CDP ligado. Por isso a medicao e' feita sem CDP: numa BrowserWindow
// escondida, com o adblock real, o player dentro de um <iframe> (como na app) e
// a leitura do DOM por `executeJavaScript`.
//
// Uso (normalmente lancado por scripts/reproducaoPlayers.mjs):
//   npx electron scripts/verificar-reproducao.cjs --trabalho=alvos.json --saida=resultado.json
//
// Trabalho: { alvos: [{ ordem?, id, nome, tipo, url, modo?, nativo? }] }
//   - iframe (omissao): `url` e' a pagina do player, carregada num <iframe>.
//   - nativo (`modo: "nativo"`): `nativo: { url, isM3U8, referer }` e' o video
//     extraido pelo leitor nativo; a pagina local tem um <video> + hls.js e um
//     proxy local que poe o Referer/Origin e reescreve playlists HLS.
// Saida: { ok: true, resultados: [{ ordem, id, nome, tipo, url, urlFinal,
//   titulo, duracaoS, prontoMax, avancouS, pausado, erro, desafioAntiBot,
//   videoUrl, videoHost, videoHttpStatus, videoHttpContentType, videoErroRede,
//   videoErroMidia, bloqueados, ms }] }
//
// A causa tecnica da falha fica guardada em videoUrl/videoHost (o URL sem query
// string, para nao guardar tokens assinados), no estado HTTP/content-type do
// pedido de midia e nos erros de rede/do proprio <video>.
//
// O criterio (duracao minima, readyState 4, avanco minimo, pausa) vive em
// server/src/services/providerRegras.js (`vereditoReproducao`). Aqui so' se mede.
const { app, BrowserWindow, session } = require("electron");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { installAdBlock } = require("../electron/adblock.cjs");

function arg(nome, omissao) {
  const p = process.argv.find((a) => a.startsWith(`--${nome}=`));
  return p ? p.slice(nome.length + 3) : omissao;
}

const TRABALHO = arg("trabalho", "");
const SAIDA = arg("saida", "");
const PERFIL = arg("perfil", "");
const ESPERA_MS = Math.max(1000, Number(process.env.REPRODUCAO_ESPERA_MS) || 30000);
const MEDICAO_MS = Math.max(1000, Number(process.env.REPRODUCAO_MEDICAO_MS) || 4000);
const MAX_CLIQUES = 10;
const INTERVALO_CLIQUE_MS = 2500;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let duracaoMinimaS = 60;

// Cada execucao do motor usa um perfil temporario proprio quando a ponte o
// pede. Varios Electron em paralelo deixam de partilhar cache/cookies/locks do
// perfil por omissao, que faziam falhar pedidos de forma intermitente.
if (PERFIL) {
  try {
    fs.mkdirSync(PERFIL, { recursive: true });
    app.setPath("userData", PERFIL);
    app.setPath("sessionData", PERFIL);
  } catch {
    // perfil temporario indisponivel: usa o perfil por omissao
  }
}

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("mute-audio");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.disableHardwareAcceleration();
// Cada alvo fecha a sua janela; sem este ouvinte o Electron sairia com 0 quando
// a primeira fechasse (window-all-closed) e nao escrevia o resultado.
app.on("window-all-closed", () => {});

function escaparHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// O wrapper local faz o papel da pagina da MEIDA: o player vive num <iframe>
// (como no Player.jsx), com `allow="autoplay..."` e `referrerpolicy="origin"`.
// Servir por http://127.0.0.1 da' o mesmo tipo de Referer que a app local.
function htmlPlayer(url) {
  return (
    `<!doctype html><html><head><meta charset="utf-8"><style>` +
    `html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#000}` +
    `iframe{display:block;width:100vw;height:100vh;border:0}` +
    `</style></head><body><iframe src="${escaparHtml(url)}" ` +
    `allow="autoplay; encrypted-media; fullscreen; picture-in-picture" ` +
    `allowfullscreen referrerpolicy="origin"></iframe></body></html>`
  );
}

// Desafio anti-bot no browser (Cloudflare Turnstile, por exemplo): nao e' prova
// de que o player morreu, tal como o `bloqueioWaf` da sonda HTTP. O SuperEmbed
// fica preso num Turnstile quando corre dentro de um iframe.
const DESAFIO_RE =
  /challenges\.cloudflare\.com|checking your browser|just a moment\.\.\.|attention required!?\s*\|\s*cloudflare|verify you are human/i;

const SONDA = `(() => {
  const videos = [...document.querySelectorAll("video")];
  return {
    titulo: document.title || "",
    href: location.href || "",
    erroPagina: typeof window.__meidaErro === "string" ? window.__meidaErro.slice(0, 200) : "",
    videos: videos.map((v) => ({
      dur: Number.isFinite(v.duration) ? v.duration : 0,
      t: Number.isFinite(v.currentTime) ? v.currentTime : 0,
      pausa: !!v.paused,
      pronto: Number(v.readyState) || 0,
      w: Number(v.videoWidth) || 0,
      h: Number(v.videoHeight) || 0,
      src: (v.currentSrc || v.src || "").slice(0, 180),
      erro: v.error ? v.error.message || "codigo " + v.error.code : null,
    })),
  };
})()`;

// URL curta para o relatorio: so' http(s), sem query string nem fragmento
// (os CDNs assinam o video com tokens que nao podem ir para a issue).
function urlCurta(valor) {
  const s = String(valor || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return (u.origin + u.pathname).slice(0, 200);
  } catch {
    const semQuery = s.split("?")[0].split("#")[0];
    return /^https?:\/\//i.test(semQuery) ? semQuery.slice(0, 200) : "";
  }
}

function hostDe(valor) {
  try {
    return new URL(String(valor || "")).hostname || "";
  } catch {
    return "";
  }
}

function tipoConteudo(headers) {
  if (!headers || typeof headers !== "object") return "";
  for (const [k, v] of Object.entries(headers)) {
    if (String(k).toLowerCase() === "content-type") {
      const valor = Array.isArray(v) ? v[0] : v;
      return String(valor || "").split(";")[0].trim().toLowerCase().slice(0, 80);
    }
  }
  return "";
}

const UA_MEDIA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36";

const HLS_CANDIDATOS = [
  path.join(__dirname, "..", "node_modules", "hls.js", "dist", "hls.min.js"),
  path.join(__dirname, "..", "web", "node_modules", "hls.js", "dist", "hls.min.js"),
];

function lerHlsJs() {
  for (const p of HLS_CANDIDATOS) {
    try {
      if (fs.existsSync(p)) return fs.readFileSync(p);
    } catch {
      // tenta o proximo caminho
    }
  }
  return null;
}

// Pagina local para os leitores NATIVOS (Cinejoy/VidLink e MegaPlay): um
// <video> normal para mp4 ou hls.js para HLS. O pedido do video passa pelo
// proxy local (`/nat/proxy`) para levar o Referer/Origin do provider e
// reescrever as playlists, como o `/api/proxy` da app.
function htmlNativo({ url, isM3U8, referer }) {
  const cfg = JSON.stringify({
    src: `/nat/proxy?u=${encodeURIComponent(url)}&ref=${encodeURIComponent(referer || "")}`,
    hls: Boolean(isM3U8),
  }).replace(/</g, "\\u003c");
  return (
    `<!doctype html><html><head><meta charset="utf-8"><title>Nativo MEIDA</title><style>` +
    `html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#000}` +
    `video{display:block;width:100vw;height:100vh;background:#000}` +
    `</style></head><body><video id="v" playsinline muted></video>` +
    (isM3U8 ? `<script src="/hls.min.js"></script>` : "") +
    `<script>(() => {` +
    `const cfg = ${cfg};` +
    `const video = document.getElementById("v");` +
    `const falha = (msg) => { window.__meidaErro = String(msg || "erro").slice(0, 200); };` +
    `if (!cfg.hls) { video.src = cfg.src; return; }` +
    `if (window.Hls && Hls.isSupported()) {` +
    `const hls = new Hls({ enableWorker: true });` +
    `hls.on(Hls.Events.ERROR, (_ev, data) => { if (data && data.fatal) falha("hls: " + (data.type || "erro") + " " + (data.details || "")); });` +
    `hls.on(Hls.Events.MEDIA_ATTACHED, () => hls.loadSource(cfg.src));` +
    `hls.attachMedia(video);` +
    `window.__meidaHls = hls;` +
    `} else if (video.canPlayType("application/vnd.apple.mpegurl")) {` +
    `video.src = cfg.src;` +
    `} else { falha("hls.js indisponivel"); }` +
    `})();</script></body></html>`
  );
}

function reescreverPlaylistNativo(texto, baseUrl, referer) {
  const prox = (valor) => {
    let abs;
    try {
      abs = new URL(String(valor), baseUrl).toString();
    } catch {
      return valor;
    }
    return `/nat/proxy?u=${encodeURIComponent(abs)}&ref=${encodeURIComponent(referer || "")}`;
  };
  return String(texto || "")
    .split("\n")
    .map((linha) => {
      const t = linha.trim();
      if (!t) return linha;
      if (t.startsWith("#")) {
        return linha.replace(/URI="([^"]+)"/g, (_, x) => `URI="${prox(x)}"`);
      }
      return prox(t);
    })
    .join("\n");
}

function anotarNativo(estado, alvoUrl, dados) {
  if (!estado || !estado.nativo) return;
  const n = estado.nativo;
  const status = dados.status === undefined ? null : Number(dados.status) || null;
  const erro = dados.erro ? String(dados.erro) : "";
  const contentType = dados.contentType !== undefined ? String(dados.contentType || "") : "";
  const falhou = Boolean(erro) || (status !== null && status >= 400);
  if (falhou) {
    Object.assign(n, {
      url: urlCurta(alvoUrl) || n.url,
      host: hostDe(alvoUrl) || n.host,
      status,
      contentType,
      erro,
    });
  } else if (!n.status && !n.erro) {
    Object.assign(n, {
      url: urlCurta(alvoUrl) || n.url,
      host: hostDe(alvoUrl) || n.host,
      status,
      contentType,
      erro: "",
    });
  }
}

async function proxyNativo(req, res, u, estado) {
  const alvoUrl = u.searchParams.get("u") || "";
  const ref = u.searchParams.get("ref") || "";
  if (!/^https?:\/\//i.test(alvoUrl)) {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("URL invalido");
    return;
  }
  const headers = { "User-Agent": UA_MEDIA, Accept: "*/*" };
  if (ref) {
    headers.Referer = ref;
    try {
      headers.Origin = new URL(ref).origin;
    } catch {
      // referer invalido: segue sem Origin
    }
  }
  if (req.headers.range) headers.Range = req.headers.range;
  let r;
  try {
    r = await fetch(alvoUrl, {
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(45000),
    });
  } catch (e) {
    anotarNativo(estado, alvoUrl, {
      erro: e?.name === "TimeoutError" ? "tempo esgotado" : e?.message || "erro de rede",
    });
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
      res.end("proxy nativo falhou");
    }
    return;
  }
  const ct = String(r.headers?.get?.("content-type") || "");
  const urlFinal = r.url || alvoUrl;
  anotarNativo(estado, alvoUrl, { status: r.status, contentType: ct });
  const ehPlaylist =
    /\.m3u8(\?|$)/i.test(alvoUrl) ||
    /\.m3u8(\?|$)/i.test(urlFinal) ||
    /mpegurl/i.test(ct);
  if (ehPlaylist) {
    let texto;
    try {
      texto = await r.text();
    } catch (e) {
      anotarNativo(estado, alvoUrl, {
        status: r.status,
        contentType: ct,
        erro: e?.message || "erro a ler playlist",
      });
      if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
      res.end();
      return;
    }
    if (!r.ok) {
      anotarNativo(estado, alvoUrl, { status: r.status, contentType: ct });
      res.writeHead(r.status, {
        "content-type": "text/plain; charset=utf-8",
        "access-control-allow-origin": "*",
      });
      res.end(String(texto || "").slice(0, 500));
      return;
    }
    res.writeHead(r.status, {
      "content-type": "application/vnd.apple.mpegurl",
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
    });
    res.end(reescreverPlaylistNativo(texto, urlFinal, ref));
    return;
  }
  const cab = { "access-control-allow-origin": "*" };
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const v = r.headers?.get?.(h);
    if (v) cab[h] = v;
  }
  res.writeHead(r.status, cab);
  if (!r.body) {
    res.end();
    return;
  }
  const reader = r.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
  } catch (e) {
    anotarNativo(estado, alvoUrl, {
      status: r.status,
      contentType: ct,
      erro: e?.message || "erro a ler video",
    });
  }
  res.end();
}

function comPrazo(promessa, ms, motivo) {
  let timer;
  return Promise.race([
    Promise.resolve(promessa).finally(() => clearTimeout(timer)),
    new Promise((_, rej) => {
      timer = setTimeout(() => rej(new Error(motivo)), ms);
    }),
  ]);
}

function framesDe(win) {
  try {
    const main = win.webContents.mainFrame;
    if (Array.isArray(main.framesInSubtree)) return main.framesInSubtree;
    const out = [];
    (function juntar(f) {
      if (!f) return;
      out.push(f);
      for (const filho of f.frames || []) juntar(filho);
    })(main);
    return out;
  } catch {
    // janela fechada
    return [];
  }
}

async function lerFrames(win) {
  const frames = framesDe(win);
  const videos = [];
  let titulo = "";
  let urlQuadro = "";
  let desafio = "";
  let erroQuadro = "";
  await Promise.all(
    frames.map(async (f) => {
      let r;
      try {
        r = await comPrazo(f.executeJavaScript(SONDA), 2500, "timeout a ler o DOM");
      } catch {
        return;
      }
      if (!r || typeof r !== "object") return;
      const href = String(r.href || "");
      const tituloQuadro = String(r.titulo || "").slice(0, 160);
      if (tituloQuadro && !titulo) titulo = tituloQuadro;
      if (!erroQuadro && r.erroPagina) erroQuadro = String(r.erroPagina).slice(0, 200);
      if (!desafio && DESAFIO_RE.test(`${tituloQuadro} ${href}`)) {
        desafio = `desafio anti-bot no browser (Cloudflare: ${tituloQuadro || "sem titulo"})`;
      }
      if (href && /^https?:/i.test(href) && !href.startsWith("http://127.0.0.1:")) {
        urlQuadro = href;
      }
      const vs = Array.isArray(r.videos) ? r.videos : [];
      for (let i = 0; i < vs.length; i++) {
        videos.push({
          ...vs[i],
          frame: f,
          frameUrl: href,
          indice: i,
          titulo: tituloQuadro,
        });
      }
    })
  );
  return { videos, titulo, urlQuadro, desafio, erroQuadro };
}

function melhorVideo(videos) {
  const comDur = videos.filter((v) => Number.isFinite(v.dur) && v.dur > 0);
  if (comDur.length) return comDur.reduce((a, b) => (b.dur > a.dur ? b : a));
  return videos[0] || null;
}

// So' um video com duracao de titulo conta para iniciar a medicao: um anuncio
// ou preview curto que aparece primeiro nao pode prender o candidato.
function melhorVideoLongo(videos, minimo) {
  const bons = videos.filter((v) => Number.isFinite(v.dur) && v.dur >= minimo);
  if (!bons.length) return null;
  return bons.reduce((a, b) => (b.dur > a.dur ? b : a));
}

async function pedirPlay(v) {
  try {
    return await comPrazo(
      v.frame.executeJavaScript(`(() => {
        const v = document.querySelectorAll("video")[${Number(v.indice)}];
        if (!v) return "sem video";
        try {
          const p = v.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
          return "play chamado";
        } catch (e) {
          return "play erro: " + (e && e.message ? e.message : e);
        }
      })()`),
      2000,
      "timeout play"
    );
  } catch (e) {
    return "play erro: " + (e.message || e);
  }
}

function clicar(win) {
  try {
    const [w, h] = win.getContentSize();
    const x = Math.round(w / 2);
    const y = Math.round(h / 2);
    win.webContents.sendInputEvent({ type: "mouseDown", x, y, button: "left", clickCount: 1 });
    win.webContents.sendInputEvent({ type: "mouseUp", x, y, button: "left", clickCount: 1 });
  } catch {
    // janela fechada
  }
}

async function medirAlvo(win, alvo, base, ordem, estado, minimoDuracaoS) {
  const inicio = Date.now();
  const bloqueiosAntes = estado.bloqueados;
  if (Array.isArray(estado.midia)) estado.midia.length = 0;
  if (alvo.modo === "nativo" && alvo.nativo && alvo.nativo.url) {
    estado.nativo = {
      url: urlCurta(alvo.nativo.url),
      host: hostDe(alvo.nativo.url),
      status: null,
      contentType: "",
      erro: "",
    };
  } else {
    estado.nativo = null;
  }
  let urlFinal = alvo.url;
  let tituloPagina = "";
  const pagina =
    alvo.modo === "nativo" && alvo.nativo
      ? `${base}/nativo?u=${encodeURIComponent(alvo.nativo.url)}&hls=${
          alvo.nativo.isM3U8 ? "1" : "0"
        }&ref=${encodeURIComponent(alvo.nativo.referer || "")}`
      : `${base}/player?url=${encodeURIComponent(alvo.url)}`;
  try {
    win.loadURL(pagina).catch(() => {});
  } catch {
    // fica registado na falta de resultado
  }

  let candidato = null;
  let primeiroComVideo = null;
  let ultimo = null;
  let t0 = 0;
  let prontoMax = 0;
  let durMax = 0;
  let erroVideo = null;
  let desafio = "";
  let srcVideo = "";
  let cliques = 0;
  let ultimoClique = 0;
  let ultimoPlay = 0;
  let medindo = false;
  let limiteMedicao = 0;
  const limiteEspera = inicio + ESPERA_MS;
  const limiteTotal = inicio + ESPERA_MS + MEDICAO_MS + 6000;

  while (Date.now() < limiteTotal) {
    if (!win.isDestroyed()) {
      const leitura = await lerFrames(win);
      if (leitura.titulo && !tituloPagina) tituloPagina = leitura.titulo;
      if (leitura.urlQuadro) urlFinal = leitura.urlQuadro;
      if (leitura.desafio && !desafio) desafio = leitura.desafio;
      if (leitura.erroQuadro && !erroVideo) erroVideo = leitura.erroQuadro;
      const videos = leitura.videos;
      if (videos.length && !primeiroComVideo) {
        primeiroComVideo = videos.find((v) => Number.isFinite(v.dur) && v.dur > 0) || videos[0];
        if (primeiroComVideo && primeiroComVideo.src) srcVideo = String(primeiroComVideo.src);
      }
      for (const v of videos) {
        if (Number.isFinite(v.dur) && v.dur > durMax) durMax = v.dur;
        if (Number(v.pronto) > prontoMax) prontoMax = Number(v.pronto) || 0;
        if (v.erro) erroVideo = v.erro;
      }
      const m = melhorVideoLongo(videos, minimoDuracaoS);
      if (m) {
        const chave = `${m.frameUrl}|${m.src}|${m.indice}`;
        if (!candidato || candidato.chave !== chave) {
          candidato = { chave, frame: m.frame, indice: m.indice, frameUrl: m.frameUrl };
          if (m.src) srcVideo = String(m.src);
          t0 = Number(m.t) || 0;
          prontoMax = Math.max(prontoMax, Number(m.pronto) || 0);
          durMax = Math.max(durMax, Number(m.dur) || 0);
          medindo = false;
          limiteMedicao = 0;
          ultimoPlay = 0;
        }
        ultimo = m;
        prontoMax = Math.max(prontoMax, Number(m.pronto) || 0);
        if (Number(m.dur) > durMax) durMax = Number(m.dur);
        // A janela de 4 s so' comeca quando o candidato esta' a tocar em
        // condicoes (readyState 4 e o tempo a avancar). Uma pagina lenta
        // (rede/CPU em paralelo) tem ate' ao prazo de espera para carregar o
        // buffer, em vez de gastar a medicao ainda a carregar.
        const avancouAgora = Number(m.t) - t0 > 0.2;
        if (!medindo && Number(m.pronto) >= 4 && !m.pausa && avancouAgora) {
          medindo = true;
          limiteMedicao = Date.now() + MEDICAO_MS;
        }
      }
    }
    const agora = Date.now();
    const emReproducao =
      ultimo && !ultimo.pausa && Number.isFinite(ultimo.t) && ultimo.t - t0 > 0.2;
    if (candidato && ultimo && !emReproducao && agora - ultimoPlay >= 1000) {
      ultimoPlay = agora;
      void pedirPlay(ultimo);
    }
    if (
      !emReproducao &&
      cliques < MAX_CLIQUES &&
      agora - inicio >= INTERVALO_CLIQUE_MS &&
      agora - ultimoClique >= INTERVALO_CLIQUE_MS
    ) {
      if (!win.isDestroyed()) clicar(win);
      cliques++;
      ultimoClique = agora;
    }
    if (medindo && agora >= limiteMedicao) break;
    if (!medindo && agora >= limiteEspera) break;
    await dormir(350);
  }

  const ms = Date.now() - inicio;

  // Leitura final do mesmo <video> (ou do maior video que existir agora).
  let final = ultimo;
  if (candidato && candidato.frame && !(candidato.frame.isDestroyed && candidato.frame.isDestroyed())) {
    try {
      const r = await comPrazo(
        candidato.frame.executeJavaScript(`(() => {
          const v = document.querySelectorAll("video")[${Number(candidato.indice)}];
          if (!v) return null;
          return {
            dur: Number.isFinite(v.duration) ? v.duration : 0,
            t: Number.isFinite(v.currentTime) ? v.currentTime : 0,
            pausa: !!v.paused,
            pronto: Number(v.readyState) || 0,
            src: (v.currentSrc || v.src || "").slice(0, 300),
            erro: v.error ? v.error.message || "codigo " + v.error.code : null,
          };
        })()`),
        2500,
        "timeout leitura final"
      );
      if (r) {
        final = { ...(final || {}), ...r };
        if (r.src) srcVideo = String(r.src);
        prontoMax = Math.max(prontoMax, Number(r.pronto) || 0);
        if (Number.isFinite(r.dur) && r.dur > durMax) durMax = r.dur;
        if (r.erro) erroVideo = r.erro;
      }
    } catch {
      // frame fechou durante a leitura; fica a ultima leitura da sondagem
    }
  } else if ((medindo || !final) && !win.isDestroyed()) {
    const leitura = await lerFrames(win);
    const m = melhorVideo(leitura.videos);
    if (m) {
      final = m;
      if (m.src && !srcVideo) srcVideo = String(m.src);
      prontoMax = Math.max(prontoMax, Number(m.pronto) || 0);
      if (Number.isFinite(m.dur) && m.dur > durMax) durMax = m.dur;
      if (m.erro) erroVideo = m.erro;
    }
  }

  let erro = null;
  let avancouS = 0;
  let pausado = true;
  let desafioAntiBot = false;
  if (erroVideo) {
    erro = `erro no video: ${erroVideo}`;
  } else if (!candidato) {
    if (desafio) {
      erro = desafio;
      desafioAntiBot = true;
    } else if (!primeiroComVideo) {
      const titulo = tituloPagina ? ` (${tituloPagina})` : "";
      erro = `sem <video> em ${Math.round(ESPERA_MS / 100) / 10}s${titulo}`;
    } else if (!(durMax > 0)) {
      erro = "video sem duracao";
    }
  } else {
    const tFinal = final && Number.isFinite(Number(final.t)) ? Number(final.t) : t0;
    avancouS = Number((tFinal - t0).toFixed(1));
    pausado = final ? Boolean(final.pausa) : true;
  }

  const nat = alvo.modo === "nativo" ? estado.nativo || null : null;
  let videoUrl;
  let videoHost;
  let videoHttpStatus;
  let videoHttpContentType;
  let videoErroRede;
  if (nat) {
    videoUrl = nat.url || urlCurta(alvo.nativo?.url) || "";
    videoHost = nat.host || hostDe(alvo.nativo?.url) || "";
    videoHttpStatus =
      Number.isFinite(Number(nat.status)) && Number(nat.status) > 0 ? Number(nat.status) : null;
    videoHttpContentType = nat.contentType ? String(nat.contentType) : "";
    videoErroRede = nat.erro ? String(nat.erro) : "";
  } else {
    videoUrl = urlCurta(srcVideo);
    videoHost = hostDe(srcVideo);
    const eventosMidia = Array.isArray(estado.midia) ? estado.midia : [];
    let eventoMidia = null;
    if (videoUrl) eventoMidia = eventosMidia.find((e) => e.url === videoUrl) || null;
    if (!eventoMidia && videoHost) {
      const doHost = eventosMidia.filter((e) => e.host === videoHost);
      eventoMidia = doHost.find((e) => e.erro || Number(e.status) >= 400) || doHost[doHost.length - 1] || null;
    }
    videoHttpStatus =
      eventoMidia && Number.isFinite(Number(eventoMidia.status)) && Number(eventoMidia.status) > 0
        ? Number(eventoMidia.status)
        : null;
    videoHttpContentType = eventoMidia && eventoMidia.contentType ? String(eventoMidia.contentType) : "";
    videoErroRede = eventoMidia && eventoMidia.erro ? String(eventoMidia.erro) : "";
  }
  const videoErroMidia = erroVideo ? String(erroVideo) : "";

  return {
    ordem,
    id: alvo.id,
    nome: alvo.nome || alvo.id,
    tipo: alvo.tipo || "filme",
    url: alvo.url,
    urlFinal,
    titulo: tituloPagina || (final && final.titulo) || "",
    duracaoS: Number.isFinite(durMax) ? Number(durMax.toFixed(1)) : 0,
    prontoMax,
    avancouS,
    pausado,
    erro,
    desafioAntiBot,
    videoUrl,
    videoHost,
    videoHttpStatus,
    videoHttpContentType,
    videoErroRede,
    videoErroMidia,
    bloqueados: estado.bloqueados - bloqueiosAntes,
    ms,
  };
}

app
  .whenReady()
  .then(async () => {
    let codigoSaida = 0;
    try {
      if (!TRABALHO || !SAIDA) throw new Error("faltam --trabalho= e --saida=");
      const trabalho = JSON.parse(fs.readFileSync(TRABALHO, "utf8"));
      const alvos = Array.isArray(trabalho) ? trabalho : trabalho.alvos || [];
      if (!alvos.length) throw new Error("trabalho sem alvos");
      const minimo = Number(trabalho?.duracaoMinimaS);
      duracaoMinimaS = Number.isFinite(minimo) && minimo > 0 ? minimo : 60;

      const ses = session.defaultSession;
      await ses.clearStorageData();
      await ses.clearCache();
      ses.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
      const estado = { bloqueados: 0, midia: [] };
      installAdBlock(ses, () => {
        estado.bloqueados++;
      });
      // Guarda o que se passou com os pedidos de midia (o <video>): estado HTTP,
      // content-type e erro de rede (ex.: net::ERR_BLOCKED_BY_ORB ou HTTP 428).
      const relevanteMidia = (d) => {
        if (!d || !d.url) return false;
        if (d.resourceType === "media") return true;
        return /\.(mp4|webm|m3u8)(\?|$)/i.test(String(d.url));
      };
      const anotarMidia = (url, dados) => {
        const limpa = urlCurta(url);
        const host = hostDe(url);
        if (!limpa && !host) return;
        const chave = limpa || host;
        let item = estado.midia.find((e) => e.chave === chave);
        if (!item) {
          item = { chave, url: limpa, host };
          estado.midia.push(item);
          if (estado.midia.length > 30) estado.midia.shift();
        }
        Object.assign(item, dados);
      };
      ses.webRequest.onHeadersReceived((d, cb) => {
        if (relevanteMidia(d)) {
          anotarMidia(d.url, {
            status: Number(d.statusCode) || null,
            contentType: tipoConteudo(d.responseHeaders),
          });
        }
        cb({});
      });
      ses.webRequest.onCompleted((d) => {
        if (relevanteMidia(d)) anotarMidia(d.url, { status: Number(d.statusCode) || null });
      });
      ses.webRequest.onErrorOccurred((d) => {
        if (relevanteMidia(d)) anotarMidia(d.url, { erro: String(d.error || "erro de rede") });
      });

      const hlsJs = lerHlsJs();
      const servidor = http.createServer((req, res) => {
        void (async () => {
          try {
            const u = new URL(req.url || "/", "http://127.0.0.1");
            if (u.pathname === "/hls.min.js") {
              if (!hlsJs) {
                res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
                res.end("hls.js em falta");
                return;
              }
              res.writeHead(200, {
                "content-type": "application/javascript; charset=utf-8",
                "cache-control": "no-store",
              });
              res.end(hlsJs);
              return;
            }
            if (u.pathname === "/nat/proxy") {
              await proxyNativo(req, res, u, estado);
              return;
            }
            if (u.pathname === "/nativo") {
              const fonte = {
                url: u.searchParams.get("u") || "",
                isM3U8: u.searchParams.get("hls") === "1",
                referer: u.searchParams.get("ref") || "",
              };
              if (!/^https?:\/\//i.test(fonte.url)) {
                res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
                res.end("URL invalido");
                return;
              }
              res.writeHead(200, {
                "content-type": "text/html; charset=utf-8",
                "cache-control": "no-store",
              });
              res.end(htmlNativo(fonte));
              return;
            }
            const destino = u.searchParams.get("url") || "";
            res.writeHead(200, {
              "content-type": "text/html; charset=utf-8",
              "cache-control": "no-store",
            });
            res.end(htmlPlayer(destino));
          } catch {
            try {
              if (!res.headersSent) {
                res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
              }
              res.end("pedido invalido");
            } catch {
              // resposta ja' fechada
            }
          }
        })();
      });
      await new Promise((res, rej) => {
        servidor.once("error", rej);
        servidor.listen(0, "127.0.0.1", res);
      });
      const base = `http://127.0.0.1:${servidor.address().port}`;

      const resultados = [];
      for (let i = 0; i < alvos.length; i++) {
        const alvo = alvos[i] || {};
        const ordem = Number.isInteger(alvo.ordem) ? alvo.ordem : i;
        const nativoOk =
          alvo.modo !== "nativo" ||
          Boolean(alvo.nativo && /^https?:\/\//i.test(String(alvo.nativo.url || "")));
        const erroUrl =
          !alvo.url || !/^https?:\/\//i.test(String(alvo.url))
            ? "URL invalido (so' http/https)"
            : !nativoOk
              ? "URL de video nativo invalido"
              : "";
        if (erroUrl) {
          resultados.push({
            ordem,
            id: alvo.id || "?",
            nome: alvo.nome || alvo.id || "?",
            tipo: alvo.tipo || "filme",
            url: String(alvo.url || ""),
            urlFinal: "",
            titulo: "",
            duracaoS: 0,
            prontoMax: 0,
            avancouS: 0,
            pausado: true,
            erro: erroUrl,
            desafioAntiBot: false,
            videoUrl: "",
            videoHost: "",
            videoHttpStatus: null,
            videoHttpContentType: "",
            videoErroRede: "",
            videoErroMidia: "",
            bloqueados: 0,
            ms: 0,
          });
          continue;
        }
        let win = null;
        try {
          win = new BrowserWindow({
            show: false,
            width: 1280,
            height: 760,
            useContentSize: true,
            backgroundColor: "#000000",
            webPreferences: {
              sandbox: true,
              nodeIntegration: false,
              contextIsolation: true,
              webSecurity: true,
              backgroundThrottling: false,
            },
          });
          win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
          win.webContents.on("will-navigate", (ev, url) => {
            if (!String(url).startsWith(base)) ev.preventDefault();
          });
          const r = await medirAlvo(win, alvo, base, ordem, estado, duracaoMinimaS);
          resultados.push(r);
          console.log(
            `[reproducao] ${r.id} (${r.tipo}): ${
              r.erro || `${Math.round(r.duracaoS)}s, +${r.avancouS}s`
            }`
          );
        } catch (e) {
          resultados.push({
            ordem,
            id: alvo.id || "?",
            nome: alvo.nome || alvo.id || "?",
            tipo: alvo.tipo || "filme",
            url: alvo.url || "",
            urlFinal: alvo.url || "",
            titulo: "",
            duracaoS: 0,
            prontoMax: 0,
            avancouS: 0,
            pausado: true,
            erro: `falha a medir: ${e.message || e}`,
            desafioAntiBot: false,
            videoUrl: "",
            videoHost: "",
            videoHttpStatus: null,
            videoHttpContentType: "",
            videoErroRede: "",
            videoErroMidia: "",
            bloqueados: 0,
            ms: 0,
          });
        } finally {
          try {
            if (win && !win.isDestroyed()) win.destroy();
          } catch {
            // ja' fechada
          }
        }
      }
      fs.writeFileSync(SAIDA, JSON.stringify({ ok: true, resultados }, null, 2) + "\n", "utf8");
      try {
        servidor.close();
      } catch {
        // ja' fechado
      }
    } catch (e) {
      console.error("[reproducao] erro:", e && e.message ? e.message : e);
      codigoSaida = 1;
    }
    app.exit(codigoSaida);
  })
  .catch((e) => {
    console.error("[reproducao] erro:", e);
    app.exit(1);
  });
