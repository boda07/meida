import { marcarBackend } from "./services/temposArranque.js";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { config, trustProxyBruto } from "./config.js";
import { catalogRouter } from "./routes/catalog.js";
import { sourcesRouter } from "./routes/sources.js";
import { authRouter } from "./routes/auth.js";
import { libraryRouter } from "./routes/library.js";
import { streamRouter } from "./routes/stream.js";
import { playRouter } from "./routes/play.js";
import { malRouter } from "./routes/mal.js";
import { aquecerCatalogo } from "./services/anikoto.js";
import { anilistRouter } from "./routes/anilist.js";
import { mangaRouter } from "./routes/manga.js";
import { letterboxdRouter } from "./routes/letterboxd.js";
import { debridRouter } from "./routes/debrid.js";
import { progressRouter } from "./routes/progress.js";
import { historyRouter } from "./routes/history.js";
import { calendarRouter } from "./routes/calendar.js";
import { exportRouter } from "./routes/export.js";
import { achievementsRouter } from "./routes/achievements.js";
import { goalsRouter } from "./routes/goals.js";
import { socialRouter } from "./routes/social.js";
import { activityRouter } from "./routes/activity.js";
import { commentsRouter } from "./routes/comments.js";
import { watchPartyRouter } from "./routes/watchparty.js";
import { adminRouter } from "./routes/admin.js";
import { notificationsRouter } from "./routes/notifications.js";
import { statsRouter } from "./routes/stats.js";
import { clientErrorsRouter } from "./routes/clientErrors.js";
import { log } from "./services/log.js";
import { comprimirJson, estaticosComprimidos } from "./services/compressao.js";
import { lerConfigRuntime, paginaIndex } from "./services/htmlIndex.js";
// Efeito de borda: involve o ponto do Express que chama os handlers, para uma
// rejeicao de um handler `async` chegar ao middleware de erro em vez de matar o
// processo. Tem de ser importado antes de o servidor atender a um pedido
// qualquer (ver o ficheiro para o porque).
import { proteccaoActiva } from "./services/asyncRotas.js";

marcarBackend("backend-imports-fim");

if (!proteccaoActiva()) {
  log.error("backend", "AVISO: handlers async sem proteccao; um erro pode matar o servidor");
}

const app = express();

// Dois cabecalhos baratos que valem em qualquer rota:
//   - `nosniff` impede o browser de adivinhar um tipo diferente do declarado
//     (um ficheiro enviado como texto nao passa a ser executado como script);
//   - `Referrer-Policy` nao manda o caminho completo para sites externos (as
//     imagens do TMDB e os iframes das fontes recebem so' a origem).
// O CSP fica para depois: a app embute dezenas de dominios de video e uma
// politica fechada partia os iframes todos.
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
// Quantos saltos de proxy ha a frente: `config.trustProxy`, que vem do ambiente
// (`TRUST_PROXY`) e e' **0 por omissao**.
//
// O valor fixo em 1 (2026-10-16) estava errado nos dois sentidos, medido:
//   - Sem proxy nenhum (servidor local do Electron, exposicao directa), qualquer
//     cliente mandava `X-Forwarded-For: 1.2.3.4` e o `req.ip` passava a ser o que
//     ele quisesse: 12 tentativas com senha errada, cada uma com um XFF
//     diferente, e **nenhum 429** — o limite por IP, o bloqueio de login e o do
//     watch party deixavam de valer.
//   - Com dois proxies a frente, toda a gente partilhava um so IP.
//
// Quem exponha o servidor atras de um proxy tem de definir `TRUST_PROXY` com o
// numero de saltos. Se ficar a `0` com proxy a frente, o limite conta para
// todos em conjunto — por isso o aviso abaixo.
app.set("trust proxy", config.trustProxy);
if (trustProxyBruto && !/^\d+$/.test(trustProxyBruto)) {
  log.error("backend", `TRUST_PROXY="${trustProxyBruto}" nao e' um numero de saltos; a usar 0 (nenhum proxy confiado).`);
} else if (config.trustProxy === 0 && process.env.NODE_ENV === "production") {
  log.error("backend", "TRUST_PROXY=0: se houver CDN ou proxy a frente, define TRUST_PROXY com os saltos, senao todos os utilizadores partilham um IP.");
}
// CORS so e preciso quando o servidor NAO serve o frontend (hosting so-API: a
// app chama-o de outro dominio, ex.: Electron local -> servidor partilhado, ou
// PWA num hosting estatico). Quando e o proprio servidor que serve o web/dist,
// tudo e same-origin — e desligar o CORS fecha a porta a sitios maliciosos que
// tentem falar com o servidor local atraves do browser.
if (process.env.SERVE_WEB !== "1") app.use(cors());
// Limite generoso para o body: o avatar pode vir como imagem (data URL) e o
// `normalizeAvatar` aceita ate 300 000 caracteres (~300 KB). Com 100kb, um
// avatar entre 100 KB e 300 KB falhava no parser (413) antes de chegar ao
// handler. 400kb deixa margem para o JSON a volta da string.
app.use(express.json({ limit: "400kb" }));
// Respostas JSON acima de 1 KB vao comprimidas (brotli/gzip) quando o cliente
// aceita: o catalogo tem ~40 KB e a ficha ~18 KB em claro.
app.use(comprimirJson());

