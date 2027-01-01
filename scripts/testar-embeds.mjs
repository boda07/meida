// Melhorias nos embeds (fontes de video): novos providers, ordem das fontes
// vivas/mortas e fonte ativa certa no seletor.
//
// O que se guarda aqui:
//   1. VidRift e VixSrc entram como fontes de filmes/series (e o VidRift
//      tambem em anime, com sub/dub). Ambos foram medidos no Edge headless a
//      2026-12-18 com video a tocar (720p/1080p, duracao certa).
//   2. As fontes mortas ficam no fim da lista do seletor, e a fonte inicial
//      salta as mortas (mesmo quando a guardada nas Definicoes morreu).
//   3. O seletor marca a fonte que o Player esta mesmo a usar (`active`), que
//      e' sincronizada pelo Player tambem no auto-fallback (`onFonteAtiva`).
//   4. O health-check cobre o MoviesAPI, aceita o 403 do VidRift (que e' o
//      player a exigir iframe) e usa a cache v3 para nao mostrar a lista velha.
//   5. Com o autoplay desligado, o VidRift recebe `autoplay=0` (o valor que
//      ele conhece; `false` era ignorado e tocava sozinho).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PROVIDERS,
  ANIME_PROVIDERS,
  PROVIDER_MOVIESAPI,
  buildEmbedSources,
  buildAnimeEmbedSources,
} from "../server/src/services/providers.js";
import { ordenarFontes, fonteAtivaInicial } from "../web/src/lib/fontes.js";
import { resultadoDeErroHttp } from "../server/src/services/providerHealth.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const HEALTH = ler("server/src/services/providerHealth.js");
const REGRAS = ler("server/src/services/providerRegras.js");
const SELECTOR = ler("web/src/components/SourceSelector.jsx");
const PLAYER = ler("web/src/components/Player.jsx");
const DETAILS = ler("web/src/pages/Details.jsx");
const PROVIDERS_SRC = ler("server/src/services/providers.js");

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
function igual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

console.log("");
console.log("  1) VidRift e VixSrc entram nos providers de filmes/series");
{
  const filme = buildEmbedSources({ type: "movie", tmdb: "550" });
  const serie = buildEmbedSources({ type: "tv", tmdb: "1399", season: 1, episode: 1 });
  const porId = (lista, id) => lista.find((e) => e.provider === id);
  const vr = porId(filme, "vidrift");
  const vx = porId(filme, "vixsrc");
  ok_("o filme tem VidRift", !!vr, filme.map((e) => e.provider).join(", "));
  ok_("o filme tem VixSrc", !!vx);
  ok_(
    "o VidRift do filme pede legendas em portugues",
    vr?.embedUrl === "https://embed.vidrift.net/embed/movie/550?sub=pt",
    vr?.embedUrl
  );
  ok_(
    "o VixSrc do filme usa o id do TMDB e o acento da app",
    vx?.embedUrl.startsWith("https://vixsrc.to/movie/550?primaryColor=c90303"),
    vx?.embedUrl
  );
  const vrTV = porId(serie, "vidrift");
  const vxTV = porId(serie, "vixsrc");
  ok_(
    "a serie passa temporada e episodio aos dois",
    vrTV?.embedUrl === "https://embed.vidrift.net/embed/tv/1399/1/1?sub=pt" &&
      vxTV?.embedUrl.startsWith("https://vixsrc.to/tv/1399/1/1?primaryColor=c90303"),
    JSON.stringify([vrTV?.embedUrl, vxTV?.embedUrl])
  );
  ok_("os dois aparecem antes das fontes mortas e do MoviesAPI",
    filme.findIndex((e) => e.provider === "vidrift") < filme.findIndex((e) => e.provider === "vidlove") &&
      filme.findIndex((e) => e.provider === "vixsrc") < filme.findIndex((e) => e.provider === "vidapi") &&
      filme.at(-1)?.provider === "moviesapi",
    filme.map((e) => e.provider).join(", "));
  ok_("os ids continuam unicos", new Set(filme.map((e) => e.provider)).size === filme.length);
  ok_("o MoviesAPI continua exportado para o health-check",
    PROVIDER_MOVIESAPI?.id === "moviesapi" && !PROVIDERS.some((p) => p.id === "moviesapi"));
}

