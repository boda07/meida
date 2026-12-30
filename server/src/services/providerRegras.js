// Regras puras para decidir se a pagina de um player esta' viva ou morta.
//
// Sem dependencias do servidor (nem config, nem cache, nem dotenv): a sonda
// agendada no GitHub Actions importa este modulo diretamente, sem instalar o
// `server/` nem arrancar o backend.
//
// Marcadores fortes de pagina de erro (ignoram-se "not found"/"404" soltos:
// muitos sites tem isso no JS para mostrar fora de iframe).
export const DEAD_HINTS = [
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
export const AD_MARKERS = [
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
export const AD_MIN_HITS = 2;

// Procura na pagina um marcador de erro que o status HTTP nao denuncia (ha'
// providers que devolvem 200 com a pagina de erro dentro). Exportada para o
// teste poder passar HTML real, sem fazer pedidos de rede.
export function motivoDePaginaMorta(text) {
  const low = String(text || "").toLowerCase();
  return DEAD_HINTS.find((hint) => low.includes(hint)) || null;
}

// Marcadores de paginas anti-bot/WAF (Cloudflare e afins). Um runner do GitHub
// Actions (IP de datacenter) apanha estas paginas em players que funcionam num
// browser normal; nao sao prova de que o provider morreu.
export const WAF_HINTS = [
  "just a moment...",
  "attention required! | cloudflare",
  "enable javascript and cookies to continue",
  "checking your browser before accessing",
  "verify you are human",
  "sorry, you have been blocked",
  "error code: 1020",
  "cf-browser-verification",
  "__cf_chl",
  "cf-chl-",
];

// Devolve a razao (texto curto) quando a resposta parece um desafio/bloqueio de
// WAF, ou null. `headers` pode ser um Headers ou um objeto simples.
export function bloqueioWaf(status, text, headers) {
  if (status !== 403 && status !== 429 && status !== 503) return null;
  const cf =
    typeof headers?.get === "function" ? headers.get("cf-mitigated") : headers?.["cf-mitigated"];
  if (typeof cf === "string" && /challenge/i.test(cf)) return "desafio Cloudflare";
  const low = String(text || "").toLowerCase();
  const hint = WAF_HINTS.find((h) => low.includes(h));
  return hint ? `pagina anti-bot (${hint})` : null;
}

// Hostname exato de um URL (sem regex sobre o URL inteiro, que aceitaria
// `embed.vidrift.net.exemplo.pt` ou `exemplo.pt/embed.vidrift.net`).
export function hostDe(url) {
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

// Veredito de saude sem a parte do tempo (a sonda agendada compara o estado,
// nao a latencia do runner). `status` pode ser null quando houve erro de rede.
export function classificarPaginaPlayer(url, status, text) {
  if (typeof status !== "number") {
    return { ok: false, motivo: "sem resposta" };
  }
  const erroHttp = resultadoDeErroHttp(url, status, text, 0);
  if (erroHttp) {
    return { ok: erroHttp.ok, motivo: erroHttp.ok ? null : erroHttp.error };
  }
  const motivo = motivoDePaginaMorta(text);
  if (motivo) return { ok: false, motivo };
  const low = String(text || "").toLowerCase();
  const ads = AD_MARKERS.filter((m) => low.includes(m));
  if (ads.length >= AD_MIN_HITS) {
    return { ok: false, motivo: `anuncios (${ads.join(", ")})` };
  }
  return { ok: true, motivo: null };
}

// Veredito da reproducao REAL de um player (medida no Electron escondido com
// o adblock da app, dentro de um iframe como na app). Uma pagina responder 200
// nao prova que toca: o VidAPI dava 200 com uma pagina de erro, o VidRift so'
// responde dentro de um iframe, o vidnest.fun redirecciona para vidnest.org e o
// site expulsa para about:blank quem tem DevTools ligado. Por isso a sonda exige
// que o <video> tenha duracao de um titulo a serio (>= 60 s: publicidade ou
// preview curta nao conta), chegue a readyState 4 e o tempo avance pelo menos
// 1 s durante a medicao.
export const REPRODUCAO_MIN_DURACAO_S = 60;
export const REPRODUCAO_MIN_AVANCO_S = 1;

// `medicao` = { erro, duracaoS, prontoMax, avancouS, pausado }. Devolve
// { ok, motivo } como `classificarPaginaPlayer`.
export function vereditoReproducao(medicao) {
  const m = medicao || {};
  if (m.erro) return { ok: false, motivo: String(m.erro) };
  const duracao = Number(m.duracaoS);
  if (!Number.isFinite(duracao) || duracao < REPRODUCAO_MIN_DURACAO_S) {
    const quanto = Number.isFinite(duracao) && duracao > 0 ? `${Math.round(duracao)}s` : "sem duracao";
    return { ok: false, motivo: `video curto ou sem duracao (${quanto})` };
  }
  const pronto = Number(m.prontoMax);
  if (!(pronto >= 4)) {
    const quanto = Number.isFinite(pronto) ? Math.round(pronto) : 0;
    return { ok: false, motivo: `readyState ${quanto} (nao chegou a 4)` };
  }
  const avancou = Number(m.avancouS);
  if (!Number.isFinite(avancou) || avancou < REPRODUCAO_MIN_AVANCO_S) {
    const quanto = Number.isFinite(avancou) ? `${avancou.toFixed(1)}s` : "sem medicao";
    return { ok: false, motivo: `o tempo nao avancou (${quanto})` };
  }
  if (m.pausado) return { ok: false, motivo: "o video ficou em pausa" };
  return { ok: true, motivo: null };
}
