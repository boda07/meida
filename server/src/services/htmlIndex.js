// index.html servido com o runtime-config JA' dentro da pagina.
//
// Porque existe: o `main.jsx` esperava por um `fetch("/runtime-config.json")`
// antes de montar o React. Em 3G lento isso e' mais um RTT inteiro (~400 ms)
// antes de a app aparecer, e o pedido so' comecava depois de o bundle principal
// descarregar e executar. O servidor injeta o objeto num <script> inline (o
// browser le-o sem pedido nenhum); em hospedagens estaticas, onde o marcador
// fica por substituir, o `main.jsx` continua a usar o fetch de sempre.
//
// Dicionario ingles: quando o browser pede ingles (`Accept-Language`), o
// servidor inlina tambem `dicionario-en.json` (gerado pela build) antes do
// script de modulepreload. Assim o EN nao faz um pedido extra nem paga os ~2 KB
// de cabecalhos/compressao separada; em PT nada disto e' injetado. Quem escolhe
// EN com o browser em PT continua a carregar o chunk pelo fallback do HTML.
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { comprimir, escolherCodificacao } from "./compressao.js";

export const MARCADOR_RUNTIME_CONFIG = "<!--MEIDA_RUNTIME_CONFIG-->";
const MARCADOR_PRELOAD_INGLES = "<script data-meida-preload-ingles";

// Le web/dist/runtime-config.json com a mesma regra da rota /runtime-config.json:
// tira o BOM, ignora ficheiros invalidos e deixa MEIDA_REMOTE_DATA_BASE
// sobrescrever so' o VITE_REMOTE_DATA_BASE.
export function lerConfigRuntime(dist) {
  let base;
  try {
    // O BOM (U+FEFF) e' tirado ANTES do JSON.parse. Sem esta linha, um ficheiro
    // escrito com BOM (acontece com `Set-Content -Encoding UTF8` no PowerShell)
    // faz o parse rebentar, o `catch` abaixo devolve `{}`, e o frontend fica
    // sem `VITE_REMOTE_DATA_BASE` — o login vai para este mesmo servidor, que
    // nao tem os dados, e falha com "Utilizador ou password invalidos".
    // Aconteceu na 1.3.9 (2026-10-10); e' a razao de se tirar aqui e nao
    // confiar so no ficheiro estar limpo.
    const txt = readFileSync(resolve(dist, "runtime-config.json"), "utf8").replace(/^\uFEFF/, "");
    base = JSON.parse(txt);
    if (!base || typeof base !== "object") base = {};
  } catch {
    base = {};
  }
  const remoto = (process.env.MEIDA_REMOTE_DATA_BASE || "").trim();
  if (remoto) {
    base.VITE_REMOTE_DATA_BASE = remoto.replace(/\/+$/, "");
  }
  return base;
}

// `Accept-Language` manda a mesma preferencia que o browser usa em
// `navigator.languages`: o primeiro idioma suportado (pt/en) decide. Sem
// cabecalho ou sem nenhum dos dois, fica PT (o default da app).
export function pedirIngles(req) {
  const bruto = String(req?.headers?.["accept-language"] || "");
  for (const parte of bruto.split(",")) {
    const [tag, ...params] = parte.trim().split(";");
    const curto = String(tag || "").trim().slice(0, 2).toLowerCase();
    if (curto !== "pt" && curto !== "en") continue;
    let peso = 1;
    for (const p of params) {
      const t = p.trim();
      if (/^q=/i.test(t)) peso = Number.parseFloat(t.slice(2));
    }
    if (Number.isFinite(peso) && peso <= 0) continue;
    return curto === "en";
  }
  return false;
}

const escaparScript = (texto) =>
  texto
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

function scriptConfig(cfg) {
  // `<` escapado para nunca fechar o <script> a meio; U+2028/2029 sao
  // separadores de linha em JS antigo.
  return `<script>window.MEIDA_RUNTIME_CONFIG = ${escaparScript(JSON.stringify(cfg ?? {}))};</script>`;
}

// Cache do dicionario EN lido do dist (mtime/tamanho invalidam num build novo).
let cacheDict = null;