console.log("");
console.log("  2) VidRift em anime: sub e dub");
{
  const sub = buildAnimeEmbedSources({ mal: 21, anilist: 21, episode: 1, audio: "sub" });
  const dub = buildAnimeEmbedSources({ mal: 21, anilist: 21, episode: 1, audio: "dub" });
  const s = sub.find((e) => e.provider === "vidrift-anime");
  const d = dub.find((e) => e.provider === "vidrift-anime");
  ok_("existe a entrada de anime", !!s && ANIME_PROVIDERS.some((p) => p.id === "vidrift-anime"));
  ok_("em sub nao leva dub=1", s?.embedUrl === "https://embed.vidrift.net/embed/anilist/21/1?sub=pt", s?.embedUrl);
  ok_("em dub leva dub=1", d?.embedUrl === "https://embed.vidrift.net/embed/anilist/21/1?sub=pt&dub=1", d?.embedUrl);
  ok_("nao e' nativa (e' iframe)", s && !s.native);
  ok_("o MegaPlay nativo continua primeiro",
    sub[0]?.provider === "megaplay-anime-nativo" && sub[0]?.native === true,
    sub.map((e) => e.provider).join(", "));
  ok_("o VidNest de anime continua na lista", sub.some((e) => e.provider === "vidnest-anime"));
}

