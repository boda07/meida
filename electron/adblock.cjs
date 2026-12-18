// Bloqueador de anuncios dos providers de embed (gratis, local, sem listas
// externas).
//
// Porquê: os players de anime/filmes gratis enchem o ecra de anuncios. Nao ha
// nenhum provider "limpo" — medido a 2026-10-04, tanto o megavid.buzz como o
// vidnest.fun carregam scripts de anuncios. Como a app carrega os players num
// <iframe> do seu proprio Electron, da para bloquear ESSES pedidos na sessao
// antes de sairem para a net: o video continua a passar, os anuncios nunca
// chegam a existir. Nao e' um bloqueador de anuncios completo (a lista e' a mao
// e os sites trocam de dominio), mas apanha os casos medidos e os mais comuns.
// O que nao apanhar e' melhor do que hoje, que nao bloqueia nada.
//
// Este modulo nao faz "require("electron")": recebe a sessao como parametro, o
// que o torna carregavel num script node normal (para testes).

// Dominios de anuncios/popunder. Um pedido e' bloqueado se o hostname terminar
// EXACTAMENTE numa destas entradas (ou for igual), por isso nao se pode escrever
// aqui nada que seja tambem usado para servir video, subtitles ou a API.
const AD_HOSTS = [
  // --- Redes de anuncios e tracking (as mais comuns; so aparecem com ads) ---
  "doubleclick.net",
  "googlesyndication.com",
  "googleadservices.com",
  "adservice.google.com",
  "amazon-adsystem.com",
  "adnxs.com",
  "criteo.com",
  "criteo.net",
  "taboola.com",
  "outbrain.com",
  "popcash.net",
  "propellerads.com",
  "adsterra.com",
  "hilltopads.net",
  "mgid.com",
  "adcash.com",
  "exoclick.com",
  "juicyads.com",
  "trafficjunky.com",
  "clickadu.com",
  "adskeeper.com",
  "zedo.com",
  "ad-maven.com",
  "plisto.com",
  "adhigh.net",
  "supplyframe.com",
  "kargo.com",
  "advertising.com",

  // --- Medidos no megavid.buzz a 2026-10-04 (o player ERA um site de anuncios:
  //     servia pelo CDN do Teniacites e ainda fazia tracking com o Histats) ---
  "teniacites.com",
  "histats.com",

  // --- Medidos no vidnest.fun a 2026-10-04 (popunder + tracking de fundo) ---
  "mintads.site", // alem destes dois: view-mintads.site e imp-mintads.site
  "view-mintads.site",
  "imp-mintads.site",
  "bmndx.com", // bounceExchange
  "bdpcmd.com", // eu.xml.bdpcmd.com
  "kirpankinky.cfd", // tenio.kirpankinky.cfd
  "shankedunwindy.cyou", // debaser.shankedunwindy.cyou
  "hartlysiegeractos.cyou", // shorl.* — config de popunder {"s":"1536x960","b":"1000x700"}
  "thatdisform.cyou", // CSS que injeta o click-catcher do popunder
  "ceriphtibbit.cfd", // identificador de maquina para targeting

  // --- Medidos no megaplay.buzz a 2026-10-04. E' o provider de anime mais
  //     limpo que encontramos: em 12 s de reproducao, e mesmo a clicar (que e o
  //     que dispara popunders), so pediu segmentos de video. O unico pedido de
  //     terceiros e o statlytic.net, que e estatisticas. ---
  "statlytic.net",

  // --- Medidos no vidcore.org a 2026-10-06 (filme Inception, 171 pedidos) ---
  //     Esta pagina traz DOIS scripts no <head> que nao tem nada a ver com
  //     video: o motor de anuncios (giriudog) e o Microsoft Clarity. Tudo o
  //     resto — downloadhub4u, movish.to, vidzen.fun, vdrk.site, workers.dev —
  //     e' a cadeia que resolve e entrega o video, e NAO pode ser bloqueada
  //     (estao em NEVER_BLOCK, mais abaixo).
  "giriudog.com", // wwr.giriudog.com — motor de anuncios, 135 KB de webpack
  "giriupot.com", // ssdwinz.giriupot.com — configuracao do bloco de anuncios
  "giriuker.com", // wwpa.giriuker.com — citado pelo motor de anuncios
  "giriucon.com", // x1.giriucon.com — as imagens do anuncio
  "adoperator.com", // loja de anuncios, chamada pelo motor
  "benchform.org", // popunder
  "biomanos.org", // popunder
  "show-sb.com", // /sb/au/...html = unidades de anuncio
  "holdbitter.com", // /sb/ssp/in-page-push/ = o "play" falso sobreposto ao video
  "storageimagedisplay.com", // a imagem desse "play" falso
  "nresystems.com", // static.nresystems.com/img.gif — pixel de tracking
  "erdwas.com", // tracking.eu.erdwas.com/rtb/ — impressao de Leilao (RTB)
  "apiguinee.org", // /pixel/ase — pixel de tracking
  // O Clarity grava a sessao (cliques, scroll) e envia-a para a Microsoft. Nao
  // e' so' tracking: e' gravacao do que a pessoa fez dentro do player.
  "clarity.ms", // www/scripts/r.clarity.ms

  // --- Medidos no moviesapi.to (que salta para o vidspark.to) a 2026-11-10 ---
  // Sao os dois <script> de anuncios do <head>. Nao servem video: a pagina
  // continua a pedir /api/vidora/v1/* ao proprio vidspark.to.
  "anemonytahua.com", // dn.anemonytahua.com — "p1 GK"
  "tectrixsnavvle.com", // ca.tectrixsnavvle.com — "p2 GK"

  // --- Medidos no vidcore.org a 2026-12-06 (o embed passou a resolver no
  //     vidnest.pro). A lista estava desatualizada: o video mudou de cadeia e os
  //     anuncios mudaram TODOS de casa — nada disto estava ca'. Medido com
  //     `scripts/medir-adblock.cjs` (janela Electron escondida, o adblock real,
  //     25 s de reproducao + um clique, com o content-type de cada pedido).
  //
  //     O MIME e' o que separa anuncio de video: so' entraram aqui os hosts que
  //     serviram javascript/texto/gif/html de anuncio. O `tropascdn.click` serve
  //     master.m3u8 e segmentos `video/MP2T` e NAO entrou — ver NEVER_BLOCK.
  "adsco.re", // 4./6./c./*.l4|n4|s4 — ~70 pedidos de texto/javascript
  "bicea.org", // /15/<hash>?uidm= — 30 pedidos (js, gif, text/plain)
  "afders.org", // /1/<hash> — 6 pedidos de js
  "antiadblocksystems.com", // detecta o bloqueador e repoe o anuncio (js)
  "show-creative1.com", // cdn — /sb/interstitial/sweep/.../index.html
  "1xbet-official.wiki", // /ads.html
  "angolar.zeidaesparidsshi.cfd", // popunder (config com "s"/"b", como o hartlysiegeractos)
  "smockeddesmoid.qpon", // /cuid/?f= — click-catcher do popunder
  "horefund.com", // ax.horefund.com — popunder
  "ailettefritts.com", // ey.ailettefritts.com — popunder
  "google-analytics.com", // region1.google-analytics.com/g/collect — tracking
  "googletagmanager.com", // gtm.js — tracking

  // --- Medidos no VidRift e no VixSrc a 2026-12-18 (dentro do iframe do
  //     Player; rede apanhada no Edge headless com o mesmo URL da app) ---
  // VidRift: o <script> do <head> (kappascurrane.rest, com fallback em
  // sebundydis.com) carrega o motor de anuncios; dai saem os popunders
  // (eryngosseamrog.cyou e eideticappealsoreodon.cfd), o intellipopup.com,
  // o tracking usrpubtrck.com e o yamaexchange.com. O s8ey.com/afu.php foi o
  // anuncio que abriu ao clicar no centro do iframe. O CDN do video
  // (hscow.com, darkbright6.top, grey58.top) NAO se bloqueia — ver NEVER_BLOCK.
  "kappascurrane.rest", // ew.kappascurrane.rest — script de anuncios do <head>
  "sebundydis.com", // oe.sebundydis.com — fallback do mesmo script
  "eryngosseamrog.cyou", // /cuid/?f= — click-catcher do popunder
  "eideticappealsoreodon.cfd", // raider.eideticappealsoreodon.cfd — config do popunder
  "intellipopup.com", // www.intellipopup.com e intellipopup.com — popunder
  "usrpubtrck.com", // /ut/hb.php — tracking de anuncios
  "yamaexchange.com", // /script/suurl5.php — troca de anuncios
  "s8ey.com", // /afu.php — redirecionamento de anuncio
  // VixSrc: o embed traz o script de anuncios spbgc.com (tag.min.js), que
  // pede my.rtmark.net e bef77.com, e o analytics.vixcloud.cc (script + fetch).
  // O video/legendas saem de vix-content.net e vixsrc.to — ver NEVER_BLOCK.
  "spbgc.com", // tag.min.js — tag de anuncios
  "my.rtmark.net", // gid.js — rede de anuncios
  "bef77.com", // /5/<zone>/ — rede de anuncios
  "analytics.vixcloud.cc", // script.js + /api/event — tracking (nao e' o video)
];

