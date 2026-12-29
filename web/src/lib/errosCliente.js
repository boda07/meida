// Relator de erros do cliente: lógica pura (sem DOM, sem rede).
//
// O que sai daqui é pequeno e não leva texto do utilizador:
//   - tipos fechados: "erro", "promessa", "chunk", "react";
//   - a rota guarda só o primeiro segmento conhecido (sem query, ids nem
//     usernames: `/search?q=segredo` -> `/search`, `/u/nome` -> `/u`);
//   - URLs na mensagem/stack perdem query e fragmento;
//   - mensagem e stack são limitados (300 e 1000 caracteres).
//
// Quem envia é o `clientErros.js` (via `api/client.js`); aqui só se decide o que
// pode sair. O servidor volta a validar tudo (nunca confia no cliente).

export const TIPOS_ERRO = ["erro", "promessa", "chunk", "react"];
export const LIMITE_MENSAGEM = 300;
export const LIMITE_STACK = 1000;

// Rotas estáticas da app (o primeiro segmento chega; o resto é descartado).
// Tem de bater com as rotas de `App.jsx` (teste `testar-erros-cliente.mjs`).
export const ROTAS_CONHECIDAS = [
  "feed",
  "calendar",
  "movies",
  "series",
  "anime",
  "search",
  "all",
  "details",
  "person",
  "collection",
  "library",
  "history",
  "diary",
  "achievements",
  "stats",
  "styleguide",
  "settings",
  "pick",
  "compare",
  "users",
  "u",
  "login",
  "register",
];

const RE_CHUNK =
  /chunkloaderror|loading (?:css )?chunk|dynamically imported module|importing a module script failed|unable to preload css|error loading lazily/i;
const RE_URL = /(https?:\/\/[^\s)"'<>`]+|blob:[^\s)"'<>`]+|data:[^\s)"'<>`]+)/gi;
const RE_TOKEN = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const MAX_LINHAS_STACK = 8;
const MAX_LINHA_STACK = 180;
const MAX_NOME = 60;
const MAX_ORIGEM = 160;
const MAX_INTERVALO = 100_000_000;

function semQuery(url) {
  if (/^data:/i.test(url)) return "data:";
  if (/^blob:/i.test(url)) return "blob:";
  const m = /^([^?#]+)(?:[?#].*)?$/.exec(url);
  if (!m) return url;
  if (!/[?#]/.test(url)) return url;
  // Em stacks do V8 a linha:coluna pode vir depois da query (`...js?v=1:10:2`):
  // tira-se a query mas mantém-se o fim, que é diagnóstico e não texto.
  const pos = /:(\d+):(\d+)$/.exec(url);
  if (pos && !/:\d+:\d+$/.test(m[1])) return `${m[1]}:${pos[1]}:${pos[2]}`;
  return m[1];
}

/** Tira query/fragmento de URLs e redige tokens e segmentos com dados de rota. */
export function limparUrlsTexto(texto) {
  return String(texto ?? "")
    .replace(RE_URL, (achado) => {
      const fim = /[.,;:]+$/.exec(achado);
      const url = fim ? achado.slice(0, -fim[0].length) : achado;
      return semQuery(url) + (fim ? fim[0] : "");
    })
    .replace(/(^|[\s("'`])(\/[^\s)"'<>`?]*)[?#][^\s)"'<>`]*/g, "$1$2")
    .replace(/(\/(?:u|details|collection|person|all)\/)[^\s)"'<>`]+/gi, "$1")
    .replace(RE_TOKEN, "[token]");
}

function limparTexto(texto, max) {
  return limparUrlsTexto(
    String(texto ?? "")
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]+/g, " ")
      .replace(/\s+/g, " ")
  )
    .trim()
    .slice(0, max);
}

