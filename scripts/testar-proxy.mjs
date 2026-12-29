// Teste do `/api/proxy`: o que o proxy RESPONDE tem de bater certo com o que
// o site de cima respondeu.
//
// O bug que apanha: o ramo das playlists reescrevia o texto mas nao copiava o
// `status`. Um 404 do fornecedor voltava como 200, com a pagina de erro do site
// aos bocados "como playlist" — e o `hls.js` aceitava aquilo em silencio em vez
// de dizer que o episodio nao existe.
//
// O teste chama o `handleProxy` com `req`/`res` falsos (nao ha' porque levantar
// o Express), mas o site de cima e' um servidor HTTP a serio: e' o status real
// que interessa.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MOD = path.join(RAIZ, "server", "src", "services", "proxy.js");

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

// Os ganchos de teste do `proxy.js` so' funcionam com `NODE_ENV=test` (2026-10-19):
// atiram em vez de desligar a seguranca em silencio.
process.env.NODE_ENV = "test";
const { handleProxy, __ativarModoTeste } = await import(
  "file:///" + MOD.replace(/\\/g, "/") + "?v=" + Date.now()
);
// O teste chama o `handleProxy` directamente contra um servidor local
// (127.0.0.1) e sem assinatura: desliga o portao de seguranca so aqui dentro.
__ativarModoTeste();

// ---- o site de cima --------------------------------------------------------
// `/bom.m3u8` responde 200 com uma playlist de verdade; `/falso.m3u8` responde
// 404 com a pagina de erro do site (HTML, como os sites de video devolvem).
const CIMA = http.createServer((req, res) => {
  if (req.url === "/bom.m3u8") {
    res.writeHead(200, { "content-type": "application/vnd.apple.mpegurl" });
    res.end("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=800000\nbaixo.m3u8\n");
  } else if (req.url === "/falso.m3u8") {
    res.writeHead(404, { "content-type": "text/html" });
    res.end("<html><body>Error - MegaPlay</body></html>");
  } else if (req.url === "/proibido.m3u8") {
    res.writeHead(403, { "content-type": "application/vnd.apple.mpegurl" });
    res.end("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=800000\nproibido720.m3u8\n");
  } else if (req.url === "/legendas.vtt") {
    res.writeHead(200, { "content-type": "text/vtt" });
    res.end("WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nOla\n");
  } else if (req.url === "/1080p/playlist.jpg") {
    // A Cinejoy serve a variante como imagem, mas o corpo e' uma playlist.
    res.writeHead(200, { "content-type": "image/jpeg" });
    res.end("#EXTM3U\n#EXT-X-MAP:URI=\"init.mp4\"\n#EXTINF:4.0,\nseg_000.jpg\n");
  } else if (req.url === "/seg_000.jpg") {
    res.writeHead(200, { "content-type": "image/jpeg" });
    res.end(Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]));
  } else {
    res.writeHead(500);
    res.end("erro interno");
  }
});
await new Promise((r) => CIMA.listen(0, "127.0.0.1", r));
const porta = CIMA.address().port;
// O `unref` e' para o servidor de teste NAO segurar o event loop: os
// sub-testes de mutacao saem com `process.exitCode` sem esperar pelo fecho do
// socket (o `process.exit()` antigo abortava o Windows com
// "Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)").
CIMA.unref();