// Dominios que NUNCA podem ser bloqueados, porque o video deixaria de passar.
// Nao e' preciso agora (a lista de anuncios nao os toca), mas fica como rede de
// seguranca caso se mexa na lista de cima.
const NEVER_BLOCK = [
  "127.0.0.1",
  "localhost",
  "workers.dev", // fetch.streaming-1.workers.dev = proxy do stream do vidnest
  "ani.zip", // api.ani.zip = mapeamento AniList -> backend do player
  "vidnest.fun",
  // CDN de video/legendas do MegaPlay (medido a 2026-10-04). Os subdominios
  // mudam de serie para serie (hd3x5., cl1bh., gnze8., 9lc74., cf16y.), por isso
  // fica o sufixo. upcloud.animanga.fun e o proxy que o VidNest usa para as
  // legendas. Se um dia o video deixar de passar, e' aqui que se mete o dominio
  // que aparecer no log de bloqueios.
  "megaplay.buzz",
  "animanga.fun",
  "stellarfrontier.world",
  "lunarfrontier.website",
  "phantomharbor.website",
  "phantomharbor.space",
  "silentvoyage.space",

  // --- Cadeia do vidcore.org (medida a 2026-10-06) -----------------------------
  // CUIDADO: estes nomes parecem anuncios ("downloadhub", "vidzen", "shrink") e
  // NAO sao. Sao o que resolve e entrega o stream. Bloquear qualquer um deles
  // deixa o player preto sem dar erro. `scripts/testar-adblock.cjs` verifica
  // esta lista de tempos em tempos.
  "tropascdn.click", // master.m3u8 + segmentos video/MP2T do vidnest.pro (2026-12-06)
  "thesubtitledb.org", // api./files.thesubtitledb.org = legendas
  "vdrk.site", // sub.vdrk.site = legendas; cache.vdrk.site = cache
  "movish.to", // player-sources, a fonte de verdade dos mirrors
  "downloadhub4u.xyz", // /proxy.php?url=... — o proxy que traz o stream
  "vidzen.fun", // /api/sources — lista de servidores alternativos
  "vidrack.created.app", // /api/sources/videasy — outra lista de servidores
  "cinextream.cc", // ddl.cinextream.cc — servidor de video
  "codetabs.com", // api.codetabs.com — proxy para o HLS
  "corsproxy.io", // proxy do HLS
  "jsdelivr.net", // cdn.jsdelivr.net/npm/hls.js — o motor de reproducao
  "instafashion662-3d4.workers.dev", // worker que serve os segmentos

  // --- Cadeia do VidRift e do VixSrc (medida a 2026-12-18) -------------------
  // O VidRift entrega o video em img1.hscow.com e as miniaturas em
  // img.hscow.com; no HTML tambem aparecem os CDNs darkbright6.top (legendas)
  // e grey58.top (HLS). O VixSrc entrega o HLS e as miniaturas em
  // vix-content.net e o proprio site/API em vixsrc.to. Nada disto pode ser
  // bloqueado, mesmo que alguem acrescente um nome parecido aos AD_HOSTS.
  "hscow.com",
  "darkbright6.top",
  "grey58.top",
  "vix-content.net",
  "vixsrc.to",

  // !!! NAO bloquear `.cfd` nem `.qpon` por TL. !!!
  // O VidLove (player.vidlove.cc) entrega os segmentos de video atraves de
  // `a2.<palavra-aleatoria>.cfd/api?d=...`, e a palavra muda de sessao para
  // sessao. Ou seja: o video da alguns domios `.cfd` que sao, ao mesmo tempo, de
  // anuncios. Ja bloqueia-se o `kirpankinky.cfd` e o `ceriphtibbit.cfd` pelo
  // nome EXACTO, e e' assim que tem de continuar: pelo TLD inteiro matava-se o
  // video sem o utilizador ver porque.
];

