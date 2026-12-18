// Limite de pedidos no login e no registo.
// Testa as funcoes de rate limit diretamente (sem servidor HTTP), porque
// nao da para esperar 15 min nem 1 hora num teste de unidade.
import path from "node:path";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// O router de admin puxa o store (SQLite): base temporaria para nao tocar nos
// dados da app.
process.env.DB_DIR = mkdtempSync(path.join(tmpdir(), "meida-ratelimit-"));

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) { ok++; console.log("  OK    " + nome); }
  else { falhou++; console.log("  FALHA " + nome + (extra ? "  ->  " + extra : "")); }
}

// ---------- 1) estaBloqueadoLogin / registarFalhaLogin ----------
console.log("");
console.log("  1) bloqueio por falhas de login (10 por 15 min)");
const rateLimit = await import(
  "file:///" + path.join(RAIZ, "server", "src", "services", "rateLimit.js").replace(/\\/g, "/")
);
const { estaBloqueadoLogin, registarFalhaLogin } = rateLimit;

const ip = "127.0.0.1";
const username = "testuser";

// Dez falhas seguidas para a mesma (ip, username) bloqueiam a partir da 10a.
for (let n = 0; n < 9; n++) {
  const conta = registarFalhaLogin(ip, username);
  ok_(`falha ${n + 1} nao bloqueia (conta=${conta})`, !estaBloqueadoLogin(ip, username), `conta=${conta}`);
}

// A 10a falha ja bloqueia (conta >= FALHAS_MAX = 10).
const conta10 = registarFalhaLogin(ip, username);
ok_("a 10a falha ja bloqueia (conta=10)", estaBloqueadoLogin(ip, username), `conta=${conta10}`);

// A 11a tambem bloqueia.
const conta11 = registarFalhaLogin(ip, username);
ok_("a 11a falha tambem bloqueia (conta=11)", estaBloqueadoLogin(ip, username), `conta=${conta11}`);

// Outra username nao fica bloqueada pelas falhas da primeira.
ok_("outra username nao bloqueada", !estaBloqueadoLogin(ip, "outrouser"));

// O IP so conta para a (ip, username) especifica.
// Um IP diferente com a mesma username nao fica bloqueado.
ok_("IP diferente com mesma username nao bloqueado", !estaBloqueadoLogin("10.0.0.1", username));

// ---------- 2) rateLimiter geral ----------
console.log("");
console.log("  2) rateLimiter geral (login: 10 por 15 min, register: 10 por hora)");
const { rateLimiter } = rateLimit;

// Simula pedidos de login: 10 por 15 min por IP.
const loginLimiter = rateLimiter(10, 15 * 60 * 1000);
for (let n = 0; n < 11; n++) {
  // Criar objetos novos a cada iteracao (o rateLimiter usa referencias).
  const req = { ip: "1.2.3.4", socket: { remoteAddress: "1.2.3.4" }, path: "/api/auth/login" };
  const res = { set: () => res, status: () => res, json: () => res };
  let nextCalled = false;
  loginLimiter(req, res, () => { nextCalled = true; });
  if (n < 10) {
    ok_(`login pedido ${n + 1} passa (next chamado)`, nextCalled, `pedido ${n + 1}`);
  } else {
    ok_("login pedido 11 e' bloqueado (next nao chamado)", !nextCalled, `pedido 11`);
  }
}

// Simula pedidos de registo: 10 por hora por IP.
const registerLimiter = rateLimiter(10, 60 * 60 * 1000);
for (let n = 0; n < 11; n++) {
  const req = { ip: "1.2.3.4", socket: { remoteAddress: "1.2.3.4" }, path: "/api/auth/register" };
  const res = { set: () => res, status: () => res, json: () => res };
  let nextCalled = false;
  registerLimiter(req, res, () => { nextCalled = true; });
  if (n < 10) {
    ok_(`registro pedido ${n + 1} passa (next chamado)`, nextCalled, `pedido ${n + 1}`);
  } else {
    ok_("registro pedido 11 e' bloqueado (next nao chamado)", !nextCalled, `pedido 11`);
  }
}

