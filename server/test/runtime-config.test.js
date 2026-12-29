// A rota /runtime-config.json decide ONDE estao os dados da conta: sem
// `VITE_REMOTE_DATA_BASE`, o frontend manda o login para o proprio servidor que
// o serve — que pode nao ter a base de dados. A conta fica entao "nao existe" e o
// login falha com "Utilizador ou password invalidos", sem nada no servidor que
// indique a causa.
//
// O `catch` da rota transformava QUALQUER erro de leitura num `{}` silencioso, e
// por isso um BOM passou despercebido: `JSON.parse` de um ficheiro com BOM rebenta,
// o catch devolve `{}`, e o website passa a falar com a base de dados errada.
//
// PORQUE O TESTE CHAMA A ROTA E NAO UM PARSE COPIADO: uma versao anterior
// replicava o parse dentro do teste e passava mesmo com a rota partida — provava
// que o BOM estraga o `JSON.parse`, nao que a rota o tratasse. Aqui monta-se a
// rota exportada num Express minimo e faz-se um pedido HTTP a serio, por isso
// mutar a rota faz este teste falhar (confirmado em 2026-10-10).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:http";
import express from "express";

const RAIZ = resolve(import.meta.dirname, "..", "..");
const BOM = Buffer.from([0xef, 0xbb, 0xbf]); // BOM UTF-8 = U+FEFF

const CONFIG = {
  VITE_API_BASE: "",
  VITE_REMOTE_DATA_BASE: "https://meida.fadehost.app",
};

// A rota vem do `index.js` de verdade. As duas variaveis tem de estar ANTES do
// import: `MEIDA_NO_LISTEN` impede que o ficheiro arranque um servidor (ver o
// guarda no fim do `index.js`) e a base de dados vai para um sitio temporario.
process.env.MEIDA_NO_LISTEN = "1";
process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-rc-db-"));
const TEMP_DIRS = [process.env.DB_DIR];

// Fechar o SQLite antes de apagar e remover todas as pastas `dist` criadas nos
// testes: no Windows um ficheiro aberto da' EPERM e as pastas ficavam em %TEMP%.
after(async () => {
  try {
    const { closeDb } = await import("../src/db/index.js");
    closeDb();
  } catch {
    /* sem base aberta */
  }
  for (const dir of TEMP_DIRS) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
    } catch {
      /* ja foi */
    }
  }
});

const { rotaRuntimeConfig } = await import("../src/index.js");

/**
 * Cria um `dist` de teste (com ou sem BOM), monta a rota num Express e faz um
 * pedido HTTP a serio. Devolve o JSON que a rota respondeu.
 */
async function pedirRuntimeConfig(comBom) {
  const dir = mkdtempSync(join(tmpdir(), "meida-rc-"));
  TEMP_DIRS.push(dir);
  const dist = join(dir, "dist");
  mkdirSync(dist, { recursive: true });
  const corpo = Buffer.from(JSON.stringify(CONFIG, null, 2), "utf8");
  writeFileSync(join(dist, "runtime-config.json"), comBom ? Buffer.concat([BOM, corpo]) : corpo);

  const app = express();
  app.get("/runtime-config.json", rotaRuntimeConfig(dist));

  const servidor = await new Promise((ok) => {
    const s = app.listen(0, "127.0.0.1", () => ok(s));
  });
  try {
    const { port } = servidor.address();
    const r = await fetch(`http://127.0.0.1:${port}/runtime-config.json`);
    return { status: r.status, corpo: await r.json() };
  } finally {
    await new Promise((ok) => servidor.close(ok));
  }
}

// O `paginaIndex` e' um middleware: no servidor real e' montado em `/` e
// `/index.html`. Aqui usa-se um `http.createServer` que faz o mesmo montagem,
// sem rota Express no teste.
function servidorIndex(handler) {
  return createServer((req, res) => {
    const rota = String(req.url || "").split("?")[0];
    if (rota !== "/" && rota !== "/index.html") {
      res.statusCode = 404;
      res.end("nao encontrado");
      return;
    }
    handler(req, res, () => {
      res.statusCode = 404;
      res.end("nao encontrado");
    });
  });
}

