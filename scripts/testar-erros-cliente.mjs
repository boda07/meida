// Erros reais do cliente: relator puro, ligação ao Arranque/boundaries/API.
//
// O endpoint e o log do servidor testam-se em `server/test/client-errors.test.js`
// (node --test). Aqui prova-se a parte do browser:
//   - a rota guarda só o prefixo conhecido (sem query, ids nem usernames);
//   - URLs na mensagem/stack perdem query/fragmento e tokens;
//   - erros de chunk são reconhecidos e classificados como "chunk";
//   - o relator ouve `error`, `unhandledrejection` e `vite:preloadError`, ignora
//     erros de recursos e não repete o mesmo erro;
//   - main/boundaries/API estão ligados (e o envio não leva Authorization).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  LIMITE_MENSAGEM,
  LIMITE_STACK,
  ROTAS_CONHECIDAS,
  classificarChunk,
  criarRelatorio,
  criarReportador,
  origemSegura,
  rotaSegura,
} from "../web/src/lib/errosCliente.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (...p) => fs.readFileSync(path.join(RAIZ, ...p), "utf8");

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

console.log("");
console.log("  1) rotaSegura: so' o prefixo conhecido, sem query/ids/usernames");
{
  ok_("/search?q=segredo vira /search", rotaSegura("/search?q=segredo") === "/search", rotaSegura("/search?q=segredo"));
  ok_("/u/nome_secreto vira /u", rotaSegura("/u/nome_secreto") === "/u");
  ok_("/details/movie/550 vira /details", rotaSegura("/details/movie/550") === "/details");
  ok_("/collection/123?x=1 vira /collection", rotaSegura("/collection/123?x=1") === "/collection");
  ok_("/ vazio fica /", rotaSegura("") === "/" && rotaSegura("/") === "/" && rotaSegura(null) === "/");
  ok_("rota desconhecida nao leva texto", rotaSegura("/segredo-do-utilizador/x") === "/");
  ok_("todas as rotas conhecidas passam", ROTAS_CONHECIDAS.every((r) => rotaSegura(`/${r}/coisa`) === `/${r}`));
}

console.log("");
console.log("  2) origemSegura: caminho do ficheiro, sem origem nem query");
{
  ok_("URL absoluta com query", origemSegura("https://app.local/assets/Onboarding-abc.js?v=1:10:2") === "/assets/Onboarding-abc.js", origemSegura("https://app.local/assets/Onboarding-abc.js?v=1:10:2"));
  ok_("caminho relativo", origemSegura("/assets/Player-abc.js?token=x") === "/assets/Player-abc.js");
  ok_("segmento de utilizador na origem e' redigido", origemSegura("https://app.local/u/nome_secreto/player.js?x=1") === "/u/", origemSegura("https://app.local/u/nome_secreto/player.js?x=1"));
  ok_("blob e data ficam vazios", origemSegura("blob:https://x/abc") === "" && origemSegura("data:text/html,segredo") === "");
  ok_("vazio fica vazio", origemSegura("") === "" && origemSegura(null) === "");
}

console.log("");
console.log("  3) classificarChunk reconhece as falhas reais de chunk");
{
  const chunks = [
    Object.assign(new Error("Loading chunk 42 failed."), { name: "ChunkLoadError" }),
    new TypeError("Failed to fetch dynamically imported module: https://app.local/assets/Onboarding-abc.js"),
    new Error("Importing a module script failed."),
    new Error("Unable to preload CSS for /assets/x.css"),
    new Error("error loading dynamically imported module"),
    "Loading CSS chunk 7 failed.",
  ];
  ok_("os padroes de chunk dao true", chunks.every((e) => classificarChunk(e) === true));
  ok_("um TypeError normal nao e' chunk", classificarChunk(new TypeError("Cannot read properties of null")) === false);
  ok_("nulo nao rebenta", classificarChunk(null) === false && classificarChunk(undefined) === false);
}

