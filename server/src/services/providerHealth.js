// Health-check dos providers: testa 1x/dia cada provider de filmes/series e de
// anime com um titulo conhecido, e sinaliza os que estao mortos (DNS, timeout,
// 4xx/5xx ou pagina de erro), os que enchem o ecra de anuncios e os que sao
// demasiado lentos, para o frontend mostrar sem depender de tentar um titulo a
// serio. Resultado guardado em cache em disco (sobrevive a reinicios) e em
// memoria; o check corre em background, sem bloquear pedidos.
import { PROVIDERS, ANIME_PROVIDERS, PROVIDER_MOVIESAPI } from "./providers.js";
import { extrairMegaPlayNativo } from "./megaplayNativo.js";
import { extrairVidlinkNativo } from "./vidlinkNativo.js";
import { extrairCinejoyNativo } from "./cinejoyNativo.js";
import { cacheGet, cacheSet } from "./cache.js";
import { log } from "./log.js";

// Titulos de teste: populares e presentes em todos os providers.
const TEST_MOVIE = 550; // Fight Club
const TEST_ANIME = 21; // One Piece (mesmo id no MAL e no AniList)

const TIMEOUT_MS = 8000;
const TTL_MS = 6 * 60 * 60 * 1000; // 1x de cada 6h (providers morrem/volatilizam-se no dia)
// A chave leva a versao 3: a 2 nao tinha o estado dos providers novos
// (VidRift/VixSrc) nem do MoviesAPI, e ficava 6h a mostrar a lista antiga.
// Mudar a chave forca um check novo depois da actualizacao, sem esperar 6h.
const CACHE_KEY = "provider-health-3";
// Providers que demoram mais que isto a responder sao marcados como "lentos"
// (ok=false) — não porque estejam mortos, mas porque degradam a experiência.
// Medidos: o MegaEmbed dava ~2.3s vs ~0.2s dos restantes.
const SLOW_MS = 2500;

// Marcadores fortes de pagina de erro (ignoram-se "not found"/"404" soltos:
// muitos sites tem isso no JS para mostrar fora de iframe).
const DEAD_HINTS = [
  "media unavailable",
  "title not found",
  "video not found",
  "movie not found",
  "episode not found",
  "no longer available",
  "the content you are looking for",
  "this video is not available",
  // O VidAPI (2026-11-07) devolvia HTTP 200 com esta pagina para TODOS os
  // titulos, incluindo os exemplos do proprio site. Tem de ser o texto exacto
  // (com o travessao): "page not found" solto aparece no JavaScript de players
  // que funcionam.
  "404 — page not found",
];

// Redes de anuncios / scripts de popunder que aparecem no HTML do player. Um
// provider que os traz e' pior que nao ter provider: enche o ecra de anuncios.
// Medido a 2026-10-04: o megavid.buzz trazia "teniacites" + "histats"; o
// vidnest.fun e o vidapi.xyz nao traziam nenhum.
//
// De proposito NAO entram ferramentas de analise (googletagmanager,
// google-analytics, etc.): aparecem em players perfeitamente decentes e nao
// dizem nada sobre anuncios. Exige-se 2 marcadores DISTINTOS para marcar como
// nao-ok, para nao cair em falsos positivos.
const AD_MARKERS = [
  "teniacites",
  "histats",
  "adsbygoogle",
  "doubleclick.net",
  "googlesyndication.com/pagead",
  "onclickpopunder",
  "propellerads",
  "adsterra",
  "popcash",
  "exoclick",
  "adcash",
  "mgid.com",
  "taboola",
  "outbrain",
  "trafficjunky",
  "juicyads",
];
const AD_MIN_HITS = 2;

let memory = null; // { at, providers: [...] } com o ultimo resultado
let checking = null; // Promise do check em curso

// Alguns providers exigem um header Referer para responder com o player em vez
// de uma pagina de erro: o megaplay.buzz devolve "Error - MegaPlay" sem ele
// (medido a 2026-10-04). Nao validam o valor, so exigem que exista — e um iframe
// envia sempre, por isso na app funciona. Aqui mandamos a raiz do proprio site,
// que e o que o browser faria ao navegar para la.
function refererFor(url) {
  try {
    return new URL(url).origin + "/";
  } catch {
    return undefined;
  }
}