test("a rota devolve a base de dados remota quando o ficheiro NAO tem BOM", async () => {
  const r = await pedirRuntimeConfig(false);
  assert.equal(r.status, 200);
  assert.equal(
    r.corpo.VITE_REMOTE_DATA_BASE,
    "https://meida.fadehost.app",
    "sem isto o frontend vai ao servidor que serve o site, que nao tem os dados"
  );
});

test("a rota devolve a base de dados remota QUANDO O FICHEIRO TEM BOM (o bug real)", async () => {
  // O teste que vale. Com a correccao removida da rota, `base` fica `{}` e isto
  // falha — e o website passa a mandar o login para o servidor errado sem dizer
  // nada (foi o que aconteceu na 1.3.9).
  const r = await pedirRuntimeConfig(true);
  assert.equal(r.status, 200);
  assert.equal(
    r.corpo.VITE_REMOTE_DATA_BASE,
    "https://meida.fadehost.app",
    "o BOM fez a rota devolver um config vazio — o login foi para o servidor errado"
  );
});

test("o index.html servido leva o runtime-config inline (poupa um RTT no arranque)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "meida-idx-"));
  TEMP_DIRS.push(dir);
  const dist = join(dir, "dist");
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, "runtime-config.json"), Buffer.from(JSON.stringify(CONFIG, null, 2), "utf8"));
  writeFileSync(
    join(dist, "index.html"),
    "<!doctype html><html><head><!--MEIDA_RUNTIME_CONFIG--></head><body>ok</body></html>"
  );
  const { paginaIndex } = await import("../src/services/htmlIndex.js");
  // Servidor HTTP simples: o handler e' o mesmo que o Express usa, montado so'
  // em `/` e `/index.html` como no servidor real.
  const servidor = await new Promise((ok) => {
    const s = servidorIndex(paginaIndex(dist)).listen(0, "127.0.0.1", () => ok(s));
  });
  try {
    const { port } = servidor.address();
    const r = await fetch(`http://127.0.0.1:${port}/`, {
      headers: { "accept-encoding": "gzip" },
      signal: AbortSignal.timeout(5000),
    });
    const html = await r.text();
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type") || "", /text\/html/);
    assert.match(r.headers.get("cache-control") || "", /no-store/);
    assert.ok(
      html.includes("window.MEIDA_RUNTIME_CONFIG = "),
      "sem o script inline o main.jsx volta a esperar pelo fetch antes de montar"
    );
    const bloco = html.match(/window\.MEIDA_RUNTIME_CONFIG = ([\s\S]*?);<\/script>/);
    assert.ok(bloco, "o config inline tem de trazer o objeto de configuracao");
    assert.deepEqual(
      JSON.parse(bloco[1]),
      CONFIG,
      "o config inline tem de trazer a base de dados remota"
    );
    assert.ok(!html.includes("<!--MEIDA_RUNTIME_CONFIG-->"), "o marcador tem de ser substituido");
    const outro = await fetch(`http://127.0.0.1:${port}/qualquer/rota`, {
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(outro.status, 404, "paginaIndex so' responde nas rotas onde for montado");
  } finally {
    await new Promise((ok) => servidor.close(ok));
  }
});

test("pedirIngles escolhe o idioma com maior peso q (nao o primeiro)", async () => {
  const { pedirIngles } = await import("../src/services/htmlIndex.js");
  const com = (valor) => ({ headers: { "accept-language": valor } });
  assert.equal(pedirIngles(com("en;q=0.9, pt;q=1.0")), false, "pt tem peso maior");
  assert.equal(pedirIngles(com("pt;q=0.5, en;q=0.9")), true, "en tem peso maior");
  assert.equal(pedirIngles(com("pt-BR,pt;q=0.9,en;q=0.8")), false, "pt vem primeiro e tem o maior peso");
  assert.equal(pedirIngles(com("en;q=0, pt;q=0.5")), false, "q=0 nao conta");
  assert.equal(pedirIngles(com("pt;q=0.5, en;q=0.5")), false, "empate fica com o primeiro (pt)");
  assert.equal(pedirIngles(com("en;q=0.5, pt;q=0.5")), true, "empate fica com o primeiro (en)");
  assert.equal(pedirIngles(com("")), false, "sem cabecalho fica PT");
});

