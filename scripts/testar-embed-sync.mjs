// Sincronizacao por postMessage dos embeds (VidRift e VixSrc):
// progresso ("Continua a ver") e play/pausa/seek do Watch Party.
//
// O que se guarda aqui:
//   1. Os dominios sao reconhecidos pelo hostname EXATO (https).
//   2. As mensagens do VidRift (progress/paused/unpaused/ended/state) e do
//      VixSrc (PLAYER_EVENT no formato do invulcro e no direto) dao a mesma
//      acao normalizada.
//   3. So' o VidRift recebe comandos (play/pause/resume); o VixSrc devolve []
//      porque o embed dele nao tem ouvinte de mensagens.
//   4. O registador guarda o progresso a cada ~5 s, ao pausar/saltar e no fim,
//      sem repetir o mesmo (posicao, duracao).
//   5. O gancho valida source e origin exatos, responde a sync-request e usa o
//      mesmo protocolo do useVideoSync; o Player liga-o e passa o startAt.
//   6. O aviso do Watch Party fica escondido no VidRift e o painel menciona-o.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  protocoloDoEmbed,
  origemDoEmbed,
  lerMensagemEmbed,
  comandosWatchParty,
  adicionarInicioNoEmbed,
  criarRegistadorProgresso,
} from "../web/src/lib/embedSync.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const LIB = ler("web/src/lib/embedSync.js");
const HOOK = ler("web/src/components/useEmbedSync.js");
const PLAYER = ler("web/src/components/Player.jsx");
const DETAILS = ler("web/src/pages/Details.jsx");
const WATCHPARTY = [
  ler("web/src/components/WatchParty.jsx"),
  ler("web/src/components/WatchPartyPainel.jsx"),
].join("\n");
const TRAD = ler("web/src/i18n/traducoes.js");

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
function igual(nome, obtido, esperado) {
  const a = JSON.stringify(obtido);
  const b = JSON.stringify(esperado);
  ok_(nome, a === b, `obtido ${a}, esperado ${b}`);
}

console.log("");
console.log("  1) dominios exatos");
{
  ok_("VidRift de filmes/series e' reconhecido",
    protocoloDoEmbed("https://embed.vidrift.net/embed/movie/550?sub=pt") === "vidrift");
  ok_("VidRift de anime e' reconhecido",
    protocoloDoEmbed("https://embed.vidrift.net/embed/anilist/21/1?sub=pt") === "vidrift");
  ok_("VixSrc e' reconhecido",
    protocoloDoEmbed("https://vixsrc.to/movie/550?primaryColor=c90303") === "vixsrc");
  for (const url of [
    "http://embed.vidrift.net/embed/movie/550",
    "http://vixsrc.to/movie/550",
    "https://vidrift.net/embed/movie/550",
    "https://sub.embed.vidrift.net/embed/movie/550",
    "https://embed.vidrift.net.exemplo.pt/embed/movie/550",
    "https://embed.vidrift.net@exemplo.pt/embed/movie/550",
    "https://www.vixsrc.to/movie/550",
    "https://exemplo.pt/vixsrc.to/movie/550",
    "https://vidlink.pro/movie/550",
    "",
    null,
  ]) {
    ok_(`nao reconhece: ${url}`, protocoloDoEmbed(url) === null, String(protocoloDoEmbed(url)));
  }
  ok_("origem do VidRift e' exata",
    origemDoEmbed("https://embed.vidrift.net/embed/movie/550?sub=pt") === "https://embed.vidrift.net");
  ok_("origem do VixSrc e' exata",
    origemDoEmbed("https://vixsrc.to/tv/1399/1/1?x=1") === "https://vixsrc.to");
  ok_("origem de http fica vazia", origemDoEmbed("http://vixsrc.to/movie/550") === "");
}