// ---- chamar o handler com req/res falsos -----------------------------------
async function perguntar(caminho, extra = {}) {
  const alvo = `http://127.0.0.1:${porta}${caminho}`;
  const req = { query: { url: alvo, ref: "https://megaplay.buzz/", ...extra }, headers: {} };
  // O que o Express faria por omissao: 200. E' exactamente o que o bug
  // devolvia num 404 — por isso o teste pega nele.
  const r = { estado: 200, corpo: undefined, cabecalhos: {}, pedacos: [] };
  const cab = r.cabecalhos;
  await handleProxy(req, {
    status: (n) => { r.estado = n; return this; },
    setHeader: (k, v) => { cab[k.toLowerCase()] = v; return this; },
    json: (c) => { r.corpo = c; return this; },
    send: (c) => { r.corpo = c; return this; },
    write: (c) => { r.pedacos.push(Buffer.from(c)); return r; },
    pipe: () => r,
    set: () => r,
    end: () => { if (r.corpo === undefined && r.pedacos.length) r.corpo = Buffer.concat(r.pedacos); return r; },
  });
  return {
    estado: r.estado,
    corpo: r.corpo === undefined ? null : Buffer.isBuffer(r.corpo) ? r.corpo.toString("latin1") : String(r.corpo),
    corpoBuf: Buffer.isBuffer(r.corpo) ? r.corpo : null,
    cabecalhos: cab,
  };
}

console.log("");
console.log("  1) O status do site de cima vem connosco");
{
  const bom = await perguntar("/bom.m3u8");
  ok_("uma playlist que existe responde 200", bom.estado === 200, "veio " + bom.estado);

  const falso = await perguntar("/falso.m3u8");
  // ESTE e' o bug. Antes devolvia 200.
  ok_("uma playlist que NAO existe responde 404 (nao 200)", falso.estado === 404, "veio " + falso.estado);

  const proibido = await perguntar("/proibido.m3u8");
  ok_("uma playlist proibida responde 403 (nao 200)", proibido.estado === 403, "veio " + proibido.estado);
}

console.log("");
console.log("  2) O 404 nao e' servido como se fosse uma playlist");
{
  const falso = await perguntar("/falso.m3u8");
  ok_("o corpo do erro nao virou uma playlist", !/EXT-X-STREAM-INF/.test(falso.corpo), falso.corpo.slice(0, 90));
  ok_("o corpo do erro nao foi todo reescrito para /api/proxy", !/api\/proxy\?url=http/.test(falso.corpo), falso.corpo.slice(0, 90));
}

console.log("");
console.log("  3) A playlist a serio continua a ser reescrita");
{
  const bom = await perguntar("/bom.m3u8");
  ok_("o content-type e' o de playlist", /mpegurl/.test(bom.cabecalhos["content-type"] || ""), bom.cabecalhos["content-type"]);
  ok_("as linhas # continuam intactas", bom.corpo.startsWith("#EXTM3U"));
  ok_("a variante passa a apontar para o /api/proxy", bom.corpo.includes("/api/proxy?url="));
  ok_("o referer e' preservado no proxy", bom.corpo.includes("ref="));
  ok_("o CORS e' liberado", (bom.cabecalhos["access-control-allow-origin"] || "") === "*");
}

console.log("");
console.log("  4) Um 404 tem de ser dito logo, nao mais tarde");
{
  // Um 200 com texto de erro faria o `hls.js` aceitar a "playlist" e falhar
  // muito mais tarde, sem dizer nada. Um 404 e' dito logo — e' a razao do bug.
  const falso = await perguntar("/falso.m3u8");
  ok_("nao ha' nenhum caminho que transforme um 404 em 200", falso.estado === 404, "veio " + falso.estado);
}

