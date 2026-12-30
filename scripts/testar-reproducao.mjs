// Reproducao REAL dos players de filmes/series no Electron escondido com adblock.
//
// O que se guarda aqui:
//   1. O veredito puro (`vereditoReproducao`): exige duracao de titulo a serio
//      (>= 60 s), readyState 4, avanco >= 1 s e o video sem pausa.
//   2. Os alvos: filme 550 + serie 1399 S1E1 para cada provider nao nativo de
//      filmes/series, mais os leitores nativos: filme/serie (Cinejoy) e
//      MegaPlay nativo (anime 21, ep 1).
//   3. O motor Electron: janela escondida, adblock real, player num iframe como
//      na app, sem CDP/DevTools (o VidNest expulsa para about:blank quando os
//      detecta), leitura por `executeJavaScript`, play e medicao de
//      currentTime/readyState; perfil temporario por execucao, espera de 30 s
//      por um video com duracao de titulo e medicao so' depois de readyState 4
//      e a tocar.
//   4. A ligacao a sonda: corre depois dos players vivos, regista
//      `reproducao:<id>`, salta sem Electron e aceita `--sem-reproducao`;
//      desafio anti-bot fica saltado, nao morreu.
//   5. A causa tecnica nas falhas: URL/host do <video> sem query string, estado
//      HTTP/content-type, erro de rede e erro do proprio <video>.
//   6. A Action diaria instala a raiz (Electron) e corre em windows-latest.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  vereditoReproducao,
  REPRODUCAO_MIN_DURACAO_S,
  REPRODUCAO_MIN_AVANCO_S,
} from "../server/src/services/providerRegras.js";
import {
  alvosFilmesSeries,
  alvosNativos,
  alvosReproducao,
  detalheTecnico,
  falhaTransitoria,
} from "./reproducaoPlayers.mjs";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const ENGINE = ler("scripts/verificar-reproducao.cjs");
const PONTE = ler("scripts/reproducaoPlayers.mjs");
const CLI = ler("scripts/verificar-reproducao.mjs");
const SONDA = ler("scripts/sondar-externos.mjs");
const REGRAS = ler("server/src/services/providerRegras.js");
const VIDLINK = ler("server/src/services/vidlinkNativo.js");
const PLAY = ler("server/src/handlers/play.js");
const HEALTH = ler("server/src/services/providerHealth.js");
const WORKFLOW = ler(".github/workflows/sonda-externos.yml");
const PACOTE = JSON.parse(ler("package.json"));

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
console.log("  1) veredito puro: duracao, readyState 4, avanco e pausa");
{
  const bom = { duracaoS: 8348, prontoMax: 4, avancouS: 4.1, pausado: false, erro: null };
  ok_("um filme a tocar passa", vereditoReproducao(bom).ok === true, JSON.stringify(vereditoReproducao(bom)));
  ok_("e devolve motivo null", vereditoReproducao(bom).motivo === null);
  ok_(
    "os limites sao 60 s de duracao e 1 s de avanco",
    REPRODUCAO_MIN_DURACAO_S === 60 && REPRODUCAO_MIN_AVANCO_S === 1,
    JSON.stringify([REPRODUCAO_MIN_DURACAO_S, REPRODUCAO_MIN_AVANCO_S])
  );
  ok_(
    "o limite exato conta como bom (60 s, readyState 4, 1 s)",
    vereditoReproducao({ ...bom, duracaoS: 60, avancouS: 1 }).ok === true
  );
  ok_(
    "um erro da medicao (sem <video>, desafio) passa tal e qual",
    vereditoReproducao({ ...bom, erro: "sem <video> em 12s" }).ok === false &&
      vereditoReproducao({ ...bom, erro: "sem <video> em 12s" }).motivo === "sem <video> em 12s"
  );
  for (const [nome, duracao] of [
    ["video de 0 s (sem metadata)", 0],
    ["publicidade/preview de 15 s", 15],
    ["duracao NaN", NaN],
    ["duracao ausente", undefined],
  ]) {
    const v = vereditoReproducao({ ...bom, duracaoS: duracao });
    ok_(`nao passa com ${nome}`, v.ok === false, JSON.stringify(v));
  }
  for (const [nome, pronto] of [
    ["readyState 3", 3],
    ["readyState 0", 0],
    ["readyState ausente", undefined],
  ]) {
    const v = vereditoReproducao({ ...bom, prontoMax: pronto });
    ok_(`nao passa com ${nome}`, v.ok === false && /readyState/.test(v.motivo), JSON.stringify(v));
  }
  for (const [nome, avancou] of [
    ["tempo parado (0 s)", 0],
    ["avanco de 0.9 s", 0.9],
    ["tempo negativo", -2],
  ]) {
    const v = vereditoReproducao({ ...bom, avancouS: avancou });
    ok_(`nao passa com ${nome}`, v.ok === false && /avancou/.test(v.motivo), JSON.stringify(v));
  }
  const pausa = vereditoReproducao({ ...bom, pausado: true });
  ok_("nao passa se o video ficou em pausa", pausa.ok === false && /pausa/.test(pausa.motivo), JSON.stringify(pausa));
  ok_("medicao nula nao rebenta", vereditoReproducao(null).ok === false);
}