// Healthcheck + aviso se o TMDB nao estiver configurado.
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    tmdbConfigured: Boolean(config.tmdb.apiKey || config.tmdb.accessToken),
  });
});

// Erros do cliente (público, com rate limit): tem de vir antes dos routers com
// login global para uma exceção no login/onboarding também chegar ao log.
app.use("/api", clientErrorsRouter);

// Semeia a base remota (migracao inicial). Sem ADMIN_TOKEN responde 404.
app.use("/api", adminRouter);

app.use("/api", catalogRouter);
app.use("/api", sourcesRouter);
app.use("/api", authRouter);
app.use("/api", notificationsRouter);
// social/comments ANTES dos routers com requireAuth global (letterboxd, debrid,
// progress, export, achievements, library): esses aplicam o login a TUDO o que
// lhes chega, e os perfis publicos e a leitura de comentarios sao anonimos.
app.use("/api", socialRouter);
app.use("/api", activityRouter);
app.use("/api", commentsRouter);
app.use("/api", streamRouter);
app.use("/api", playRouter);
// watchPartyRouter publique e tem de vir ANTES de qualquer router com
// use(requireAuth) global (library, debrid, ...), senao o /api/wp/* e bloqueado.
app.use("/api", watchPartyRouter);
// malRouter ANTES do libraryRouter: o library aplica requireAuth a tudo o que
// passa por ele, e as rotas publicas do MAL (callback OAuth) nao podem ser bloqueadas.
app.use("/api", malRouter);
app.use("/api", anilistRouter);
app.use("/api", mangaRouter);
app.use("/api", letterboxdRouter);
app.use("/api", debridRouter);
app.use("/api", progressRouter);
app.use("/api", historyRouter);
app.use("/api", calendarRouter);
app.use("/api", exportRouter);
app.use("/api", achievementsRouter);
app.use("/api", goalsRouter);
app.use("/api", statsRouter);
app.use("/api", libraryRouter);

// `/runtime-config.json` diz ao frontend onde estao os dados da conta.
// Exportada para o teste montar a rota sem ter de subir o servidor todo.
export function rotaRuntimeConfig(dist) {
  // O ficheiro e' de build/ambiente e nao muda enquanto o servidor corre: ler
  // uma vez na montagem evita stat/read ao disco em cada pedido e deixa o
  // handler so' a responder o objeto ja' em memoria.
  const base = lerConfigRuntime(dist);
  return (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json(base);
  };
}

// Em producao (app desktop), serve o frontend ja compilado (web/dist).
if (process.env.SERVE_WEB === "1") {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  // No app empacotado o caminho vem por WEB_DIST; em dev usa o relativo.
  const dist = process.env.WEB_DIST || resolve(__dirname, "../../web/dist");
  const servirIndex = paginaIndex(dist);

  // `/runtime-config.json` responde com o ficheiro de `web/public/` JA
  // CORRIGIDO pela variavel de ambiente. Sem isto, trocar o servidor de dados
  // obriga a recompilar o frontend e a redeployar — e a config errada fica em
  // cache no navegador, a mandar pedidos a um servidor que ja nao e' o dos dados.
  //
  // Porquê e' preciso: e' este ficheiro que diz ao frontend "as contas, a
  // biblioteca e os comentarios estao em https://...". E' assim que a versao web
  // passa a ver os mesmos dados que a app de desktop (que ja vai ao servidor
  // partilhado por `electron/default-server.txt`).
  //
  // A variavel e' MEIDA_REMOTE_DATA_BASE, a mesma do resto do projecto. O que
  // estiver em `web/public/runtime-config.json` e' a base, e a variavel
  // sobrescreve so o VITE_REMOTE_DATA_BASE — nunca o resto, para nao se perder
  // o VITE_API_BASE.
  app.get("/runtime-config.json", rotaRuntimeConfig(dist));
  // `/` e `/index.html` levam o runtime-config injetado no HTML: o `main.jsx`
  // le-o sem fetch e o React monta sem esperar por mais um RTT (em 3G lento
  // eram ~400 ms antes de a app aparecer).
  app.get(["/", "/index.html"], servirIndex);

  // Ficheiros de texto grandes (JS/CSS/HTML/JSON/SVG) saem comprimidos
  // (brotli ou gzip) e com cache: o bundle principal tem ~1,1 MB em claro.
  app.use(estaticosComprimidos(dist));
  app.use(
    express.static(dist, {
      setHeaders(res, filePath) {
        // O index.html NUNCA pode ficar em cache: se ficar, a app volta a abrir
        // com o bundle JS antigo (a changelog fica antiga e pode dar "fail to
        // fetch" se o JS antigo ja nao estiver na cache). Os assets com hash no
        // nome (index-XXXX.js) continuam cacheaveis — o nome muda a cada build,
        // por isso ficam `immutable` (o browser nao volta a perguntar).
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        } else if (/[\\/]assets[\\/]/.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (/[\\/]fonts[\\/]/.test(filePath)) {
          // Fontes locais com versao no nome (v23/v25): nunca mudam no mesmo URL.
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    })
  );
  // Fallback SPA: tudo o que nao seja /api devolve o index.html (com o
  // runtime-config injetado, como em `/`).
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    return servirIndex(req, res, next);
  });
}