// Procura na pagina um marcador de erro que o status HTTP nao denuncia (ha'
// providers que devolvem 200 com a pagina de erro dentro). Exportada para o
// teste poder passar HTML real, sem fazer pedidos de rede.
export function motivoDePaginaMorta(text) {
  const low = String(text || "").toLowerCase();
  return DEAD_HINTS.find((hint) => low.includes(hint)) || null;
}

// Hostname exato de um URL (sem regex sobre o URL inteiro, que aceitaria
// `embed.vidrift.net.exemplo.pt` ou `exemplo.pt/embed.vidrift.net`).
function hostDe(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

// Resposta HTTP de erro (>= 400). Devolve null quando o status nao e' erro.
// A unica excecao e' o 403 do proprio VidRift a dizer que so' funciona em
// iframe — e so' no dominio EXATO `embed.vidrift.net`; qualquer outro 403
// continua a marcar o provider como morto. Exportada para o teste poder
// chamar sem rede.
export function resultadoDeErroHttp(url, status, text, ms) {
  if (!(status >= 400)) return null;
  if (
    status === 403 &&
    hostDe(url) === "embed.vidrift.net" &&
    /embed this page in an iframe/i.test(String(text || ""))
  ) {
    return { ok: true, status, error: "só funciona em iframe", ms };
  }
  return { ok: false, status, error: `HTTP ${status}`, ms };
}

// Testa um URL: devolve ok=false + motivo se falhar, vier com anuncios ou for
// demasiado lento, true se responder bem (rapido e limpo).
async function probe(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
        "accept-language": "pt-PT,pt;q=0.9,en;q=0.8",
        referer: refererFor(url),
      },
    });
    const ms = Date.now() - t0;
    const text = await res.text();
    // O VidRift recusa pedidos que nao sejam um iframe com 403 "Embed this page
    // in an iframe." (e' o proprio funcionamento dele; no browser toca). Nao e'
    // fonte morta — mas so' no dominio exato `embed.vidrift.net`; outro 403
    // qualquer continua a marcar como morto (ver `resultadoDeErroHttp`).
    const erroHttp = resultadoDeErroHttp(url, res.status, text, ms);
    if (erroHttp) return erroHttp;
    const motivo = motivoDePaginaMorta(text);
    if (motivo) return { ok: false, status: res.status, error: motivo, ms };
    const low = text.toLowerCase();
    const ads = AD_MARKERS.filter((m) => low.includes(m));
    if (ads.length >= AD_MIN_HITS) {
      return { ok: false, status: res.status, error: `anuncios (${ads.join(", ")})`, ms };
    }
    if (ms > SLOW_MS) return { ok: false, status: res.status, error: `lento (${ms}ms)`, ms };
    return { ok: true, status: res.status, ms };
  } catch (e) {
    const err = e.cause?.code === "UND_ERR_ABORTED" ? "timeout" : e.cause?.code || e.message;
    // O vidcore.org tem o certificado SSL quebrado (UNABLE_TO_VERIFY_LEAF_SIGNATURE)
    // mas ainda serve o player e o video passa (verificado no browser e no
    // adblock.cjs). Ignora-se esse erro especifico para nao marcar como morto
    // um provider que funciona — o stream resolve-se por JS (SPA) e o auto-fallback
    // de 15 s cobre falhas.
    if (err === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" && url.includes("vidcore")) {
      return { ok: true, ms: Date.now() - t0, error: "certificado (ignorado)" };
    }
    return {
      ok: false,
      ms: Date.now() - t0,
      error: err,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sonda de uma fonte NATIVA (MegaPlay nativo).
 *
 * **A pagina do player responder 200 nao prova que o nativo funciona.** Sao duas
 * coisas independentes, e o `probe()` de cima so vê a primeira:
 *
 *   - o nativo pode falhar a desencriptar o `enc` (chave/IV trocados, `enc`
 *     corrompido) com a pagina perfeitamente saudavel — o health-check dizia
 *     "ok" e o episodio nao dava;
 *   - o inverso tambem: a pagina pode responder 200 com um player que ja nao
 *     funciona, enquanto o `getSources` continua a devolver video em claro.
 *
 * Por isso o nativo e' sondado pelo **mesmo caminho que o player usa**: a pagina
 * -> `data-id` -> `getSources` -> desencriptar o `enc` e confirmar que sai JSON
 * com `file`. E' `extrairMegaPlayNativo` que faz isso, o mesmo que a rota
 * `/api/anime/megaplay` chama. Se um dia o health-check disser "ok" e o nativo
 * falhar, o culpado e' este codigo ter deixado de usar a funcao do player.
 *
 * A pagina e' sondada primeiro para dar um motivo legivel (HTTP 500, timeout,
 * anuncios) em vez do generico "nao deu".
 */
async function probeNativo(url) {
  const pagina = await probe(url);
  if (!pagina.ok) {
    return { ...pagina, error: `${pagina.error} (a pagina do player)` };
  }
  const t0 = Date.now();
  let dados = null;
  try {
    dados = await extrairMegaPlayNativo({ embedUrl: url, audio: "sub" });
  } catch (e) {
    // `extrairMegaPlayNativo` ja nao lanca (devolve `{ ok: false, codigo, detalhe }`
    // e regista), mas se um dia lancar, o health-check nao pode rebentar por isso.
    log.warn("provider:health", `extracao nativa lancou: ${e.message}`);
  }
  const ms = Date.now() - t0;
  if (!dados || !dados.m3u8) {
    return {
      ok: false,
      status: pagina.status,
      // O `enc` veio, mas nao desencriptou. Ou nao ha `enc`. Ou o `data-id` da
      // pagina ja nao resolve. Sao falhas diferentes com o mesmo sintoma para
      // quem ve, e todas valem o mesmo: o nativo nao está a dar. O `detalhe`
      // (quando existe) e' mais preciso do que esta frase.
      error: dados?.detalhe || "o getSources não devolveu vídeo em claro",
      ms,
    };
  }
  return { ok: true, status: pagina.status, ms, nativo: true };
}

// Sonda do nativo de FILMES/SERIES (Cinejoy, com VidLink como alternativa).
// Mesma ideia do `probeNativo`:
// a pagina do player responder 200 nao prova que a extracao funciona, e e' a
// extracao que o utilizador ve. Aqui nao ha' pagina para sondar primeiro — o
// que se testa e' o caminho completo (enc-dec -> VidLink -> fonte), com o
// mesmo titulo de teste do resto do health-check.
async function probeNativoFilme(url) {
  // **A pagina manda, nao a extracao.** Esta fonte tem duas vidas: o player
  // nativo (que pode estar bloqueado pelo CDN) e o iframe da mesma pagina (que
  // continua a funcionar). Marcar a fonte como morta por a extracao falhar
  // fazia o frontend saltar a entrada INTEIRA — e o iframe que funcionava
  // desaparecia com ela.
  const pagina = await probe(url);
  if (!pagina.ok) {
    return { ...pagina, error: `${pagina.error} (a pagina do player)` };
  }

  const t0 = Date.now();
  let r = null;
  try {
    // Mesma ordem da rota: Cinejoy primeiro, VidLink como segunda tentativa.
    r = await extrairCinejoyNativo({ type: "movie", tmdb: TEST_MOVIE });
    // Prazo esgotado nao e' fonte morta: nao vale a pena somar o VidLink (e os
    // timeouts dele) a um check que ja' demorou 12 s.
    if (!r.ok && r.codigo !== "tempo") {
      r = await extrairVidlinkNativo({ type: "movie", tmdb: TEST_MOVIE });
    }
  } catch (e) {
    log.warn("provider:health", `extracao nativa (filme) lancou: ${e.message}`);
  }
  const ms = Date.now() - t0;
  if (!r || !r.ok) {
    // Viva (o iframe da'), mas o nativo nao: o `error` viaja para a interface
    // como nota, sem tirar a fonte da lista.
    return {
      ok: true,
      status: pagina.status,
      error: `nativo indisponivel: ${r?.detalhe || "sem video"}`,
      ms,
      nativo: true,
    };
  }
  return { ok: true, status: pagina.status, ms, nativo: true };
}

function runCheck() {
  const tests = [
    // O MoviesAPI vive fora de `PROVIDERS` (entra no fim do seletor em
    // `buildEmbedSources`), mas tambem tem de ser testado: sem isto ficava
    // sempre sem estado e nunca levava a etiqueta "em baixo".
    ...[...PROVIDERS, PROVIDER_MOVIESAPI].filter((p) => p.movie).map((p) => ({
      id: p.id,
      name: p.name,
      type: "movie",
      // As fontes nativas de filmes/series tem sonda propria (a pagina responder
      // 200 nao diz que a extracao funciona — ver `probeNativoFilme`).
      native: !!p.native,
      url: p.movie.replace("{tmdb}", String(TEST_MOVIE)),
    })),
    ...ANIME_PROVIDERS.map((p) => ({
      id: p.id,
      name: p.name,
      type: "anime",
      // O que separa as DUAS entradas do MegaPlay: uma vai num `<iframe>`, a
      // outra pelo nosso player. Health-check diferente para cada uma, porque
      // podem estar vivas uma e morta a outra.
      native: !!p.native,
      url: p.url
        .replace("{mal}", String(TEST_ANIME))
        .replace("{anilist}", String(TEST_ANIME))
        .replace("{ep}", "1")
        .replace("{audio}", "sub"),
    })),
  ];
  return Promise.all(
    tests.map(async (t) => {
      // O `native` decide o probe: o nativo vai pelo `getSources` (ver
      // `probeNativo`), o iframe pela pagina. Sao entradas SEPARADAS na lista e
      // com o MESMO URL, por isso sem isto as duas recebiam o resultado uma da
      // outra — e uma delas ficava "ok" sem nunca ter sido testada a sério.
      const r = !t.native
        ? await probe(t.url)
        : t.type === "anime"
          ? await probeNativo(t.url)
          : await probeNativoFilme(t.url);
      if (!r.ok) {
        log.warn("provider", `${t.name} (${t.id}) falhou`, {
          status: r.status,
          error: r.error,
          url: t.url,
          nativo: !!t.native,
        });
      }
      return {
        id: t.id,
        name: t.name,
        type: t.type,
        // O `id` e' o que o frontend usa para montar o `deadIds` (ver
        // `useProviderHealth.js`), por isso tem de ser o da entrada e nao o de
        // outra com o mesmo URL. `native` viaja para a interface poder dizer
        // "o nativo falhou" em vez de "esta fonte nao funciona".
        native: !!t.native,
        ok: r.ok,
        status: r.status,
        error: r.error,
        ms: r.ms,
      };
    })
  );
}

// Força o health-check agora (usado pelo botão "Rever agora" no frontend).
export async function refreshProviderHealth() {
  memory = null;
  checking = null;
  const providers = await runCheck();
  memory = { at: Date.now(), providers };
  cacheSet(CACHE_KEY, memory);
  const ok = providers.filter((p) => p.ok).length;
  const fail = providers.length - ok;
  log.info("provider:health", "check concluido", { ok, fail });
  return { providers, stale: false };
}

// Devolve o estado dos providers. Se a cache/memoria estiver velha, dispara o
// check em background e devolve o ultimo conhecido (ou null enquanto corre).
export function getProviderHealth() {
  const fresh = (entry) => entry && Date.now() - entry.at < TTL_MS;

  if (fresh(memory)) return { providers: memory.providers, stale: false };
  if (!memory) {
    const disk = cacheGet(CACHE_KEY);
    if (fresh(disk)) {
      memory = disk;
      return { providers: memory.providers, stale: false };
    }
  }

  if (!checking) {
    log.info("provider:health", "a verificar providers (background)");
    checking = runCheck()
      .then((providers) => {
        memory = { at: Date.now(), providers };
        cacheSet(CACHE_KEY, memory);
        const ok = providers.filter((p) => p.ok).length;
        const fail = providers.length - ok;
        log.info("provider:health", "check concluido", { ok, fail });
      })
      .catch(() => {})
      .finally(() => {
        checking = null;
      });
  }

  const known = memory || cacheGet(CACHE_KEY);
  return {
    providers: known ? known.providers : null,
    stale: true,
    checking: true,
  };
}