console.log("");
console.log("  2) mensagens do VidRift");
{
  igual("vidrift:progress",
    lerMensagemEmbed("vidrift", { type: "vidrift:progress", currentTime: 12.5, duration: 120 }),
    { acao: "progresso", tempo: 12.5, duracao: 120 });
  igual("vidrift:paused",
    lerMensagemEmbed("vidrift", { type: "vidrift:paused", currentTime: 42 }),
    { acao: "pause", tempo: 42, duracao: null });
  igual("vidrift:unpaused",
    lerMensagemEmbed("vidrift", { type: "vidrift:unpaused", currentTime: 43 }),
    { acao: "play", tempo: 43, duracao: null });
  igual("vidrift:ended",
    lerMensagemEmbed("vidrift", { type: "vidrift:ended" }),
    { acao: "fim", tempo: null, duracao: null });
  igual("vidrift:state pausado",
    lerMensagemEmbed("vidrift", { type: "vidrift:state", paused: true, currentTime: 30, duration: 100 }),
    { acao: "estado", tempo: 30, duracao: 100, pausado: true });
  igual("vidrift:state a tocar",
    lerMensagemEmbed("vidrift", { type: "vidrift:state", paused: false, currentTime: 30, duration: 100 }),
    { acao: "estado", tempo: 30, duracao: 100, pausado: false });
  ok_("progress sem currentTime e' ignorado",
    lerMensagemEmbed("vidrift", { type: "vidrift:progress", duration: 100 }) === null);
  ok_("tipo desconhecido e' ignorado",
    lerMensagemEmbed("vidrift", { type: "vidrift:outra", currentTime: 1 }) === null);
  ok_("dados que nao sao objeto sao ignorados",
    lerMensagemEmbed("vidrift", "texto") === null && lerMensagemEmbed("vidrift", null) === null);
}

console.log("");
console.log("  3) mensagens do VixSrc");
{
  igual("PLAYER_EVENT outer timeupdate",
    lerMensagemEmbed("vixsrc", {
      type: "PLAYER_EVENT",
      event: { event: "timeupdate", currentTime: 77, duration: 5400, video_id: "abc" },
    }),
    { acao: "progresso", tempo: 77, duracao: 5400 });
  igual("PLAYER_EVENT outer play",
    lerMensagemEmbed("vixsrc", { type: "PLAYER_EVENT", event: { event: "play", data: {} } }),
    { acao: "play", tempo: null, duracao: null });
  igual("PLAYER_EVENT outer pause com tempo em data",
    lerMensagemEmbed("vixsrc", {
      type: "PLAYER_EVENT",
      event: { event: "pause", data: { currentTime: 88, duration: 5400 } },
    }),
    { acao: "pause", tempo: 88, duracao: 5400 });
  igual("PLAYER_EVENT outer seeked",
    lerMensagemEmbed("vixsrc", { type: "PLAYER_EVENT", event: { event: "seeked", currentTime: 200 } }),
    { acao: "seek", tempo: 200, duracao: null });
  igual("PLAYER_EVENT outer ended",
    lerMensagemEmbed("vixsrc", { type: "PLAYER_EVENT", event: { event: "ended", currentTime: 5400 } }),
    { acao: "fim", tempo: 5400, duracao: null });
  igual("PLAYER_EVENT direto (forma interna) timeupdate",
    lerMensagemEmbed("vixsrc", {
      type: "PLAYER_EVENT",
      data: { event: "timeupdate", currentTime: 15, duration: 300 },
    }),
    { acao: "progresso", tempo: 15, duracao: 300 });
  igual("PLAYER_EVENT direto pause",
    lerMensagemEmbed("vixsrc", { type: "PLAYER_EVENT", data: { event: "pause", currentTime: 16 } }),
    { acao: "pause", tempo: 16, duracao: null });
  ok_("tipo que nao e' PLAYER_EVENT e' ignorado",
    lerMensagemEmbed("vixsrc", { type: "outro", event: { event: "play" } }) === null);
  ok_("evento desconhecido e' ignorado",
    lerMensagemEmbed("vixsrc", { type: "PLAYER_EVENT", event: { event: "volumechange" } }) === null);
  ok_("timeupdate sem tempo e' ignorado",
    lerMensagemEmbed("vixsrc", { type: "PLAYER_EVENT", event: { event: "timeupdate" } }) === null);
  ok_("VidRift nao le mensagens do VixSrc",
    lerMensagemEmbed("vidrift", { type: "PLAYER_EVENT", event: { event: "play" } }) === null);
  ok_("VixSrc nao le mensagens do VidRift",
    lerMensagemEmbed("vixsrc", { type: "vidrift:progress", currentTime: 10, duration: 100 }) === null);
}