function lerDicionarioIngles(dist) {
  const caminho = resolve(dist, "dicionario-en.json");
  let info;
  try {
    info = statSync(caminho);
  } catch {
    cacheDict = null;
    return null;
  }
  if (
    !cacheDict ||
    cacheDict.caminho !== caminho ||
    cacheDict.mtimeMs !== info.mtimeMs ||
    cacheDict.size !== info.size
  ) {
    try {
      const txt = readFileSync(caminho, "utf8").replace(/^\uFEFF/, "");
      const obj = JSON.parse(txt);
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("json invalido");
      cacheDict = {
        caminho,
        mtimeMs: info.mtimeMs,
        size: info.size,
        assinatura: `${info.mtimeMs}:${info.size}`,
        json: escaparScript(JSON.stringify(obj)),
      };
    } catch {
      cacheDict = null;
      return null;
    }
  }
  return cacheDict;
}

// O dicionario em si vai no FIM do <body>: o ecra de arranque estatico (que
// esta' no inicio do body) ja' pode ser pintado sem esperar pelos 75 KB do
// dicionario, por isso o FCP nao piora. O <head> leva so' um marcador para o
// script de preload nao pedir o chunk (o main.jsx so' corre depois do script
// do fim do body, que e' classico, portanto ja' le window.__MEIDA_DICIONARIO_EN__).
function inserirDicionarioIngles(html, json) {
  const marca = `<script>window.__MEIDA_DICIONARIO_EN_EMBUTIDO__=1;</script>`;
  const script = `<script>window.__MEIDA_DICIONARIO_EN__ = ${json};</script>`;
  let out = html;
  const posPreload = out.indexOf(MARCADOR_PRELOAD_INGLES);
  if (posPreload >= 0) out = out.slice(0, posPreload) + marca + out.slice(posPreload);
  else out = out.replace("</head>", marca + "</head>");
  if (out.includes("</body>")) return out.replace("</body>", script + "</body>");
  return out.replace("</html>", script + "</html>");
}

// Cache do HTML ja' injetado/comprimido, por variante (PT sem dicionario, EN
// com dicionario inline). A chave inclui o mtime/tamanho do index, o JSON da
// config e a assinatura do dicionario: um build novo ou uma env var diferente
// invalida.
let cache = null;

export function paginaIndex(dist) {
  const caminho = resolve(dist, "index.html");
  return (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    let info;
    try {
      info = statSync(caminho);
    } catch {
      return next();
    }
    const cfg = lerConfigRuntime(dist);
    const chave = JSON.stringify(cfg);
    const dict = lerDicionarioIngles(dist);
    const sigDict = dict ? dict.assinatura : "";
    const variante = pedirIngles(req) && dict ? "en" : "pt";
    const codificacao = escolherCodificacao(req.headers["accept-encoding"]);
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Vary", "Accept-Encoding, Accept-Language");
    try {
      if (
        !cache ||
        cache.mtimeMs !== info.mtimeMs ||
        cache.size !== info.size ||
        cache.chave !== chave ||
        cache.sigDict !== sigDict
      ) {
        const original = readFileSync(caminho, "utf8");
        const base = original.includes(MARCADOR_RUNTIME_CONFIG)
          ? original.replace(MARCADOR_RUNTIME_CONFIG, scriptConfig(cfg))
          : original;
        cache = {
          mtimeMs: info.mtimeMs,
          size: info.size,
          chave,
          sigDict,
          variantes: {
            pt: { original: Buffer.from(base, "utf8"), br: null, gzip: null },
          },
        };
      }
      if (!cache.variantes[variante]) {
        const html = inserirDicionarioIngles(cache.variantes.pt.original.toString("utf8"), dict.json);
        cache.variantes[variante] = { original: Buffer.from(html, "utf8"), br: null, gzip: null };
      }
      const corpoBase = cache.variantes[variante];
      let corpo = corpoBase.original;
      if (codificacao) {
        if (!corpoBase[codificacao]) corpoBase[codificacao] = comprimir(corpoBase.original, codificacao);
        corpo = corpoBase[codificacao];
        res.setHeader("Content-Encoding", codificacao);
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Content-Length", String(corpo.length));
      if (req.method === "HEAD") return res.end();
      return res.end(corpo);
    } catch {
      return next();
    }
  };
}
