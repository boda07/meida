// A base do TMDB: configuracao, idiomas e a chamada HTTP.
//
// `tmdbFetch` e' o unico ponto que fala com a API. E' resiliente: cada resposta
// bem-sucedida fica em disco; se o TMDB falhar (rede, 5xx, chave invalida),
// serve a ultima resposta conhecida em vez de rebentar.
import { config, assertTmdbConfigured } from "../../config.js";
import { cacheGet, cacheSet } from "../cache.js";
import { netFetch } from "../net.js";
import { marcarBackend, medirArranqueBackend } from "../temposArranque.js";

const ROTAS_CATALOGO = new Map([
  ["/trending/all/week", "tendencias"],
  ["/movie/popular", "filmes-populares"],
  ["/tv/popular", "series-populares"],
  ["/movie/top_rated", "mais-bem-avaliados"],
]);

const { baseUrl, language, titleLanguage } = config.tmdb;

// Cache em memoria (5 min) + deduplicacao de pedidos iguais em voo.
//
// O disco so' entrava quando o TMDB FALHAVA: cada abertura da mesma ficha eram
// 4 idas a' rede (~275 ms medidos em 2026-12-26), mesmo repetindo o pedido um
// segundo depois. Agora a resposta fresca fica 5 min em memoria (LRU de 400
// entradas), e dois pedidos iguais ao mesmo tempo partilham uma so' ida ao
// TMDB. O disco continua a ser o backup quando a rede falha.
const TTL_MEMORIA_MS = 5 * 60_000;
const MAX_MEMORIA = 400;
const memoria = new Map();
const emVoo = new Map();

function lerMemoria(chave, agora) {
  const hit = memoria.get(chave);
  if (!hit) return undefined;
  if (hit.expira <= agora) {
    memoria.delete(chave);
    return undefined;
  }
  // Reinserir no fim: o Map fica por ordem de uso e o limite tira os primeiros.
  memoria.delete(chave);
  memoria.set(chave, hit);
  return hit.valor;
}

function guardarMemoria(chave, valor) {
  memoria.delete(chave);
  memoria.set(chave, { valor, expira: Date.now() + TTL_MEMORIA_MS });
  while (memoria.size > MAX_MEMORIA) {
    memoria.delete(memoria.keys().next().value);
  }
}

// So' para testes/diagnostico: esvazia a cache em memoria.
export function __limparCacheTmdb() {
  memoria.clear();
  emVoo.clear();
}

// Mapeia os codigos curtos das definicoes ("pt"/"en") para os do TMDB.
const LANG_MAP = { pt: "pt-PT", en: "en-US" };

function resolveLang(short, fallback) {
  // `?titleLang=a&titleLang=b` chega como array e `?titleLang[x]=1` como
  // objecto: a partir daqui so' passa string, senao o valor ia parar ao
  // `searchParams.set` como array/objecto (CodeQL: type confusion).
  const s = typeof short === "string" ? short.trim() : "";
  if (!s) return fallback;
  return LANG_MAP[s] || (s.includes("-") ? s : fallback);
}

// A partir das opcoes do pedido decide o idioma da sinopse e dos titulos.
function langsFrom(opts = {}) {
  return {
    overview: resolveLang(opts.overviewLang, language),
    title: resolveLang(opts.titleLang, titleLanguage),
  };
}

/**
 * Chamada generica ao TMDB. Usa o token v4 (Bearer) se existir, senao a chave v3.
 * `lang` permite forcar um idioma diferente do default (ex.: para titulos em ingles).
 */
export async function tmdbFetch(path, params = {}, lang = language) {
  assertTmdbConfigured();

  const url = new URL(baseUrl + path);
  url.searchParams.set("language", lang);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  }

  const headers = { accept: "application/json" };
  if (config.tmdb.accessToken) {
    headers.authorization = `Bearer ${config.tmdb.accessToken}`;
  } else {
    url.searchParams.set("api_key", config.tmdb.apiKey);
  }

  const chave = `${url.pathname}${url.search}`;
  const emCache = lerMemoria(chave, Date.now());
  if (emCache !== undefined) return emCache;
  if (emVoo.has(chave)) return emVoo.get(chave);

  const pedido = (async () => {
    const fila = medirArranqueBackend && ROTAS_CATALOGO.get(path);
    const inicio = fila ? performance.now() : 0;
    let status = 0;
    try {
      const res = await netFetch(url, { headers });
      status = res.status;
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`TMDB ${res.status} em ${path}: ${body.slice(0, 200)}`);
      }
      const json = await res.json();
      cacheSet(`tmdb:${chave}`, json);
      guardarMemoria(chave, json);
      return json;
    } catch (err) {
      const disk = cacheGet(`tmdb:${chave}`);
      if (disk) {
        guardarMemoria(chave, disk);
        return disk;
      }
      throw err;
    } finally {
      if (fila) marcarBackend("tmdb-pedido", { fila, status, duracao_ms: Math.round((performance.now() - inicio) * 10) / 10 });
      emVoo.delete(chave);
    }
  })();
  emVoo.set(chave, pedido);
  return pedido;
}

export { LANG_MAP, resolveLang, langsFrom };