test("o HTML leva o dicionario EN inline so' quando o browser pede ingles", async () => {
  const dir = mkdtempSync(join(tmpdir(), "meida-idx-en-"));
  TEMP_DIRS.push(dir);
  const dist = join(dir, "dist");
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, "runtime-config.json"), Buffer.from(JSON.stringify(CONFIG), "utf8"));
  writeFileSync(
    join(dist, "dicionario-en.json"),
    JSON.stringify({ "Ola": "Hello", "Perigo": "</script><script>alert(1)</script>" }),
    "utf8"
  );
  writeFileSync(
    join(dist, "index.html"),
    "<!doctype html><html><head><!--MEIDA_RUNTIME_CONFIG--><script data-meida-preload-ingles>preload</script></head><body>ok</body></html>"
  );
  const { paginaIndex } = await import("../src/services/htmlIndex.js");
  // Servidor HTTP simples: o handler e' o mesmo que o Express usa, montado so'
  // em `/` e `/index.html` como no servidor real.
  const servidor = await new Promise((ok) => {
    const s = servidorIndex(paginaIndex(dist)).listen(0, "127.0.0.1", () => ok(s));
  });
  try {
    const { port } = servidor.address();
    const pedir = (acceptLanguage) =>
      fetch(`http://127.0.0.1:${port}/`, {
        headers: { "accept-language": acceptLanguage, "accept-encoding": "gzip" },
        signal: AbortSignal.timeout(5000),
      });
    const rEn = await pedir("en-US,en;q=0.9,pt;q=0.5");
    const htmlEn = await rEn.text();
    assert.equal(rEn.status, 200);
    assert.match(rEn.headers.get("vary") || "", /Accept-Language/);
    const iDict = htmlEn.indexOf("window.__MEIDA_DICIONARIO_EN__ = ");
    const iMarca = htmlEn.indexOf("window.__MEIDA_DICIONARIO_EN_EMBUTIDO__=1;");
    const iPreload = htmlEn.indexOf("<script data-meida-preload-ingles>");
    const iBodyFim = htmlEn.indexOf("</body>");
    assert.ok(iDict >= 0, "pedido EN tem de levar o dicionario inline (evita o pedido extra)");
    assert.ok(
      iMarca >= 0 && iMarca < iPreload,
      "o marcador tem de vir antes do preload (senao o preload pede o chunk na mesma)"
    );
    assert.ok(
      iDict > iPreload && iDict < iBodyFim,
      "o dicionario vai no fim do body para nao bloquear o ecra de arranque (FCP)"
    );
    assert.ok(htmlEn.includes("Hello"), "o dicionario inline tem de trazer as traducoes");
    assert.ok(
      !htmlEn.includes("</script><script>alert(1)</script>"),
      "o JSON inline tem de escapar '<' para nao fechar o <script>"
    );
    const rPt = await pedir("pt-PT,pt;q=0.9,en;q=0.8");
    const htmlPt = await rPt.text();
    assert.equal(rPt.status, 200);
    assert.ok(
      !htmlPt.includes("window.__MEIDA_DICIONARIO_EN__"),
      "pedido PT nao pode levar o dicionario EN inline"
    );
    assert.ok(htmlPt.includes("window.MEIDA_RUNTIME_CONFIG = "), "o config runtime continua inline");
    const rEn2 = await pedir("en");
    assert.ok((await rEn2.text()).includes("window.__MEIDA_DICIONARIO_EN__ = "), "cache por variante");
  } finally {
    await new Promise((ok) => servidor.close(ok));
  }
});

test("o ficheiro do repositorio nao tem BOM", () => {
  // A correccao da rota e' a rede de seguranca, mas o ficheiro nao deve ter BOM
  // na mesma: com BOM, o que responde e' a rota (que limpa), mas o Vite e
  // qualquer editor continuam a ver o BOM. Foi assim que o bug entrou.
  const buf = readFileSync(join(RAIZ, "web", "public", "runtime-config.json"));
  assert.notEqual(
    buf[0],
    0xef,
    "web/public/runtime-config.json tem BOM — reescrever SEM BOM " +
      "(nao usar Set-Content -Encoding UTF8 no PowerShell, que o acrescenta)"
  );
  assert.equal(JSON.parse(buf.toString("utf8")).VITE_REMOTE_DATA_BASE, "https://meida.fadehost.app");
});