function limparStack(stack) {
  const linhas = String(stack ?? "").replace(/\r\n?/g, "\n").split("\n");
  const saida = [];
  for (const bruta of linhas) {
    const linha = limparUrlsTexto(
      bruta
        // Mantém o \n (separador de linhas); os outros controlos saem.
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ")
        .replace(/\s+/g, " ")
    ).trim();
    if (!linha) continue;
    saida.push(linha.slice(0, MAX_LINHA_STACK));
    if (saida.length >= MAX_LINHAS_STACK) break;
  }
  return saida.join("\n").slice(0, LIMITE_STACK);
}

function inteiroPositivo(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return Math.min(Math.floor(n), MAX_INTERVALO);
}

function limparNome(nome) {
  const n = String(nome ?? "")
    .replace(/[^A-Za-z0-9_$.-]/g, "")
    .slice(0, MAX_NOME);
  return n || "Error";
}

/** Só o primeiro segmento, e só se for uma rota conhecida da app. */
export function rotaSegura(pathname) {
  const limpo = String(pathname ?? "")
    .split(/[?#]/)[0]
    .trim();
  const segmento = limpo.split("/").filter(Boolean)[0]?.toLowerCase() || "";
  if (!segmento) return "/";
  return ROTAS_CONHECIDAS.includes(segmento) ? "/" + segmento : "/";
}

/** Caminho de um ficheiro (ex.: `/assets/Onboarding-abc.js`), sem origem/query. */
export function origemSegura(origem) {
  const bruta = String(origem ?? "").trim();
  if (!bruta || /^(blob|data):/i.test(bruta)) return "";
  try {
    const u = new URL(bruta, "https://origem.invalida");
    if (!u.pathname || u.pathname === "/") return "";
    return u.pathname
      .replace(/(\/(?:u|details|collection|person|all)\/)[^\s)"'<>`]+/gi, "$1")
      .slice(0, MAX_ORIGEM);
  } catch {
    return limparUrlsTexto(bruta).split(/[?#]/)[0].slice(0, MAX_ORIGEM);
  }
}

/** Falha ao carregar um chunk/dynamic import (rede, cache antiga, deploy). */
export function classificarChunk(erro) {
  if (!erro) return false;
  const nome = typeof erro === "object" ? String(erro.name || "") : "";
  const mensagem =
    typeof erro === "object" ? String(erro.message || "") : String(erro);
  return RE_CHUNK.test(nome + " " + mensagem);
}

function extrairErro(erro) {
  if (erro instanceof Error) {
    return { name: erro.name, message: erro.message, stack: erro.stack };
  }
  if (erro && typeof erro === "object") {
    return {
      name: typeof erro.name === "string" ? erro.name : "Error",
      message: typeof erro.message === "string" ? erro.message : "",
      stack: typeof erro.stack === "string" ? erro.stack : "",
    };
  }
  if (typeof erro === "string") return { name: "Error", message: erro, stack: "" };
  if (erro == null) return { name: "Error", message: "", stack: "" };
  return { name: "Error", message: String(erro), stack: "" };
}

/**
 * Erro (ou motivo de rejeição) + contexto -> relatório seguro.
 * `opcoes`: `{ tipo, rota, origem, linha, coluna }`; `tipo` é um dos TIPOS_ERRO
 * (uma falha de chunk é sempre classificada como "chunk", venha de onde vier).
 */
export function criarRelatorio(erro, opcoes = {}) {
  const base = extrairErro(erro);
  const tipoPedido = TIPOS_ERRO.includes(opcoes.tipo) ? opcoes.tipo : "erro";
  const chunk = tipoPedido === "chunk" || classificarChunk(erro) || classificarChunk(base);
  const relatorio = {
    tipo: chunk ? "chunk" : tipoPedido,
    nome: limparNome(base.name),
    rota: rotaSegura(opcoes.rota),
  };
  const mensagem = limparTexto(base.message, LIMITE_MENSAGEM);
  if (mensagem) relatorio.mensagem = mensagem;
  const stack = limparStack(base.stack);
  if (stack) relatorio.stack = stack;
  const origem = origemSegura(opcoes.origem);
  if (origem) relatorio.origem = origem;
  const linha = inteiroPositivo(opcoes.linha);
  if (linha !== undefined) relatorio.linha = linha;
  const coluna = inteiroPositivo(opcoes.coluna);
  if (coluna !== undefined) relatorio.coluna = coluna;
  return relatorio;
}

function chaveRelatorio(r) {
  return [r.tipo, r.nome, r.rota, r.mensagem || "", r.stack || "", r.origem || "", r.linha || "", r.coluna || ""].join("|");
}

/**
 * Relator com deduplicação: o mesmo erro na mesma página sai uma vez só (um
 * erro num intervalo ou num handler não enche o rate limit do servidor).
 * `enviar` recebe o relatório; qualquer falha dele é engolida (o relator nunca
 * pode lançar nem gerar outro erro).
 */
export function criarReportador({ janela, enviar, maxUnicos = 60 } = {}) {
  const vistos = new Set();
  let instalado = false;
  let removerAtual = null;

  const rotaAtual = () => rotaSegura(janela?.location?.pathname || "/");

  function reportar(erro, opcoes = {}) {
    try {
      if (typeof enviar !== "function") return null;
      const relatorio = criarRelatorio(erro, { rota: rotaAtual(), ...opcoes });
      const chave = chaveRelatorio(relatorio);
      if (vistos.has(chave)) return null;
      if (vistos.size >= maxUnicos) vistos.clear();
      vistos.add(chave);
      try {
        const promessa = enviar(relatorio);
        if (promessa && typeof promessa.catch === "function") promessa.catch(() => {});
      } catch {
        /* o relator nunca pode partir a app */
      }
      return relatorio;
    } catch {
      return null;
    }
  }

  function tratarErro(evento) {
    try {
      if (!evento) return;
      // Erros de recursos (um <img> ou <script> que deu 404) não têm `message`
      // nem `error`: não são exceções e não entram no log.
      if (!evento.message && !evento.error) return;
      const erro = evento.error || evento.message;
      reportar(erro, {
        tipo: classificarChunk(erro) ? "chunk" : "erro",
        origem: evento.filename || "",
        linha: evento.lineno,
        coluna: evento.colno,
      });
    } catch {
      /* nunca lança */
    }
  }

  function tratarPromessa(evento) {
    try {
      const motivo = evento?.reason;
      reportar(motivo, { tipo: classificarChunk(motivo) ? "chunk" : "promessa" });
    } catch {
      /* nunca lança */
    }
  }

  function tratarPreload(evento) {
    try {
      const erro =
        evento?.payload || evento?.error || new Error("chunk falhou a carregar"); // i18n: erro interno, nunca aparece no ecra
      reportar(erro, { tipo: "chunk" });
    } catch {
      /* nunca lança */
    }
  }

  /** Liga os ouvintes globais. Devolve a função que os remove. */
  function instalar() {
    if (instalado) return removerAtual || (() => {});
    if (!janela || typeof janela.addEventListener !== "function") {
      return () => {};
    }
    instalado = true;
    janela.addEventListener("error", tratarErro);
    janela.addEventListener("unhandledrejection", tratarPromessa);
    // A Vite dispara `vite:preloadError` quando um modulepreload/dynamic import
    // falha; é a mesma falha de chunk que o LimiteAdiado apanha, mas chega
    // antes e com o URL do chunk.
    janela.addEventListener("vite:preloadError", tratarPreload);
    const remover = () => {
      if (!instalado) return;
      instalado = false;
      removerAtual = null;
      janela.removeEventListener?.("error", tratarErro);
      janela.removeEventListener?.("unhandledrejection", tratarPromessa);
      janela.removeEventListener?.("vite:preloadError", tratarPreload);
    };
    removerAtual = remover;
    return remover;
  }

  return { reportar, tratarErro, tratarPromessa, tratarPreload, instalar };
}