console.log("");
console.log("  3) fontes vivas primeiro, mortas no fim");
{
  const lista = [
    { provider: "a", name: "A" },
    { provider: "morta1", name: "Morta 1" },
    { provider: "b", name: "B" },
    { provider: "morta2", name: "Morta 2" },
  ];
  const dead = new Set(["morta1", "morta2"]);
  const ord = ordenarFontes(lista, dead);
  ok_("mantem a ordem das vivas e poe as mortas no fim",
    igual(ord.map((e) => e.provider), ["a", "b", "morta1", "morta2"]),
    JSON.stringify(ord.map((e) => e.provider)));
  ok_("sem mortas fica igual", igual(ordenarFontes(lista, null).map((e) => e.provider), ["a", "morta1", "b", "morta2"]));
  ok_("listas vazias nao rebentam", igual(ordenarFontes(null, dead), []));

  ok_("a fonte guardada viva ganha", fonteAtivaInicial(lista, { savedSource: "b", deadIds: dead })?.provider === "b");
  ok_("fonte guardada morta cai na primeira viva",
    fonteAtivaInicial(lista, { savedSource: "morta1", deadIds: dead })?.provider === "a");
  ok_("sem guardada usa a primeira viva",
    fonteAtivaInicial(lista, { deadIds: dead })?.provider === "a");
  ok_("todas mortas devolve a primeira na mesma",
    fonteAtivaInicial(lista, { deadIds: new Set(["a", "morta1", "b", "morta2"]) })?.provider === "a");
  ok_("lista vazia devolve null", fonteAtivaInicial([], { deadIds: dead }) === null);

  ok_("o SourceSelector usa a ordem e a fonte inicial vivas",
    /ordenarFontes\(embeds, deadIds\)/.test(SELECTOR) &&
      /fonteAtivaInicial\(embeds, \{ savedSource, deadIds \}\)/.test(SELECTOR) &&
      /\{ordenadas\.map\(\(e\) =>/.test(SELECTOR));
  ok_("e marca a fonte ativa recebida do player",
    /active && embeds\?\.some\(\(e\) => e\.provider === active\.provider\)/.test(SELECTOR) &&
      /aria-pressed=\{isActive\}/.test(SELECTOR) &&
      /type="button"/.test(SELECTOR));
}

console.log("");
console.log("  4) a fonte marcada acompanha o Player");
{
  ok_("o seletor dentro do menu recebe a fonte ativa",
    /<MenuReproducao[\s\S]*?<SourceSelector[\s\S]*?active=\{active\}/.test(DETAILS));
  ok_("o Player partilhado avisa quando a fonte ativa muda",
    (DETAILS.match(/onFonteAtiva=\{setActiveFonte\}/g) || []).length === 1);
  ok_("o Player aceita onFonteAtiva e chama-o quando active muda",
    /onFonteAtiva,/.test(PLAYER) && /if \(active\) onFonteAtiva\?\.\(active\)/.test(PLAYER) &&
      /\[active, onFonteAtiva\]/.test(PLAYER));
  ok_("e nao grava a troca automatica como escolha manual",
    !/setFonteManual/.test(PLAYER));
  ok_("o Player continua a receber onEscolherFonte para a escolha manual",
    /onEscolherFonte=\{escolherFonte\}/.test(DETAILS));
}

console.log("");
console.log("  5) health-check: MoviesAPI, 403 do VidRift e cache v5");
{
  ok_("importa o MoviesAPI", /import \{[^}]*PROVIDER_MOVIESAPI[^}]*\} from "\.\/providers\.js"/.test(HEALTH));
  ok_("testa o MoviesAPI junto dos outros de filme",
    /\[\.\.\.PROVIDERS, PROVIDER_MOVIESAPI\]\.filter\(\(p\) => p\.movie\)/.test(HEALTH));
  ok_("a cache e' a versao 5", /const CACHE_KEY = "provider-health-5";/.test(HEALTH));
  ok_("e ja' nao e' a 4", !/provider-health-4/.test(HEALTH));
  ok_(
    "o probe usa a decisao pura do erro HTTP",
    /resultadoDeErroHttp\(url, res\.status, text, ms\)/.test(HEALTH)
  );
  ok_(
    "o 403 do VidRift no dominio exato conta como vivo",
    igual(
      resultadoDeErroHttp(
        "https://embed.vidrift.net/embed/movie/550",
        403,
        "Embed this page in an iframe.",
        90
      ),
      { ok: true, status: 403, error: "só funciona em iframe", ms: 90 }
    )
  );
  ok_(
    "um 403 qualquer continua a marcar como morto",
    igual(
      resultadoDeErroHttp("https://exemplo.pt/embed/movie/550", 403, "Embed this page in an iframe.", 120),
      { ok: false, status: 403, error: "HTTP 403", ms: 120 }
    ),
    JSON.stringify(resultadoDeErroHttp("https://exemplo.pt/embed/movie/550", 403, "Embed this page in an iframe.", 120))
  );
  for (const url of [
    "https://embed.vidrift.net.exemplo.pt/embed/movie/550",
    "https://exemplo.pt/embed.vidrift.net/embed/movie/550",
    "https://vidrift.net/embed/movie/550",
    "https://sub.embed.vidrift.net/embed/movie/550",
    "https://embed.vidrift.net@exemplo.pt/embed/movie/550",
  ]) {
    ok_(
      "dominio parecido nao ganha a excecao: " + url,
      resultadoDeErroHttp(url, 403, "Embed this page in an iframe.", 50)?.ok === false,
      JSON.stringify(resultadoDeErroHttp(url, 403, "Embed this page in an iframe.", 50))
    );
  }
  ok_(
    "403 do VidRift sem a frase do iframe tambem fica morto",
    resultadoDeErroHttp("https://embed.vidrift.net/embed/movie/550", 403, "Forbidden", 50)?.ok === false
  );
  ok_(
    "outro erro do VidRift (404) tambem fica morto",
    resultadoDeErroHttp("https://embed.vidrift.net/embed/movie/550", 404, "Embed this page in an iframe.", 50)?.ok === false
  );
  ok_("status 200 nao e' erro HTTP", resultadoDeErroHttp("https://exemplo.pt/", 200, "", 10) === null);
  ok_(
    "a excecao exige o hostname exato, nao um regex no URL inteiro",
    /hostDe\(url\) === "embed\.vidrift\.net"/.test(REGRAS) &&
      !/embed\\\.vidrift\\\.net\/i\.test\(url\)/.test(REGRAS)
  );
}

console.log("");
console.log("  6) autoplay desligado no VidRift usa 0");
{
  ok_("applyPlaybackPrefs escolhe 0 para o VidRift",
    /\/embed\\\.vidrift\\\.net\/i\.test\(url\) \? "0" : "false"/.test(PLAYER));
  ok_("e substitui tambem valores 0/1 antigos",
    /\(autoplay\|autoPlay\)=\(true\|false\|0\|1\)/i.test(PLAYER));
}

console.log("");
console.log("  7) higiene");
{
  const novo = ler("web/src/lib/fontes.js");
  const todos = [PROVIDERS_SRC, HEALTH, SELECTOR, PLAYER, DETAILS, novo].join("\n");
  ok_("sem caracteres CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(todos));
  ok_("sem caractere de substituicao", !todos.includes("\uFFFD"));
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