console.log("");
console.log("  4) comandos do Watch Party");
{
  igual("VidRift play no mesmo tempo: so' play",
    comandosWatchParty("vidrift", "play", 42, 42),
    [{ type: "vidrift:play" }]);
  igual("VidRift pause no mesmo tempo: so' pause",
    comandosWatchParty("vidrift", "pause", 42, 41.5),
    [{ type: "vidrift:pause" }]);
  igual("VidRift play noutro tempo: resume + play",
    comandosWatchParty("vidrift", "play", 42, 10),
    [{ type: "vidrift:resume", currentTime: 42 }, { type: "vidrift:play" }]);
  igual("VidRift pause sem tempo conhecido: resume + pause",
    comandosWatchParty("vidrift", "pause", 42, null),
    [{ type: "vidrift:resume", currentTime: 42 }, { type: "vidrift:pause" }]);
  igual("VidRift seek: so' resume",
    comandosWatchParty("vidrift", "seek", 90, 42),
    [{ type: "vidrift:resume", currentTime: 90 }]);
  igual("VidRift seek sem tempo: nada", comandosWatchParty("vidrift", "seek", null, 42), []);
  igual("VidRift acao desconhecida: nada", comandosWatchParty("vidrift", "fim", 90, 42), []);
  igual("VixSrc nao aceita comandos remotos (play)",
    comandosWatchParty("vixsrc", "play", 42, 10), []);
  igual("VixSrc nao aceita comandos remotos (pause)",
    comandosWatchParty("vixsrc", "pause", 42, 42), []);
  igual("VixSrc nao aceita comandos remotos (seek)",
    comandosWatchParty("vixsrc", "seek", 90, 42), []);
  igual("protocolo desconhecido: nada", comandosWatchParty("outro", "play", 1, 2), []);
}

console.log("");
console.log("  5) startAt no URL do VixSrc");
{
  const base = "https://vixsrc.to/movie/550?primaryColor=c90303&secondaryColor=170000";
  const com = adicionarInicioNoEmbed(base, 123.9);
  ok_("acrescenta startAt inteiro", /[?&]startAt=123(&|$)/.test(com), com);
  ok_("mantem as cores", com.includes("primaryColor=c90303") && com.includes("secondaryColor=170000"), com);
  ok_("substitui startAt existente",
    adicionarInicioNoEmbed("https://vixsrc.to/movie/550?startAt=5", 60).includes("startAt=60"));
  ok_("nao mexe sem startAt valido",
    adicionarInicioNoEmbed(base, null) === base &&
      adicionarInicioNoEmbed(base, 0) === base &&
      adicionarInicioNoEmbed(base, 1) === base &&
      adicionarInicioNoEmbed(base, "abc") === base);
  const vid = "https://embed.vidrift.net/embed/movie/550?sub=pt";
  ok_("nao mexe no URL do VidRift", adicionarInicioNoEmbed(vid, 123) === vid);
}

