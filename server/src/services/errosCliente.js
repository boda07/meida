// Normalização dos erros que o browser/Electron envia para o log do servidor.
//
// O endpoint é público (uma exceção pode acontecer antes do login, no
// onboarding), por isso o corpo nunca é guardado tal e qual:
//   - tipo fechado ("erro", "promessa", "chunk", "react");
//   - rota só com o primeiro segmento, e só se for uma rota conhecida da app;
//   - URLs na mensagem/stack perdem query e fragmento (pesquisas, tokens, ids);
//   - mensagem (300), stack (1000), nome (60) e origem (160) têm tecto;
//   - campos desconhecidos são ignorados.
//
// Texto do utilizador (pesquisa, nomes, comentários, token) nunca entra no log.
export const LIMITE_CLIENTE_POR_MINUTO = 30;
export const JANELA_CLIENTE_MS = 60_000;
export const LIMITE_MENSAGEM = 300;
export const LIMITE_STACK = 1000;

const TIPOS = new Set(["erro", "promessa", "chunk", "react"]);
const ROTAS_CONHECIDAS = new Set([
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
]);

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
  const pos = /:(\d+):(\d+)$/.exec(url);
  if (pos && !/:\d+:\d+$/.test(m[1])) return `${m[1]}:${pos[1]}:${pos[2]}`;
  return m[1];
}

// Pontuacao no fim de um URL (`.`, `,`, `;`, `:`), sem regex: `/[.,;:]+$/`
// era quadratica num URL com muitos sinais seguidos (CodeQL js/polynomial-redos).
const PONTUACAO_FIM = new Set([".", ",", ";", ":"]);
function pontuacaoFinal(texto) {
  let i = texto.length;
  while (i > 0 && PONTUACAO_FIM.has(texto[i - 1])) i--;
  return texto.slice(i);
}

function limparUrls(texto) {
  return String(texto ?? "")
    .replace(RE_URL, (achado) => {
      const fim = pontuacaoFinal(achado);
      const url = fim ? achado.slice(0, achado.length - fim.length) : achado;
      return semQuery(url) + fim;
    })
    .replace(/(^|[\s("'`])(\/[^\s)"'<>`?]*)[?#][^\s)"'<>`]*/g, "$1$2")
    .replace(/(\/(?:u|details|collection|person|all)\/)[^\s)"'<>`]+/gi, "$1")
    .replace(RE_TOKEN, "[token]");
}

function limparTexto(texto, max) {
  return limparUrls(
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
    const linha = limparUrls(
      bruta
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

function limparNome(nome) {
  const n = String(nome ?? "")
    .replace(/[^A-Za-z0-9_$.-]/g, "")
    .slice(0, MAX_NOME);
  return n || "Error";
}

function rotaSegura(pathname) {
  const limpo = String(pathname ?? "")
    .split(/[?#]/)[0]
    .trim();
  const segmento = limpo.split("/").filter(Boolean)[0]?.toLowerCase() || "";
  if (!segmento) return "/";
  return ROTAS_CONHECIDAS.has(segmento) ? "/" + segmento : "/";
}

function origemSegura(origem) {
  const bruta = String(origem ?? "").trim();
  if (!bruta || /^(blob|data):/i.test(bruta)) return "";
  try {
    const u = new URL(bruta, "https://origem.invalida");
    if (!u.pathname || u.pathname === "/") return "";
    return u.pathname
      .replace(/(\/(?:u|details|collection|person|all)\/)[^\s)"'<>`]+/gi, "$1")
      .slice(0, MAX_ORIGEM);
  } catch {
    return limparUrls(bruta).split(/[?#]/)[0].slice(0, MAX_ORIGEM);
  }
}

function inteiroPositivo(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return Math.min(Math.floor(n), MAX_INTERVALO);
}

/**
 * Corpo recebido -> relatório seguro para o log. Devolve `null` se não for um
 * objeto com um `tipo` conhecido.
 */
export function normalizarRelatorioCliente(corpo) {
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) return null;
  const tipo = typeof corpo.tipo === "string" ? corpo.tipo : "";
  if (!TIPOS.has(tipo)) return null;

  const relatorio = {
    tipo,
    nome: limparNome(corpo.nome),
    rota: rotaSegura(corpo.rota),
  };
  const mensagem = limparTexto(corpo.mensagem, LIMITE_MENSAGEM);
  if (mensagem) relatorio.mensagem = mensagem;
  const stack = limparStack(corpo.stack);
  if (stack) relatorio.stack = stack;
  const origem = origemSegura(corpo.origem);
  if (origem) relatorio.origem = origem;
  const linha = inteiroPositivo(corpo.linha);
  if (linha !== undefined) relatorio.linha = linha;
  const coluna = inteiroPositivo(corpo.coluna);
  if (coluna !== undefined) relatorio.coluna = coluna;
  return relatorio;
}