const BLOCK_ALL =
  process.env.MEIDA_BLOCK_ALL_ADS === "1"; // testes: "1" = bloqueia tudo

// O hostname termina EXACTAMENTE na entrada (ou e' igual)? Evita bloquear
// "popcash.net.ko.example.com" e "naoehpopcash.net".
function isAdHost(hostname, entry) {
  return hostname === entry || hostname.endsWith("." + entry);
}

// Devolve o hostname a que um pedido deve ser bloqueado, ou null.
function adHostFor(rawUrl) {
  if (BLOCK_ALL) return "*";
  let host;
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (!host) return null;
  if (NEVER_BLOCK.some((safe) => host === safe || host.endsWith("." + safe))) return null;
  return AD_HOSTS.find((entry) => isAdHost(host, entry)) || null;
}

// Instala o bloqueio na sessao dada (normalmente a default). `logger` recebe
// cada bloqueio, para se poder ver o que apanhou. Idempotente.
function installAdBlock(winSession, logger) {
  if (!winSession || !winSession.webRequest) return 0;
  if (winSession.__meidaAdBlock) return 0;

  winSession.webRequest.onBeforeRequest({ urls: ["*://*/*"] }, (details, callback) => {
    const host = adHostFor(details.url);
    if (!host) return callback({ cancel: false });
    if (logger) logger(host, details.url, details.referrer || details.initiator);
    callback({ cancel: true });
  });

  winSession.__meidaAdBlock = true;
  return AD_HOSTS.length;
}

module.exports = { installAdBlock, adHostFor, AD_HOSTS, BLOCK_ALL };