console.log("");
console.log("  6) registador de progresso");
{
  const chamadas = [];
  const r = criarRegistadorProgresso((p, d) => chamadas.push([p, d]), 5);
  ok_("antes de 5 s nao guarda", r.ver(2, 100) === false && chamadas.length === 0);
  ok_("aos 5 s guarda", r.ver(5, 100) === true && chamadas.length === 1);
  igual("posicao e duracao inteiras", chamadas[0], [5, 100]);
  ok_("salto pequeno nao repete", r.ver(7, 100) === false && chamadas.length === 1);
  ok_("aos 10 s guarda de novo", r.ver(10, 100) === true && chamadas.length === 2);
  ok_("mesmo par nao repete (nem forcado)", r.ver(10.8, 100, true) === false && chamadas.length === 2);
  ok_("forcado a 11 s guarda", r.ver(11, 100, true) === true);
  igual("ultima chamada forcada", chamadas[chamadas.length - 1], [11, 100]);
  ok_("finalizar sem mudanca nao repete", r.finalizar() === false);
  r.ver(12.2, 100);
  ok_("finalizar com mudanca de segundo guarda", r.finalizar() === true);
  igual("posicao final", chamadas[chamadas.length - 1], [12, 100]);
  const r2 = criarRegistadorProgresso((p, d) => chamadas.push([p, d]), 5);
  r2.ver(3, 200);
  ok_("forcado aos 3 s (pausa) guarda", r2.ver(3, 200, true) === true);
  igual("pausa guarda posicao e duracao", chamadas[chamadas.length - 1], [3, 200]);
  const r3 = criarRegistadorProgresso(() => { throw new Error("nao devia chamar"); }, 5);
  r3.ver(0, null);
  ok_("sem duracao nao guarda", r3.finalizar() === false);
  const r4 = criarRegistadorProgresso(null, 5);
  ok_("sem onProgress nao rebenta", r4.ver(10, 100) === false && r4.finalizar() === false);
  const r5 = criarRegistadorProgresso((p, d) => chamadas.push([p, d]), 5);
  r5.ver(8, 100);
  ok_("primeira posicao >= 5 guarda logo", chamadas[chamadas.length - 1][0] === 8);
}