// Diferente IP nao compartilha o limite.
const reqDiferente = { ip: "5.6.7.8", socket: { remoteAddress: "5.6.7.8" }, path: "/api/auth/login" };
const resDiferente = { set: () => resDiferente, status: () => resDiferente, json: () => resDiferente };
let nextDiferente = false;
loginLimiter(reqDiferente, resDiferente, () => { nextDiferente = true; });
ok_("IP diferente nao e' bloqueado pelo limite do primeiro IP", nextDiferente);

// ---------- 3) o limite de admin so' apanha /admin/* ----------
console.log("");
console.log("  3) o rate limit do adminRouter nao limita as outras rotas /api");
const { adminRouter } = await import(
  "file:///" + path.join(RAIZ, "server", "src", "routes", "admin.js").replace(/\\/g, "/")
);

// O adminRouter vive montado em `/api` (ver `server/src/index.js`): o
// `adminRouter.handle` recebe o caminho ja' sem o `/api`, tal como em producao.
function pedirAoAdmin(url, method = "GET", ip = "9.9.9.9") {
  return new Promise((resolve) => {
    const req = {
      url,
      originalUrl: "/api" + url,
      baseUrl: "",
      method,
      headers: {},
      query: {},
      ip,
      socket: { remoteAddress: ip },
      get: () => undefined,
      header: () => undefined,
    };
    let terminado = false;
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
        return this;
      },
      getHeader(k) {
        return this.headers[k];
      },
      set(k, v) {
        if (typeof k === "object") Object.assign(this.headers, k);
        else this.headers[k] = v;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        terminar();
        return this;
      },
      send(body) {
        this.body = body;
        terminar();
        return this;
      },
      end() {
        terminar();
        return this;
      },
      type() {
        return this;
      },
    };
    function terminar() {
      if (terminado) return;
      terminado = true;
      resolve({ status: res.statusCode, body: res.body, headers: res.headers });
    }
    adminRouter.handle(req, res, (err) => {
      if (err) return resolve({ status: 500, erro: err });
      terminar();
    });
  });
}

// 40 pedidos seguidos ao /proxy (o endpoint do video) nao podem dar 429: quem
// limita o proxy e' o `rateLimiter(300, 10s)` da rota, nao o admin.
let bloqueadosProxy = 0;
for (let n = 0; n < 40; n++) {
  const r = await pedirAoAdmin("/proxy?url=x", "GET", "9.9.9.9");
  if (r.status === 429) bloqueadosProxy++;
}
ok_("40 pedidos a /proxy nao sao bloqueados pelo admin", bloqueadosProxy === 0, `${bloqueadosProxy} 429`);

// Controlo positivo: /admin/seed continua a ser limitado (30 por 15 min).
const primeiroAdmin = await pedirAoAdmin("/admin/seed", "POST", "9.9.9.9");
ok_(
  "o 1.o pedido a /admin/seed chega ao handler (404 sem token, nao 429)",
  primeiroAdmin.status === 404,
  `status ${primeiroAdmin.status}`
);
// O 1.o pedido ja' contou; mais 35 = 36 no total. Os 30 primeiros passam e os
// 6 seguintes (do 31.o ao 36.o) sao bloqueados.
let bloqueadosAdmin = 0;
for (let n = 0; n < 35; n++) {
  const r = await pedirAoAdmin("/admin/seed", "POST", "9.9.9.9");
  if (r.status === 429) bloqueadosAdmin++;
}
ok_(
  "do 31.o ao 36.o pedido ao /admin/seed sao 6 bloqueados (429)",
  bloqueadosAdmin === 6,
  `${bloqueadosAdmin} 429 em 35`
);

// Outro IP no admin nao herda o bloqueio do primeiro.
const outroIp = await pedirAoAdmin("/admin/seed", "POST", "8.8.8.8");
ok_("outro IP continua a chegar ao /admin/seed", outroIp.status === 404, `status ${outroIp.status}`);

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");

try {
  const { closeDb } = await import(
    "file:///" + path.join(RAIZ, "server", "src", "db", "index.js").replace(/\\/g, "/")
  );
  closeDb();
} catch {
  /* sem base aberta: nada a fechar */
}
rmSync(process.env.DB_DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
process.exitCode = falhou ? 1 : 0;