console.log("");
console.log("  4) criarRelatorio: sem texto do utilizador, com tectos");
{
  const erro = new TypeError("Cannot read properties of null (reading 'play')");
  erro.stack =
    "TypeError: Cannot read properties of null\n at tocar (https://app.local/assets/Player-abc.js?v=1:10:2)";
  const r = criarRelatorio(erro, {
    tipo: "erro",
    rota: "/details/movie/550?x=1",
    origem: "https://app.local/assets/Player-abc.js?token=segredo",
    linha: 10,
    coluna: 2,
  });
  ok_("tipo, nome e rota segura", r.tipo === "erro" && r.nome === "TypeError" && r.rota === "/details", JSON.stringify(r));
  ok_("mensagem fica", r.mensagem.includes("Cannot read properties of null"));
  ok_("origem sem query", r.origem === "/assets/Player-abc.js", r.origem);
  ok_("linha/coluna validas", r.linha === 10 && r.coluna === 2);
  ok_("stack mantem linha:coluna e perde query", r.stack.includes("/assets/Player-abc.js:10:2") && !r.stack.includes("?v=1"), r.stack);

  const comTexto = criarRelatorio(
    new Error(
      "GET https://app.local/api/search?q=segredo1 falhou em /u/nome_secreto e /details/movie/550?x=1 Bearer eyJaaaaaaaa.bbbbbbbb.cccccccc"
    ),
    { rota: "/u/nome_secreto?x=1" }
  );
  const bruto = JSON.stringify(comTexto);
  const urlMensagem = new URL(
    comTexto.mensagem.split(/\s+/).find((p) => /^https?:\/\//.test(p)) || "https://invalido.local"
  );
  ok_(
    "query da pesquisa nao sai",
    !bruto.includes("segredo1") &&
      urlMensagem.origin === "https://app.local" &&
      urlMensagem.pathname === "/api/search" &&
      urlMensagem.search === "",
    urlMensagem.href
  );
  ok_("username da rota nao sai", comTexto.rota === "/u" && !bruto.includes("nome_secreto") && comTexto.mensagem.includes("/u/"));
  ok_("id do detalhe no texto nao sai", !bruto.includes("movie/550"));
  ok_("token e' redigido", !bruto.includes("eyJaaaaaaaa") && comTexto.mensagem.includes("[token]"));

  const grande = criarRelatorio(new Error("x".repeat(2000)), {});
  ok_("mensagem limitada a " + LIMITE_MENSAGEM, grande.mensagem.length === LIMITE_MENSAGEM, String(grande.mensagem.length));
  const stackGrande = criarRelatorio(Object.assign(new Error("y"), { stack: Array.from({ length: 50 }, (_, i) => ` at f${i} (https://x.local/a.js:${i}:1)`).join("\n") }));
  ok_("stack limitada", stackGrande.stack.length <= LIMITE_STACK && stackGrande.stack.split("\n").length <= 8, `${stackGrande.stack.length} car./${stackGrande.stack.split("\n").length} linhas`);

  const chunk = criarRelatorio(new TypeError("Failed to fetch dynamically imported module: https://x.local/assets/Onboarding-abc.js"), { tipo: "react", rota: "/" });
  ok_("falha de chunk vira tipo chunk mesmo vinda do boundary", chunk.tipo === "chunk");
  ok_("tipo invalido cai em erro", criarRelatorio(new Error("z"), { tipo: "inventado" }).tipo === "erro");
  ok_("sem rota fica /", criarRelatorio(new Error("z")).rota === "/");
  ok_("controlos na mensagem viram espacos", criarRelatorio(new Error("a\u0000b\nc")).mensagem === "a b c", JSON.stringify(criarRelatorio(new Error("a\u0000b\nc")).mensagem));
  const nomeMau = criarRelatorio(new TypeError("z"), {});
  ok_("nome de erro normal fica", nomeMau.nome === "TypeError");
  const rNome = criarRelatorio({ name: "A<b>c", message: "m" });
  ok_("nome com caracteres estranhos e' limpo", rNome.nome === "Abc", rNome.nome);
}

console.log("");
console.log("  5) criarReportador: ouvintes globais, deduplicacao e nada lanca");
{
  const ouvintes = new Map();
  const janela = {
    location: { pathname: "/search" },
    addEventListener(tipo, fn) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, []);
      ouvintes.get(tipo).push(fn);
    },
    removeEventListener(tipo, fn) {
      ouvintes.set(tipo, (ouvintes.get(tipo) || []).filter((f) => f !== fn));
    },
  };
  const enviados = [];
  const reportador = criarReportador({ janela, enviar: (r) => enviados.push(r) });
  reportador.instalar();
  reportador.instalar();
  ok_("regista os tres ouvintes uma vez so'", ouvintes.get("error")?.length === 1 && ouvintes.get("unhandledrejection")?.length === 1 && ouvintes.get("vite:preloadError")?.length === 1);

  const tratar = (tipo, evento) => (ouvintes.get(tipo) || []).forEach((fn) => fn(evento));
  // Erro de recurso (img 404): sem message nem error -> ignorado.
  tratar("error", { target: {} });
  ok_("erro de recurso nao gera relatorio", enviados.length === 0);

  const erroJanela = new TypeError("Cannot read properties of undefined");
  tratar("error", { error: erroJanela, filename: "https://app.local/assets/Player-abc.js?v=1", lineno: 7, colno: 3 });
  ok_("error da janela gera relatorio", enviados.length === 1 && enviados[0].tipo === "erro" && enviados[0].nome === "TypeError" && enviados[0].origem === "/assets/Player-abc.js" && enviados[0].linha === 7 && enviados[0].coluna === 3 && enviados[0].rota === "/search", JSON.stringify(enviados[0]));

  // O mesmo erro outra vez nao repete.
  tratar("error", { error: erroJanela, filename: "https://app.local/assets/Player-abc.js?v=1", lineno: 7, colno: 3 });
  ok_("erro repetido nao envia de novo", enviados.length === 1);

  // Chunk pela rejeicao (React.lazy) -> chunk.
  tratar("unhandledrejection", { reason: new TypeError("Failed to fetch dynamically imported module: https://app.local/assets/Onboarding-abc.js") });
  ok_("unhandledrejection de chunk vira chunk", enviados.length === 2 && enviados[1].tipo === "chunk", JSON.stringify(enviados[1]));

  // Rejeicao normal -> promessa.
  tratar("unhandledrejection", { reason: "falhou /api/search?q=segredo" });
  ok_("unhandledrejection normal vira promessa", enviados.length === 3 && enviados[2].tipo === "promessa" && !JSON.stringify(enviados[2]).includes("segredo"), JSON.stringify(enviados[2]));

  // vite:preloadError -> chunk, mesmo que o payload nao tenha texto de chunk.
  tratar("vite:preloadError", { payload: new Error("boom") });
  ok_("vite:preloadError e' sempre chunk", enviados.length === 4 && enviados[3].tipo === "chunk", JSON.stringify(enviados[3]));

  // enviar que rebenta (sync ou promessa rejeitada) nao parte o relator.
  let rebentou = false;
  const r2 = criarReportador({
    janela,
    enviar: () => {
      rebentou = true;
      throw new Error("sem rede");
    },
  });
  let lancou = false;
  try {
    r2.reportar(new Error("a"));
  } catch {
    lancou = true;
  }
  ok_("enviar que lanca e' engolido", rebentou && !lancou);

  const remover = reportador.instalar();
  remover();
  ok_("remover tira os ouvintes", (ouvintes.get("error") || []).length === 0 && (ouvintes.get("unhandledrejection") || []).length === 0);
}

