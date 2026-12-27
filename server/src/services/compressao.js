// Compressao HTTP sem dependencias externas (so' `node:zlib`).
//
// Porque existe (medido a 2026-12-26): o servidor nao comprimia nada. O
// `index-*.js` saia com 1,1 MB, o CSS com 150 KB e o `/api/catalog` com 40 KB —
// 100% `identity`. Em rede lenta isso e' o maior atraso de abertura; em
// localhost e' so' bytes a mais, mas a versao web/Render e o servidor
// partilhado pagam-no sempre.
//
// Duas pecas:
//   - `comprimirJson`: middleware que comprime as respostas JSON acima de 1 KB
//     (brotli q4 ou gzip 6, conforme o `Accept-Encoding`);
//   - `estaticosComprimidos(dist)`: serve `.br`/`.gz` gerados na hora (e
//     guardados em memoria, por ficheiro + mtime) para os ficheiros de
//     `web/dist`. Fica ANTES do `express.static`, que continua a servir o resto
//     (imagens, icones, range requests).
import {
  brotliCompressSync,
  brotliDecompressSync,
  constants as zlibConstants,
  gzipSync,
  gunzipSync,
} from "node:zlib";
import { readFileSync, statSync } from "node:fs";
import { extname, relative, resolve, sep } from "node:path";

const MIN_BYTES = 1024;

// Extensoes que vale a pena comprimir e o tipo com que saem.
const TIPOS = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

export function tipoComprimivel(caminho) {
  return TIPOS[extname(String(caminho)).toLowerCase()] || "";
}

// Escolhe a codificacao a partir do `Accept-Encoding` (brotli > gzip).
export function escolherCodificacao(cabecalho) {
  const s = String(cabecalho || "").toLowerCase();
  if (/(^|[\s,])br(;|[\s,]|$)/.test(s)) return "br";
  if (/(^|[\s,])gzip(;|[\s,]|$)/.test(s)) return "gzip";
  return "";
}

export function comprimir(buf, codificacao) {
  if (codificacao === "br") {
    return brotliCompressSync(buf, {
      params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 },
    });
  }
  return gzipSync(buf, { level: 6 });
}

// Comprime resposta JSON. Substitui o `res.json` so' quando compensa: acima de
// 1 KB, sem `Content-Encoding` ja' posto, e nunca em respostas de erro curtas.
// O `Vary` e' obrigatorio para caches (CDN/browser) nao servirem a versao sem
// compressao a quem aceita compressao (e vice-versa).
export function comprimirJson() {
  return (req, res, next) => {
    // O Vary avisa caches (CDN/browser) de que a resposta varia com o
    // `Accept-Encoding`, mesmo quando esta saida vai sem compressao.
    res.setHeader("Vary", "Accept-Encoding");
    if (req.method === "HEAD") return next();
    const codificacao = escolherCodificacao(req.headers["accept-encoding"]);
    if (!codificacao) return next();
    const jsonOriginal = res.json.bind(res);
    res.json = (corpo) => {
      if (!codificacao || res.headersSent || res.getHeader("Content-Encoding")) {
        return jsonOriginal(corpo);
      }
      let texto;
      try {
        texto = JSON.stringify(corpo);
      } catch {
        return jsonOriginal(corpo);
      }
      const buf = Buffer.from(texto, "utf8");
      if (buf.length < MIN_BYTES) return jsonOriginal(corpo);
      let comprimido;
      try {
        comprimido = comprimir(buf, codificacao);
      } catch {
        return jsonOriginal(corpo);
      }
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Encoding", codificacao);
      res.setHeader("Content-Length", String(comprimido.length));
      return res.end(comprimido);
    };
    next();
  };
}

// Cache em memoria dos ficheiros comprimidos: caminho -> { mtimeMs, size, br, gzip }.
// O `mtimeMs` no registo invalida a entrada se o build mudar sem reiniciar.
const cacheEstatico = new Map();
const MAX_CACHE = 80;

function comprimidoDoFicheiro(caminho, info, codificacao) {
  const guardado = cacheEstatico.get(caminho);
  if (guardado && guardado.mtimeMs === info.mtimeMs && guardado.size === info.size) {
    if (guardado[codificacao]) return guardado[codificacao];
    // Gera a outra codificacao a partir do mesmo registo.
    const original = readFileSync(caminho);
    guardado[codificacao] = comprimir(original, codificacao);
    return guardado[codificacao];
  }
  const original = readFileSync(caminho);
  const registo = {
    mtimeMs: info.mtimeMs,
    size: info.size,
    br: codificacao === "br" ? comprimir(original, "br") : null,
    gzip: codificacao === "gzip" ? comprimir(original, "gzip") : null,
  };
  cacheEstatico.delete(caminho);
  cacheEstatico.set(caminho, registo);
  while (cacheEstatico.size > MAX_CACHE) {
    cacheEstatico.delete(cacheEstatico.keys().next().value);
  }
  return registo[codificacao];
}

// Middleware para `web/dist`: serve a versao comprimida dos ficheiros de texto
// grandes (JS/CSS/HTML/JSON/SVG), com `Content-Length` e cache. Se o pedido
// nao aceitar compressao ou o ficheiro nao compensar, passa ao `express.static`.
// Tambem poe `Cache-Control: immutable` nos assets com hash em `/assets/`
// (o nome muda a cada build, por isso nunca ficam presos a uma versao antiga).
export function estaticosComprimidos(dist) {
  const raiz = resolve(dist);
  return (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    let caminhoRel;
    try {
      caminhoRel = decodeURIComponent(req.path);
    } catch {
      return next();
    }
    if (caminhoRel.includes("\0")) return next();
    const tipo = tipoComprimivel(caminhoRel);
    const eAsset = caminhoRel.startsWith("/assets/");
    if (!tipo) {
      if (eAsset) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return next();
    }
    const caminho = resolve(raiz, "." + caminhoRel);
    const rel = relative(raiz, caminho);
    if (!rel || rel.startsWith("..") || rel.includes(sep + "..")) return next();
    let info;
    try {
      info = statSync(caminho);
    } catch {
      return next();
    }
    if (!info.isFile() || info.size < MIN_BYTES) return next();

    const codificacao = escolherCodificacao(req.headers["accept-encoding"]);
    res.setHeader("Vary", "Accept-Encoding");
    if (!codificacao) {
      // Sem compressao: o express.static serve o ficheiro, mas com cache.
      if (eAsset) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return next();
    }

    let comprimido;
    try {
      comprimido = comprimidoDoFicheiro(caminho, info, codificacao);
    } catch {
      return next();
    }
    if (!comprimido) return next();

    res.setHeader("Content-Type", tipo);
    res.setHeader("Content-Encoding", codificacao);
    res.setHeader("Content-Length", String(comprimido.length));
    res.setHeader(
      "Cache-Control",
      caminhoRel === "/index.html" || caminhoRel.endsWith(".html")
        ? "no-cache, no-store, must-revalidate"
        : eAsset
          ? "public, max-age=31536000, immutable"
          : "public, max-age=3600"
    );
    if (req.method === "HEAD") return res.end();
    return res.end(comprimido);
  };
}

// Exportado para testes: ida e volta das duas codificacoes.
export function __descomprimir(buf, codificacao) {
  return codificacao === "br" ? brotliDecompressSync(buf) : gunzipSync(buf);
}