console.log("");
console.log("  5) O atraso das legendas e' aplicado no handler (+ atraso=0 intacto)");
{
  const limpa = await perguntar("/legendas.vtt");
  ok_("sem atraso: 200 e text/vtt", limpa.estado === 200 && /text\/vtt/.test(limpa.cabecalhos["content-type"] || ""), "estado " + limpa.estado);
  ok_("sem atraso: tempos intactos", limpa.corpo.includes("00:00:01.000 --> 00:00:03.000"), JSON.stringify(limpa.corpo));

  const zero = await perguntar("/legendas.vtt", { atraso: "0" });
  ok_("atraso=0: tempos intactos", zero.corpo.includes("00:00:01.000 --> 00:00:03.000"), JSON.stringify(zero.corpo));

  // A mutacao real e' `atraso !== 0` -> `atraso !== 1`: com atraso=1 o handler
  // tem de deslocar a legenda, senao a mutacao passa despercebida. (Com
  // atraso=0 `deslocarVtt(texto, 0)` devolve o texto na mesma, por isso o caso
  // que mata a mutacao e' o atraso=1.)
  const um = await perguntar("/legendas.vtt", { atraso: "1" });
  ok_("atraso=1: 200", um.estado === 200, "estado " + um.estado);
  ok_("atraso=1: desloca +1s", um.corpo.includes("00:00:02.000 --> 00:00:04.000"), JSON.stringify(um.corpo));
  ok_("atraso=1: nao devolve os tempos originais", !um.corpo.includes("00:00:01.000 --> 00:00:03.000"), JSON.stringify(um.corpo));

  const meio = await perguntar("/legendas.vtt", { atraso: "1.5" });
  ok_("atraso=1.5: desloca +1,5s", meio.corpo.includes("00:00:02.500 --> 00:00:04.500"), JSON.stringify(meio.corpo));

  const invalido = await perguntar("/legendas.vtt", { atraso: "abc" });
  ok_("atraso invalido conta como 0 (tempos intactos)", invalido.estado === 200 && invalido.corpo.includes("00:00:01.000 --> 00:00:03.000"), JSON.stringify(invalido.corpo));
}