console.log("");
console.log("  2) alvos: filme 550 e serie 1399 S1E1 dos providers nao nativos");
{
  const todos = alvosFilmesSeries();
  ok_("ha alvos de varios providers", todos.length >= 14, String(todos.length));
  const vidnest = todos.filter((a) => a.id === "vidnest");
  ok_(
    "o VidNest tem filme e serie",
    vidnest.length === 2 &&
      vidnest.some((a) => a.tipo === "filme" && a.url === "https://vidnest.fun/movie/550") &&
      vidnest.some((a) => a.tipo === "serie" && a.url === "https://vidnest.fun/tv/1399/1/1"),
    JSON.stringify(vidnest)
  );
  ok_(
    "entram VidRift, VixSrc e MoviesAPI",
    ["vidrift", "vixsrc", "moviesapi"].every((id) => todos.some((a) => a.id === id))
  );
  ok_("o nativo de filmes/series fica de fora", !todos.some((a) => a.id === "filme-nativo"));
  ok_(
    "o VidLink continua nos alvos (nao foi removido)",
    alvosFilmesSeries({ ids: new Set(["vidlink"]) }).length === 2
  );
  ok_(
    "nao ficam placeholders por preencher",
    todos.every((a) => !/\{[a-z]+\}/i.test(a.url) && /^https:\/\//.test(a.url)),
    JSON.stringify(todos.filter((a) => /\{[a-z]+\}/i.test(a.url)))
  );
  ok_(
    "todos os providers de filmes tem filme e serie",
    [...new Set(todos.map((a) => a.id))].every(
      (id) => todos.filter((a) => a.id === id).length === 2
    )
  );
  const soVidnest = alvosFilmesSeries({ ids: new Set(["vidnest"]) });
  ok_("filtrar por id deixa so os alvos desse provider", soVidnest.length === 2 && soVidnest.every((a) => a.id === "vidnest"));
  ok_("filtrar por array tambem funciona", alvosFilmesSeries({ ids: ["vidnest"] }).length === 2);
  ok_("id desconhecido devolve lista vazia", alvosFilmesSeries({ ids: ["nao-existe"] }).length === 0);

  const nativos = alvosNativos();
  ok_(
    "os alvos nativos tem filme, serie e MegaPlay",
    nativos.length === 3 &&
      nativos.some((a) => a.tipo === "filme") &&
      nativos.some((a) => a.tipo === "serie") &&
      nativos.some((a) => a.tipo === "anime"),
    JSON.stringify(nativos.map((a) => [a.id, a.tipo]))
  );
  const nativoFilme = nativos.find((a) => a.tipo === "filme");
  ok_(
    "o nativo de filme usa filmeNativo com TMDB 550",
    nativoFilme?.id === "filme-nativo" &&
      nativoFilme.modo === "nativo" &&
      nativoFilme.nativo?.tipo === "filmeNativo" &&
      nativoFilme.nativo?.params?.type === "movie" &&
      nativoFilme.nativo?.params?.tmdb === "550",
    JSON.stringify(nativoFilme)
  );
  const nativoSerie = nativos.find((a) => a.tipo === "serie");
  ok_(
    "o nativo de serie usa filmeNativo com TMDB 1399 S1E1",
    nativoSerie?.id === "filme-nativo" &&
      nativoSerie.nativo?.params?.type === "tv" &&
      nativoSerie.nativo?.params?.season === "1" &&
      nativoSerie.nativo?.params?.episode === "1",
    JSON.stringify(nativoSerie)
  );
  const nativoAnime = nativos.find((a) => a.tipo === "anime");
  ok_(
    "o MegaPlay nativo usa One Piece ep 1 (AniList 21)",
    nativoAnime?.id === "megaplay-anime-nativo" &&
      nativoAnime.modo === "nativo" &&
      nativoAnime.nativo?.tipo === "megaplay" &&
      nativoAnime.url === "https://megaplay.buzz/stream/ani/21/1/sub",
    JSON.stringify(nativoAnime)
  );
  const todosRep = alvosReproducao();
  ok_(
    "alvosReproducao junta iframes nao nativos e leitores nativos",
    todosRep.some((a) => a.id === "vidnest" && !a.modo) &&
      todosRep.some((a) => a.id === "filme-nativo" && a.modo === "nativo") &&
      todosRep.some((a) => a.id === "megaplay-anime-nativo" && a.modo === "nativo")
  );
  ok_(
    "filtrar nativos por id devolve so o MegaPlay",
    alvosReproducao({ ids: ["megaplay-anime-nativo"] }).length === 1 &&
      alvosReproducao({ ids: ["megaplay-anime-nativo"] })[0].id === "megaplay-anime-nativo"
  );
  ok_(
    "filtrar filme-nativo devolve filme e serie",
    alvosReproducao({ ids: ["filme-nativo"] }).length === 2 &&
      alvosReproducao({ ids: ["filme-nativo"] }).every((a) => a.id === "filme-nativo")
  );
}

console.log("");
console.log("  3) motor Electron: escondido, adblock real, iframe e sem CDP");
{
  ok_("usa o adblock da app", /require\("\.\.\/electron\/adblock\.cjs"\)/.test(ENGINE) && /installAdBlock\(ses/.test(ENGINE));
  ok_("a janela e' escondida", /show:\s*false/.test(ENGINE));
  ok_("aceita autoplay e silencia o audio", /autoplay-policy/.test(ENGINE) && /no-user-gesture-required/.test(ENGINE) && /mute-audio/.test(ENGINE));
  ok_(
    "nao fecha a app quando a janela de um alvo fecha",
    /app\.on\("window-all-closed",\s*\(\)\s*=>\s*\{\s*\}\)/.test(ENGINE),
    "sem isto o Electron sai ao fechar a 1.a janela e nao escreve o resultado"
  );
  ok_(
    "o player vive num iframe como no Player.jsx",
    /<iframe src=/.test(ENGINE) &&
      /allow="autoplay; encrypted-media; fullscreen; picture-in-picture"/.test(ENGINE) &&
      /referrerpolicy="origin"/.test(ENGINE)
  );
  ok_("os popups sao negados", /setWindowOpenHandler\(\(\)\s*=>\s*\(\{\s*action:\s*"deny"\s*\}\)\)/.test(ENGINE));
  ok_("o topo nao navega para fora do wrapper", /will-navigate/.test(ENGINE) && /preventDefault\(\)/.test(ENGINE));
  ok_(
    "sem CDP/DevTools (o VidNest expulsa quem os detecta)",
    !/remote-debugging|openDevTools|webContents\.debugger|Runtime\.enable/.test(ENGINE)
  );
  ok_("le o DOM dos frames com executeJavaScript", /framesInSubtree/.test(ENGINE) && /executeJavaScript\(/.test(ENGINE));
  ok_(
    "forca o play e mede currentTime/readyState/duracao",
    /v\.play\(\)/.test(ENGINE) && /currentTime/.test(ENGINE) && /readyState/.test(ENGINE) && /duration/.test(ENGINE)
  );
  ok_(
    "detecta desafio anti-bot (Turnstile) dentro do iframe",
    /challenges\\\.cloudflare\\\.com/.test(ENGINE) && /desafioAntiBot/.test(ENGINE)
  );
  ok_(
    "tem prazo por alvo (espera ate 30 s) e fecha com app.exit",
    /REPRODUCAO_ESPERA_MS\) \|\| 30000/.test(ENGINE) && /MEDICAO_MS/.test(ENGINE) && /app\.exit\(/.test(ENGINE)
  );
  ok_(
    "so' inicia a medicao com video de duracao de titulo",
    /function melhorVideoLongo/.test(ENGINE) &&
      /melhorVideoLongo\(videos, minimoDuracaoS\)/.test(ENGINE) &&
      /Number\(m\.pronto\) >= 4 && !m\.pausa && avancouAgora/.test(ENGINE) &&
      /duracaoMinimaS: REPRODUCAO_MIN_DURACAO_S/.test(PONTE)
  );
  ok_(
    "repete play/cliques e le o DOM com timeout maior",
    /ultimoPlay/.test(ENGINE) &&
      /MAX_CLIQUES/.test(ENGINE) &&
      /INTERVALO_CLIQUE_MS/.test(ENGINE) &&
      /2500,\s*"timeout a ler o DOM"/.test(ENGINE) &&
      /2500,\s*"timeout leitura final"/.test(ENGINE)
  );
  ok_(
    "cada Electron usa um perfil temporario proprio",
    /--perfil=\$\{perfil\}/.test(PONTE) &&
      /app\.setPath\("userData", PERFIL\)/.test(ENGINE) &&
      /mkdirSync\(perfil/.test(PONTE)
  );
  ok_(
    "guarda o URL/host do <video> sem query e os erros de rede/HTTP",
    /function urlCurta/.test(ENGINE) &&
      /u\.origin \+ u\.pathname/.test(ENGINE) &&
      /split\("\?"\)/.test(ENGINE) &&
      /ses\.webRequest\.onHeadersReceived/.test(ENGINE) &&
      /ses\.webRequest\.onErrorOccurred/.test(ENGINE) &&
      /responseHeaders/.test(ENGINE) &&
      /videoUrl/.test(ENGINE) &&
      /videoHost/.test(ENGINE) &&
      /videoHttpStatus/.test(ENGINE) &&
      /videoHttpContentType/.test(ENGINE) &&
      /videoErroRede/.test(ENGINE) &&
      /videoErroMidia/.test(ENGINE)
  );
  ok_(
    "o motor toca streams nativos com <video>, hls.js e proxy local",
    /alvo\.modo === "nativo"/.test(ENGINE) &&
      /function htmlNativo/.test(ENGINE) &&
      /Hls\.isSupported/.test(ENGINE) &&
      /hls\.min\.js/.test(ENGINE) &&
      /"\/nat\/proxy"/.test(ENGINE) &&
      /function reescreverPlaylistNativo/.test(ENGINE) &&
      /headers\.Referer/.test(ENGINE) &&
      /headers\.Origin/.test(ENGINE) &&
      /Hls\.Events\.ERROR/.test(ENGINE)
  );
  ok_(
    "o motor guarda o estado HTTP do nativo e o erro do hls.js",
    /function anotarNativo/.test(ENGINE) &&
      /function proxyNativo/.test(ENGINE) &&
      /__meidaErro/.test(ENGINE) &&
      /erroPagina/.test(ENGINE) &&
      /const nat = alvo\.modo === "nativo"/.test(ENGINE)
  );
  ok_(
    "hls.js esta nas dependencias da raiz para o motor tocar HLS",
    Boolean(PACOTE.devDependencies?.["hls.js"]),
    JSON.stringify(PACOTE.devDependencies)
  );
}

console.log("");
console.log("  4) causa tecnica nas falhas de reproducao");
{
  const orb = detalheTecnico({
    videoUrl: "https://www.fzmovies.net/movie-Fight%20Club--hmp4.htm-h265?token=abc",
    videoHost: "www.fzmovies.net",
    videoErroRede: "net::ERR_BLOCKED_BY_ORB",
  });
  ok_(
    "mostra o URL do video sem query e o erro de rede",
    orb.includes("https://www.fzmovies.net/movie-Fight%20Club--hmp4.htm-h265") &&
      !orb.includes("token=") &&
      orb.includes("net::ERR_BLOCKED_BY_ORB"),
    orb
  );
  ok_(
    "nao repete o host quando ja mostra o URL",
    (orb.match(/fzmovies\.net/g) || []).length === 1,
    orb
  );
  const http = detalheTecnico(
    {
      videoUrl: "https://surge.flooderrr.store/mp/resource/h265/x.mp4?sig=xyz",
      videoHost: "surge.flooderrr.store",
      videoHttpStatus: 428,
      videoHttpContentType: "text/html",
    },
    "video sem duracao"
  );
  ok_(
    "mostra HTTP 428 com content-type HTML e sem query",
    http.includes("HTTP 428") && http.includes("(text/html)") && !http.includes("sig="),
    http
  );
  const mid = detalheTecnico(
    { videoUrl: "https://cdn.example/v.mp4", videoErroMidia: "Erro de rede" },
    "video sem duracao"
  );
  ok_("mostra o erro do <video> quando o motivo ainda nao o tem", mid.includes("midia: Erro de rede"), mid);
  const dup = detalheTecnico(
    { videoUrl: "https://cdn.example/v.mp4", videoErroMidia: "Erro de rede" },
    "erro no video: Erro de rede"
  );
  ok_("nao repete o erro do <video> que ja esta no motivo", !dup.includes("midia:"), dup);
  ok_("causa tecnica sem dados fica vazia", detalheTecnico({}) === "" && detalheTecnico(null) === "");
  ok_(
    "usa o host quando nao ha URL",
    detalheTecnico({ videoHost: "cdn.example", videoErroRede: "net::ERR_FAILED" }).includes("video: cdn.example")
  );
}

console.log("");
console.log("  4b) falhas transitorias: o que vale a pena repetir");
{
  ok_("um resultado bom nao repete", falhaTransitoria({ ok: true }) === false);
  ok_(
    "readyState baixo com video valido e' transitorio",
    falhaTransitoria({
      ok: false,
      erro: "readyState 0 (nao chegou a 4)",
      videoHttpStatus: 206,
      videoHttpContentType: "video/mp4",
    }) === true
  );
  ok_(
    "video curto de anuncio e' transitorio",
    falhaTransitoria({
      ok: false,
      erro: "video curto ou sem duracao (10s)",
      videoHttpStatus: 206,
      videoHttpContentType: "video/mp4",
    }) === true
  );
  ok_(
    "sem <video> e' transitorio",
    falhaTransitoria({ ok: false, erro: "sem <video> em 30s" }) === true
  );
  ok_(
    "desafio anti-bot nao repete",
    falhaTransitoria({ ok: false, desafioAntiBot: true, erro: "desafio anti-bot" }) === false
  );
  ok_(
    "HTTP 428 definitivo nao repete",
    falhaTransitoria({
      ok: false,
      videoHttpStatus: 428,
      videoHttpContentType: "text/html",
      erro: "video sem duracao",
    }) === false
  );
  ok_(
    "HTTP 200 com HTML nao repete",
    falhaTransitoria({
      ok: false,
      videoHttpStatus: 200,
      videoHttpContentType: "text/html",
      erro: "video sem duracao",
    }) === false
  );
  ok_(
    "HTTP 429 ainda repete (limite temporario)",
    falhaTransitoria({
      ok: false,
      videoHttpStatus: 429,
      videoHttpContentType: "text/html",
      erro: "HTTP 429",
    }) === true
  );
  ok_(
    "URL invalido nao repete",
    falhaTransitoria({ ok: false, erro: "URL invalido (so' http/https)" }) === false
  );
}

console.log("");
console.log("  5) ponte, sonda e CLI");
{
  ok_(
    "a ponte usa os providers reais e o veredito puro",
    /buildEmbedSources/.test(PONTE) && /vereditoReproducao\(medicao\)/.test(PONTE)
  );
  ok_(
    "a ponte anexa a causa tecnica ao motivo so em falha",
    /export function detalheTecnico/.test(PONTE) &&
      /veredito\.ok \? "" : detalheTecnico\(bruto, veredito\.motivo\)/.test(PONTE) &&
      /\$\{veredito\.motivo \|\| "falha"\} — \$\{tecnico\}/.test(PONTE)
  );
  ok_(
    "a ponte extrai os nativos com as funcoes do servidor (sem VidLink)",
    /extrairCinejoyNativo/.test(PONTE) &&
      !/extrairVidlinkNativo/.test(PONTE) &&
      /extrairMegaPlayNativo/.test(PONTE) &&
      /buildAnimeEmbedSources/.test(PONTE) &&
      /modo: "nativo"/.test(PONTE)
  );
  ok_(
    "a ponte usa so' a Cinejoy no nativo e nomeia o erro",
    /extrairCinejoyNativo\(params\)/.test(PONTE) &&
      /cinejoy: \$\{r\?\.codigo/.test(PONTE) &&
      /extracao nativa falhou/.test(PONTE)
  );
  ok_(
    "a rota filmeNativo usa so' a Cinejoy e mantem o iframe de reserva",
    !/extrairVidlinkNativo/.test(PLAY) &&
      /extrairCinejoyNativo\(\{ type, tmdb, season, episode \}\)/.test(PLAY) &&
      /provider: "cinejoy"/.test(PLAY) &&
      /native: false/.test(PLAY)
  );
  ok_(
    "o health nativo de filmes usa Cinejoy e cache v5",
    !/extrairVidlinkNativo/.test(HEALTH) &&
      /extrairCinejoyNativo\(\{ type: "movie", tmdb: TEST_MOVIE \}\)/.test(HEALTH) &&
      /const CACHE_KEY = "provider-health-5"/.test(HEALTH)
  );
  ok_(
    "a ponte encontra o Electron instalado e aceita MEIDA_ELECTRON",
    /MEIDA_ELECTRON/.test(PONTE) && /require\("electron"\)/.test(PONTE) && /SEM_ELECTRON/.test(PONTE)
  );
  ok_(
    "a ponte limpa a pasta temporaria",
    /mkdtempSync/.test(PONTE) && /rmSync\(tmp/.test(PONTE)
  );
  ok_(
    "a ponte repete falhas transitorias no fim",
    /export function falhaTransitoria/.test(PONTE) &&
      /TENTATIVAS_REPRODUCAO = 2/.test(PONTE) &&
      /for \(let tentativa = 2; tentativa <= TENTATIVAS_REPRODUCAO; tentativa\+\+\)/.test(PONTE) &&
      /await esperar\(PAUSA_REPETICAO_MS/.test(PONTE)
  );
  ok_(
    "a sonda corre a reproducao depois dos players vivos",
    /import \{ alvosReproducao, executarReproducao \} from "\.\/reproducaoPlayers\.mjs"/.test(SONDA) &&
      /const vivos = await compararPlayers\(\);/.test(SONDA) &&
      /await compararReproducao\(vivos\)/.test(SONDA)
  );
  ok_(
    "a sonda real inclui os players nativos",
    /\(p\.tipo === "movie" && !p\.native\) \|\| p\.native/.test(SONDA) &&
      /alvosReproducao\(\{ ids \}\)/.test(SONDA) &&
      /\.\.\.alvosNativos\(\{ ids \}\)/.test(PONTE)
  );
  ok_(
    "a sonda regista reproducao:<id> como ok/morreu",
    /registar\(`reproducao:\$\{id\}`, nome, "ok"/.test(SONDA) &&
      /registar\(`reproducao:\$\{id\}`, nome, "morreu"/.test(SONDA)
  );
  ok_(
    "sem Electron fica saltado, nao falha",
    /e\.codigo === "SEM_ELECTRON"/.test(SONDA) &&
      /registar\("reproducao", "Reproducao real \(Electron\)", "saltado"/.test(SONDA)
  );
  ok_(
    "desafio anti-bot na reproducao fica saltado",
    /falhas\.some\(\(r\) => r\.desafioAntiBot\)/.test(SONDA) &&
      /registar\(`reproducao:\$\{id\}`, nome, "saltado"/.test(SONDA)
  );
  ok_(
    "ha --sem-reproducao para correr so a sonda HTTP",
    /"--sem-reproducao"/.test(SONDA) && /OPCOES\.semReproducao/.test(SONDA)
  );
  ok_("a CLI aceita --id e usa a ponte", /--id=/.test(CLI) && /alvosReproducao\(\{ ids \}\)/.test(CLI) && /executarReproducao\(alvos\)/.test(CLI));
  ok_(
    "--gravar preserva o registo meta.reproducao das fixtures",
    /meta\?\.reproducao/.test(SONDA) && /\{ reproducao \}/.test(SONDA)
  );
  ok_("ha npm script verificar:reproducao", PACOTE.scripts?.["verificar:reproducao"] === "node scripts/verificar-reproducao.mjs");
}

console.log("");
console.log("  6) Action diaria com Electron");
{
  ok_("corre em windows-latest", /runs-on:\s*windows-latest/.test(WORKFLOW), (WORKFLOW.match(/runs-on:.*/) || [""])[0]);
  ok_("instala a raiz para ter o Electron", /\bnpm ci\b/.test(WORKFLOW));
  ok_("as etapas usam bash (gh issue e scripts)", /shell:\s*bash/.test(WORKFLOW));
  ok_(
    "corre a sonda sem desligar a reproducao",
    /sondar-externos\.mjs/.test(WORKFLOW) && !/sondar-externos\.mjs[^\n]*--sem-reproducao/.test(WORKFLOW)
  );
  ok_("ja nao depende de ubuntu-latest", !/ubuntu-latest/.test(WORKFLOW));
}

console.log("");
console.log("  7) higiene");
{
  const tudo = [ENGINE, PONTE, CLI, SONDA, REGRAS, VIDLINK, PLAY, HEALTH].join("\n");
  ok_("sem caracteres CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(tudo));
  ok_("sem caractere de substituicao", !tudo.includes("\uFFFD"));
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