console.log("");
console.log("  7) gancho useEmbedSync");
{
  ok_("e' um gancho .js com useEffect e useRef",
    HOOK.includes("export function useEmbedSync") &&
      HOOK.includes('import { useEffect, useRef } from "react"'));
  ok_("usa os helpers puros (sem reimplementar o protocolo)",
    HOOK.includes("lerMensagemEmbed(protocolo, e.data)") &&
      HOOK.includes("comandosWatchParty(protocolo, action, time, tempoRef.current)") &&
      HOOK.includes("criarRegistadorProgresso(") &&
      HOOK.includes('protocoloDoEmbed(active?.embedUrl)') &&
      HOOK.includes('origemDoEmbed(active?.embedUrl)'));
  ok_("so' aceita o iframe ativo e o origin exato",
    /e\.source !== alvo \|\| e\.origin !== origem/.test(HOOK));
  ok_("envia sempre com o origin exato (nunca \"*\")",
    /postMessage\(msg, origem\)/.test(HOOK) &&
      /postMessage\(\s*\{ type: "vidrift:resume", currentTime: inicio \},\s*origem\s*\)/.test(HOOK) &&
      !/postMessage\([^)]*,\s*"\*"\s*\)/.test(HOOK));
  ok_("nao aceita mensagens de outros iframes (sem janela global)",
    !/window\.addEventListener\(\s*["']message["']\s*,\s*\([^)]*\)\s*=>/.test(HOOK) &&
      HOOK.includes("if (e.source !== alvo || e.origin !== origem) return;"));
  ok_("pede get-state/resume ao carregar e no startAt",
    HOOK.includes('{ type: "vidrift:get-state" }') &&
      (HOOK.match(/vidrift:resume/g) || []).length >= 2 &&
      HOOK.includes("iframe.addEventListener(\"load\", aoCarregar)"));
  ok_("startAt do VidRift e' lido do ref (sem reiniciar o listener)",
    HOOK.includes("const inicio = Number(startAtRef.current)"));
  ok_("so' fala com o iframe depois do load (sem aviso de origin)",
    HOOK.includes("iframe.addEventListener(\"load\", aoCarregar)") &&
      !/iframe\.addEventListener\("load", aoCarregar\);\s*aoCarregar\(\);/s.test(HOOK) &&
      HOOK.includes("carregadoRef.current = true;") &&
      HOOK.includes("!carregadoRef.current"));
  ok_("so' aplica comandos remotos no VidRift",
    /if \(protocolo !== "vidrift"\) return; \/\/ o VixSrc nao tem comandos de entrada/.test(HOOK));
  ok_("ignora ecos dos comandos remotos (guarda de tempo)",
    /aplicarAteRef\.current = Date\.now\(\) \+ 500/.test(HOOK) &&
      /Date\.now\(\) < aplicarAteRef\.current/.test(HOOK));
  ok_("envia eventos locais play/pause/seek como playback",
    /if \(ev\.acao === "play" \|\| ev\.acao === "pause" \|\| ev\.acao === "seek"\)/.test(HOOK) &&
      /emitirParty\(ev\.acao, tempo\)/.test(HOOK) &&
      /send\("playback", \{ action: acao, time: tempo \}\)/.test(HOOK));
  ok_("so' o host responde a sync-request com o estado conhecido",
    HOOK.includes('payload.kind === "sync-request"') &&
      /if \(!partyIsHost\) return;\s*if \(tempoRef\.current != null/.test(HOOK) &&
      /send\("playback", \{\s*action: pausadoRef\.current \? "pause" : "play",\s*time: tempoRef\.current/.test(HOOK));
  ok_("o convidado pede o estado (varias vezes) e o host nao pergunta",
    /if \(!partyIsHost\) \{\s*for \(const ms of \[0, 600, 1500, 3000\]\) \{\s*timers\.push\(setTimeout\(\(\) => send\("sync-request", \{\}\), ms\)\);/.test(HOOK));
  ok_("o host e' a referencia: nao obedece a playback de convidados",
    /if \(payload\.kind !== "playback"\) return;\s*\/\/ O host e' a referencia: nao obedece a comandos de convidados\.\s*if \(partyIsHost\) return;/.test(HOOK));
  ok_("o convidado nao manda playback: pede sync-request quando o iframe mexe",
    /if \(p\.isHost\) p\.send\("playback", \{ action: acao, time: tempo \}\);\s*\/\/ O convidado nao manda na reproducao: pergunta o estado ao host\.\s*else p\.send\("sync-request", \{\}\);/.test(HOOK));
  ok_("sync-request sem estado pergunta get-state e responde quando chega",
    HOOK.includes("syncPendenteRef.current = Date.now();") &&
      HOOK.includes("syncPendenteRef.current = 0;") &&
      HOOK.includes("const alvo = iframe.contentWindow;"));
  ok_("guarda o progresso a cada evento e forca em pausa/seek/fim",
    /registador\.ver\(ev\.tempo, ev\.duracao \?\? duracaoRef\.current, false\)/.test(HOOK) &&
      /ev\.acao === "pause" \|\| ev\.acao === "seek"/.test(HOOK) &&
      /registador\.ver\(ev\.tempo \?\? tempoRef\.current, ev\.duracao \?\? duracaoRef\.current, true\)/.test(HOOK) &&
      /registador\.ver\(pos, ev\.duracao \?\? duracaoRef\.current \?\? pos, true\)/.test(HOOK));
  ok_("limpa listeners, timers e subscricao; finaliza o progresso",
    HOOK.includes("window.removeEventListener(\"message\", aoReceber)") &&
      HOOK.includes("iframe.removeEventListener(\"load\", aoCarregar)") &&
      HOOK.includes("timers.forEach(clearTimeout)") &&
      HOOK.includes("off?.()") &&
      HOOK.includes("registador.finalizar()"));
  ok_("o efeito principal nao reinicia ao entrar/sair da sala",
    /partyRef\.current = \{ active: partyActive, send, isHost: partyIsHost \}/.test(HOOK) &&
      /\}, \[protocolo, origem, montado, reloadKey, iframeRef\]\);/.test(HOOK));
  ok_("efeito do Watch Party depende de active/isHost/send/subscribe estaveis",
    /\}, \[protocolo, origem, partyActive, partyIsHost, send, subscribe, iframeRef\]\);/.test(HOOK));
}

console.log("");
console.log("  8) integracao no Player e na ficha");
{
  ok_("Player importa o gancho e o helper do startAt",
    PLAYER.includes('import { useEmbedSync } from "./useEmbedSync.js";') &&
      PLAYER.includes('import { adicionarInicioNoEmbed } from "../lib/embedSync.js";'));
  ok_("finalSrc aplica o startAt do VixSrc depois das prefs",
    /adicionarInicioNoEmbed\(applyPlaybackPrefs\(active\.embedUrl, settings\), startAt\)/.test(PLAYER));
  const posHook = PLAYER.indexOf("useEmbedSync({");
  const posRet = PLAYER.indexOf("if (!active) return null;");
  ok_("o gancho e' chamado antes do return antecipado", posHook > 0 && posRet > posHook);
  ok_("passa iframeRef, active, startAt, onProgress, reloadKey e montado",
    /useEmbedSync\(\{\s*iframeRef,\s*active,\s*startAt,\s*onProgress,\s*reloadKey,\s*montado: arrancado && !isNativoPronto,/.test(PLAYER));
  ok_("o iframe continua sem sandbox e com src final",
    PLAYER.includes("src={finalSrc}") && !/<iframe[\s\S]{0,200}sandbox/.test(PLAYER));
  ok_("Details reconhece o protocolo da fonte ativa", DETAILS.includes('import { protocoloDoEmbed } from "../lib/embedSync.js";') &&
    DETAILS.includes("const protocoloFonteAtiva = protocoloDoEmbed(active?.embedUrl);"));
  ok_("aviso do Watch Party escondido no VidRift (2 sitios)",
    (DETAILS.match(/protocoloFonteAtiva !== "vidrift"/g) || []).length === 2 &&
      /party\?\.active && !embeds\[playerIndex\]\?\.native && protocoloFonteAtiva !== "vidrift"/.test(DETAILS));
  ok_("aviso de Watch Party do anime tambem esconde fonte nativa",
    /party\?\.active && !embeds\[playerIndex\]\?\.native && protocoloFonteAtiva !== "vidrift" && \(\s*<p/.test(DETAILS));
  ok_("trocar de fonte limpa o tempoVivoRef antigo do nativo (retoma certa no iframe)",
    /useEffect\(\(\) => \{\s*tempoVivoRef\.current = 0;\s*\}, \[active\?\.provider\]\);/.test(DETAILS));
}

console.log("");
console.log("  9) texto do Watch Party e traducoes");
{
  const chave = "Veem o mesmo ao mesmo tempo. O host manda na reprodução: quando ele pausa ou continua, o vídeo para e continua para todos. Sincroniza nos separadores {a}, {b} e nas fontes VidRift.";
  ok_("painel usa a frase nova (o host manda na reproducao)", WATCHPARTY.includes(chave));
  ok_("frase nova existe nos dois blocos (pt: chave+valor, en: chave)",
    (TRAD.split(chave).length - 1) === 3, String(TRAD.split(chave).length - 1));
  ok_("traducao EN menciona o host e o VidRift",
    TRAD.includes("The host controls playback: when they pause or resume, the video pauses and resumes for everyone. It syncs on the {a} and {b} tabs and on VidRift sources."));
  ok_("frase antiga ja' nao existe",
    !TRAD.includes("Pausa/play e sincronizado nos separadores {a}, {b} e nas fontes VidRift.") &&
      !WATCHPARTY.includes("Pausa/play e sincronizado nos separadores {a}, {b} e nas fontes VidRift."));
  ok_("campo do codigo aceita 6-12 caracteres (o codigo da sala tem 8)",
    WATCHPARTY.includes("maxLength={12}") && !WATCHPARTY.includes("maxLength={5}"));
}

console.log("");
console.log("  10) higiene");
{
  const todos = [LIB, HOOK, PLAYER, DETAILS, WATCHPARTY].join("\n");
  ok_("sem caracteres CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(todos));
  ok_("sem caractere de substituicao", !todos.includes("\uFFFD"));
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