console.log("");
console.log("  6) ligacoes: main, boundaries, API e servidor");
{
  const main = ler("web", "src", "main.jsx");
  const iImport = main.indexOf('import { instalarErrosCliente } from "./clientErros.js";');
  const iCall = main.indexOf("instalarErrosCliente();");
  ok_("main.jsx importa e chama instalarErrosCliente antes do arranque", iImport >= 0 && iCall > iImport && iCall < main.indexOf("Promise.all("));

  const api = ler("web", "src", "api", "client.js");
  const bloco = api.slice(api.indexOf("export async function reportClientError"), api.indexOf("export function openExternal"));
  ok_("client.js exporta reportClientError", bloco.length > 0 && bloco.includes("/api/client-errors"));
  ok_("o envio e' POST JSON, keepalive, sem cookies e sem Authorization", /method:\s*"POST"/.test(bloco) && /keepalive:\s*true/.test(bloco) && /credentials:\s*"omit"/.test(bloco) && !/Authorization|authHeaders/.test(bloco));
  ok_("o envio nunca lanca (try/catch devolve false)", /catch\s*\{[\s\S]*?return false;/.test(bloco));

  const eb = ler("web", "src", "components", "ErrorBoundary.jsx");
  const la = ler("web", "src", "components", "LimiteAdiado.jsx");
  ok_("ErrorBoundary reporta no componentDidCatch", /componentDidCatch\(error\)\s*\{\s*reportarErroCliente\(error, \{ tipo: "react" \}\);\s*\}/.test(eb));
  ok_("LimiteAdiado reporta no componentDidCatch", /componentDidCatch\(error\)\s*\{\s*reportarErroCliente\(error, \{ tipo: "react" \}\);\s*\}/.test(la));
  ok_("LimiteAdiado continua a esconder o componente que falhou", /return this\.state\.falhou \? null : this\.props\.children/.test(la));

  const idx = ler("server", "src", "index.js");
  ok_("o servidor monta clientErrorsRouter em /api", /import \{ clientErrorsRouter \} from "\.\/routes\/clientErrors\.js"/.test(idx) && /app\.use\("\/api", clientErrorsRouter\)/.test(idx));
  const rota = ler("server", "src", "routes", "clientErrors.js");
  ok_("a rota tem rate limit e grava com tag cliente", /rateLimiter\(/.test(rota) && /log\.error\(\s*"cliente"/.test(rota) && /normalizarRelatorioCliente\(req\.body\)/.test(rota));
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