console.log("");
console.log("  6) Playlist servida como imagem e' reescrita; segmento binario passa tal e qual");
{
  const variante = await perguntar("/1080p/playlist.jpg");
  ok_("a variante com content-type de imagem e' reconhecida como playlist", /mpegurl/.test(variante.cabecalhos["content-type"] || ""), variante.cabecalhos["content-type"]);
  ok_("os segmentos relativos apontam para o /api/proxy", (variante.corpo.match(/\/api\/proxy\?url=/g) || []).length >= 2, (variante.corpo || "").slice(0, 160));
  ok_("o EXT-X-MAP tambem e' reescrito", /URI="\/api\/proxy\?url=/.test(variante.corpo || ""), variante.corpo || "");
  ok_("o segmento passa pelo proxy com o url certo", (variante.corpo || "").includes("seg_000.jpg"));

  const seg = await perguntar("/seg_000.jpg");
  ok_("o segmento binario mantem o content-type", seg.estado === 200 && seg.cabecalhos["content-type"] === "image/jpeg", seg.cabecalhos["content-type"]);
  ok_("o segmento binario nao e' reescrito", Boolean(seg.corpoBuf) && seg.corpoBuf.length === 12 && seg.corpoBuf.subarray(4, 8).toString("latin1") === "ftyp", seg.corpo);
}

/* ---------- MUTACOES ---------- */

console.log("");
console.log("  MUTACOES (partir o codigo de proposito)");

// O texto a procurar tem de ser EXATAMENTE como esta no ficheiro, com a mesma
// indentacao — por isso esta string e' o que torna a mutacao aplicavel (ou nao)
// e o harness avisa quando nao aplica.
//
// `ficheiro` e' o caminho **dentro de `services/`**: o proxy foi dividido em
// `proxy/` e cada mutacao vive no modulo que tem o codigo, nao na fachada.
const MUTACOES = [
  {
    nome: "o status do site de cima e' ignorado nas playlists (o bug)",
    ficheiro: "proxy/handler.js",
    de: "    res.status(upstream.status);\n\n    // E um erro NAO se reescreve",
    para: "    // E um erro NAO se reescreve",
  },
  {
    nome: "o status e' forcado a 200",
    ficheiro: "proxy/handler.js",
    de: "    res.status(upstream.status);\n\n    // E um erro NAO se reescreve",
    para: "    res.status(200);\n\n    // E um erro NAO se reescreve",
  },
  {
    nome: "a pagina de erro volta a ser reescrita 'como playlist'",
    ficheiro: "proxy/handler.js",
    de: "    if (!upstream.ok) {",
    para: "    if (false) {",
  },
];

// Le com LF, para as strings acima (escritas com `\n`) baterem certo.
const cacheFontes = new Map();
function fonteDo(ficheiro) {
  if (!cacheFontes.has(ficheiro)) {
    cacheFontes.set(
      ficheiro,
      fs.readFileSync(path.join(RAIZ, "server", "src", "services", ficheiro), "utf8").replace(/\r\n/g, "\n")
    );
  }
  return cacheFontes.get(ficheiro);
}

const CAUDA = `
CIMA.closeAllConnections?.();
CIMA.close();
console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
`;

// A copia tem de reproduzir a arvore a serio: o `proxy.js` e' a fachada e o
// codigo vive em `proxy/*.js`, que por sua vez importam `../legendas.js` e
// `../../config.js`. Copiar so a fachada faria o sub-teste carregar os ficheiros
// ORIGINAIS e a mutacao nunca chegava a correr — o harness dizia "apanhada" sem
// ter apanhado nada.
//
// A pasta e' `server/src/.mutproxy-*` (e nao `server/src/services/`) para o
// `../../config.js` de `proxy/assinatura.js` resolver para o `config.js` copiado
// ao lado, e para o `subtitle` de `legendas.js` continuar a vir de
// `server/node_modules`.
for (const mutacao of MUTACOES) {
  const { nome, de, para } = mutacao;
  const original = fonteDo(mutacao.ficheiro);
  if (!original.includes(de)) {
    ok_("MUTACAO " + nome + " (o codigo mudou, a mutacao nao aplica)", false);
    continue;
  }

  const dirMut = fs.mkdtempSync(path.join(RAIZ, "server", "src", ".mutproxy-"));
  const svcMut = path.join(dirMut, "services");
  const pkgMut = path.join(svcMut, "proxy");
  fs.mkdirSync(pkgMut, { recursive: true });
  fs.copyFileSync(path.join(RAIZ, "server", "src", "config.js"), path.join(dirMut, "config.js"));
  fs.copyFileSync(path.join(RAIZ, "server", "src", "services", "legendas.js"), path.join(svcMut, "legendas.js"));
  for (const f of fs.readdirSync(path.join(RAIZ, "server", "src", "services", "proxy"))) {
    if (f.endsWith(".js")) {
      fs.copyFileSync(
        path.join(RAIZ, "server", "src", "services", "proxy", f),
        path.join(pkgMut, f)
      );
    }
  }
  // A fachada fica igual; so o modulo da mutacao e' que sai alterado.
  fs.copyFileSync(MOD, path.join(svcMut, "proxy.js"));
  fs.writeFileSync(path.join(svcMut, mutacao.ficheiro), original.replace(de, para));
  const modMut = path.join(svcMut, "proxy.js");

  const testeMut = path.join(dirMut, "t.mjs");
  const corpo = fs
    .readFileSync(path.join(RAIZ, "scripts", "testar-proxy.mjs"), "utf8")
    .split("/* ---------- MUTACOES ---------- */")[0]
    .replace(/const RAIZ = [^\n]+;/, "const RAIZ = " + JSON.stringify(RAIZ) + ";")
    .replace(/const MOD = [^\n]+;/, "const MOD = " + JSON.stringify(modMut) + ";");
  fs.writeFileSync(testeMut, corpo + CAUDA);

  const r = spawnSync(process.execPath, [testeMut], { encoding: "utf8" });
  const saida = (r.stdout || "") + (r.stderr || "");
  const apanhou = r.status !== 0 && /FALHA/.test(saida);
  ok_("MUTACAO apanhada: " + nome, apanhou);
  if (!apanhou) {
    console.log(
      "        (status " + r.status + ") " +
        saida.split(/\r?\n/).filter((l) => l.includes("FALHA")).slice(0, 3).join(" | ").slice(0, 170)
    );
  }
  fs.rmSync(dirMut, { recursive: true, force: true });
}

CIMA.closeAllConnections?.();
CIMA.close();
console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;