// Handler de erros central. `_next` precisa de estar na assinatura para o
// Express saber que isto e um error handler (4 argumentos).
app.use((err, req, res, _next) => {
  log.error("backend", err.message, { url: req.path, status: err.status });
  const body = { error: err.message };
  if (err.code === "tmdb-por-configurar") body.code = err.code;
  res.status(err.status || 500).json(body);
});

// Arranca a escutar. Se a porta estiver ocupada, tenta a seguinte em vez de
// morrer: antes, um EADDRINUSE matava o servidor no arranque e a janela ficava
// preta sem mostrar nada (foi o que aconteceu num PC de um utilizador, com
// outra coisa a usar a porta 5175).
//
// **Mas so' quando a porta nao foi pedida por ninguem.** Quando o `PORT` vem do
// ambiente, quem o poe e' a plataforma: o Render da a porta 10000 e o scanner
// dele espera **nessa** porta. Mudar para a 10001 e' das Docs: "Render is
// usually able to detect and use it" — "usually" nao e' "sempre", e o
// resultado de falhar e' o deploy nao entrar com "Port scan timeout reached".
// Quando a porta foi pedida, o certo e' falhar de forma visivel.
const PORTA_DO_AMBIENTE = Boolean((process.env.PORT || "").trim());
const PORTAS = PORTA_DO_AMBIENTE
  ? [config.port]
  : [config.port, config.port + 1, config.port + 2, config.port + 3];

function tentar(indice) {
  if (indice >= PORTAS.length) {
    if (PORTA_DO_AMBIENTE) {
      // A plataforma mandou usar esta porta. Ficar noutra e' peor do que
      // falhar: o Render nao encontraria o servico ("Port scan timeout
      // reached") e o deploy caia sem explicar nada.
      log.error(
        "backend",
        `A porta ${config.port} (pedida pelo PORT do ambiente) esta' ocupada. ` +
          "Nao se pode mudar de porta aqui: a plataforma espera esta."
      );
    } else {
      log.error(
        "backend",
        `Nenhuma porta livre entre ${PORTAS[0]} e ${PORTAS[PORTAS.length - 1]}. Abortado.`
      );
    }
    process.exit(1);
  }
  const porta = PORTAS[indice];
  marcarBackend("backend-listen-pedido");
  const servidor = app.listen(porta, config.host);

  servidor.once("listening", () => {
    marcarBackend("backend-listening");
    // O Electron pode começar o health check sem esperar pela próxima leitura
    // do ficheiro de porta. O ficheiro continua a servir de fallback.
    if (process.env.MEIDA_PORT_FILE && process.send && process.connected) {
      process.send({ tipo: "backend-listening", porta }, () => {});
    }
    // Catalogo do Anikoto: duas paginas em segundo plano, para o catalogo
    // estar em cache quando a primeira pessoa pedir um anime. Nao bloqueia o
    // arranque (e' um `catch` vazio — falhar aqui e' o mesmo que nao ter
    // catalogo, que e' o estado de antes).
    aquecerCatalogo().catch(() => {});
    // O Electron precisa de saber em que porta ficou. Le-o do ficheiro.
    // (num ficheiro ESM nao se pode usar require.)
    try {
      if (process.env.MEIDA_PORT_FILE) {
        writeFileSync(process.env.MEIDA_PORT_FILE, String(porta));
        marcarBackend("backend-porta-publicada");
      }
    } catch {
      /* sem ficheiro de porta e' normal em dev */
    }
    log.info("backend", `Backend a correr em http://${config.host}:${porta}`);
    if (porta !== config.port) {
      log.warn(
        "backend",
        `A porta ${config.port} estava ocupada; a app ficou na porta ${porta}.`
      );
    }
    if (!config.tmdb.apiKey && !config.tmdb.accessToken) {
      log.warn(
        "backend",
        "TMDB nao configurado. Cria server/.env a partir de server/.env.example."
      );
    }
  });

  servidor.once("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      log.warn("backend", `Porta ${porta} ocupada. A tentar a seguinte...`);
      servidor.close(() => tentar(indice + 1));
      return;
    }
    log.error("backend", `Erro ao escutar: ${err && err.message}`);
    process.exit(1);
  });
}

// Arranca o servidor — a nao ser que este ficheiro tenha sido importado por um
// teste, que so' quer a funcao `rotaRuntimeConfig` de cima. Sem este guarda,
// qualquer `import` no teste abria uma porta e deixava o `node --test` pendurado.
if (process.env.MEIDA_NO_LISTEN !== "1") {
  tentar(0);
}
