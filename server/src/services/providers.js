/**
 * Templates de URL de embed dos providers.
 *
 * IMPORTANTE: estes sites mudam de dominio/formato com frequencia. Quando um
 * deixar de funcionar, ajusta SO aqui. Placeholders disponiveis:
 *   {tmdb} {imdb} {season} {episode}
 *
 * Cada provider define `movie` e `tv`. Se nao suportar series, deixa `tv: null`.
 */
export const PROVIDERS = [
  // Ordem = preferência (a 1ª viva é a fonte default). O MoviesAPI passou a ser
  // o primeiro a 2026-11-07, quando o VidAPI ficou em baixo (ver a entrada no
  // fim da lista). Velocidades medidas a 2026-08-02 (filme Inception + série
  // Luke Cage): moviesapi 123ms, vidlink 203ms, 2embed 210ms, superembed
  // 229ms, smashystream 290ms; vidapi 128ms antes de cair.
// Removidos: megaembed (mgeb.top) — 2280ms no filme (~10x mais lento) e serve
  // áudio PT-BR via Superflix; vidfast — SPA que resolve o vídeo só no browser
// (a health-check passa mas o stream falhava nos testes).
// Substituído: 111movies — o domínio morreu (DNS caído) em 2026-10-06; ver o
// VidLove mais abaixo, que é o servidor de vídeo que ficou de pé.
  {
    // NATIVO de filmes/series: reproduzido pelo NOSSO player, nao num `<iframe>`.
    // E' o equivalente ao MegaPlay nativo do anime: legendas escolhiveis,
    // play/pausa que sincroniza no Watch Party e posicao no "Continua a ver".
    //
    // A extracao nativa usa so' a Cinejoy (ver `handlers/play.js`). O VidLink
    // saiu do caminho padrao a 2026-12-30 (D-47): `reproducao:vidlink` esta
    // `morreu` e o extractor so' dava HTML/MP4 429 ou DASH/HEVC 480p com Cookie
    // de edge que o player (hls.js) nao toca; sem reserva, uma falha da Cinejoy
    // cai logo no iframe em vez de esperar ~12 s pelo enc-dec.app. O provider
    // VidLink e o modulo `vidlinkNativo.js` ficam para quando ele voltar. O
    // fluxo da Cinejoy esta' descrito em `cinejoyNativo.js`.
    //
    // Se a extracao falhar, a fonte continua a aparecer: o frontend cai no
    // iframe do vidlink.pro (por isso o `movie`/`tv` sao a pagina do player e
    // nao um URL inventado). Nao usar a pagina da Cinejoy como fallback: um
    // dominio novo e' mais um sitio para partir.
    id: "filme-nativo",
    name: "Nativo (filmes/series, legendas)",
    native: true,
    movie: "https://vidlink.pro/movie/{tmdb}",
    tv: "https://vidlink.pro/tv/{tmdb}/{season}/{episode}",
  },
  {
    // VidNest (filmes/series). Medido a 2026-12-06 no browser em vidnest.pro:
    // `/movie/27205` (Inception) com duracao 8888 s e `/tv/1399/1/1` (Game of
    // Thrones S01E01) com 3697 s, a reproduzir.
    //
    // A 2026-12-30 o vidnest.pro passou a devolver Cloudflare 522 (origem em
    // baixo). O mesmo VidNest responde em vidnest.fun — o dominio que o
    // provider de anime ja usa — e `/movie/550` e `/tv/1399/1/1` dao 200 com a
    // pagina do titulo (route com o tmdbId). Verificado por HTTP; a reproducao
    // no browser depois da mudanca de dominio ainda nao foi medida.
    id: "vidnest",
    name: "VidNest (filmes/series)",
    movie: "https://vidnest.fun/movie/{tmdb}",
    tv: "https://vidnest.fun/tv/{tmdb}/{season}/{episode}",
  },
  {
    // VidRift: player unico para filmes, series e anime (por TMDB ou AniList).
    // Medido a 2026-12-18 no Edge headless (Fight Club 550 e Game of Thrones
    // 1399 S1E1): video a tocar a 720p, duracao certa (8348 s e 3696 s), com
    // qualidades, servidores e legendas dentro do proprio player. `sub=pt`
    // liga as legendas em portugues quando existirem.
    // O 403 a um fetch normal ("Embed this page in an iframe.") e' de
    // proposito: o health-check reconhece-o como player a funcionar (ver
    // `probe` em providerHealth.js).
    id: "vidrift",
    name: "VidRift",
    movie: "https://embed.vidrift.net/embed/movie/{tmdb}?sub=pt",
    tv: "https://embed.vidrift.net/embed/tv/{tmdb}/{season}/{episode}?sub=pt",
  },
  {
    // VixSrc: embed por TMDB ou IMDb, com player proprio. Medido a 2026-12-18
    // no Edge headless: Fight Club (550) e Game of Thrones (1399 S1E1) a
    // tocarem a 720p, duracao certa. As cores acompanham o acento da app.
    id: "vixsrc",
    name: "VixSrc",
    movie: "https://vixsrc.to/movie/{tmdb}?primaryColor=c90303&secondaryColor=170000",
    tv: "https://vixsrc.to/tv/{tmdb}/{season}/{episode}?primaryColor=c90303&secondaryColor=170000",
  },
  {
    // VidLink: HTTP 200, mas a reproducao REAL falha (medido a 2026-12-30, D-47).
    // O player no Electron/Chromium pede /api/b/... com
    // `X-Playback-Environment: hls`; no filme 550 a API (`sourceId: mwVault`)
    // devolve as 3 qualidades em fzmovies.net (pagina HTML de dominio
    // estacionado no parklogic, bloqueada pelo Chromium com ERR_BLOCKED_BY_ORB),
    // nao um video. Com `dash-hevc`/`webkit` a API devolve DASH/HEVC 480p
    // (`.mpd` no sbcdn7.hakunaymatata.com, com `requiresProxy` e Cookie de
    // `playlistHeaders` obrigatorio: sem Cookie 403, com Cookie 200
    // `application/octet-stream`), que exigiria dash.js e HEVC; o player so'
    // tem hls.js e o extractor fixa `X-Playback-Environment: hls` e recusa
    // DASH/`.mpd`. Na serie 1399 S1E1 devolve mp4 h265 em
    // bcdn.hakunaymatata.com, mas o player reescreve para
    // surge.flooderrr.store, que responde HTTP 428. Fica na lista (D-10): o
    // estado HTTP continua vivo e o registo esta em
    // fixtures/externos/players/vidlink.json (meta.reproducao). Nao remover
    // sem nova medicao; nao e' reserva nativa de `filme-nativo` (D-47).
    id: "vidlink",
    name: "VidLink",
    movie: "https://vidlink.pro/movie/{tmdb}?autoplay=true",
    tv: "https://vidlink.pro/tv/{tmdb}/{season}/{episode}?autoplay=true",
  },
  {
    // VidCore: API de embed dedicada a developers (Next.js, docs oficiais),
    // player HLS multi-servidor com failover e subtitulos. Adicionado a
    // 2026-08-02 (probe: 145-420ms, sem Turnstile, sem XFO/COEP, formato TMDB).
    // Nota: o stream resolve-se via JS client-side (SPA), o health-check valida
    // só a página — o auto-fallback de 15s do player cobre falhas de stream.
    id: "vidcore",
    name: "VidCore",
    movie: "https://vidcore.org/embed/movie/{tmdb}?autoPlay=true",
    tv: "https://vidcore.org/embed/tv/{tmdb}/{season}/{episode}?autoPlay=true",
  },
  {
    id: "2embed",
    name: "2Embed",
    movie: "https://www.2embed.cc/embed/{tmdb}",
    tv: "https://www.2embed.cc/embedtv/{tmdb}&s={season}&e={episode}",
  },
  {
    // Removidos os providers da familia VidSrc (vidsrc.cc/.to/.su) e o embed.su:
    // davam "media unavailable" e/ou eram bloqueados por DNS em alguns ISPs (PT),
    // o que obrigava cada utilizador a trocar de DNS. Ficam so os que funcionam
    // sem mexer em nada.
    // Adicionado a 2026-07-31 (testado: responde com o player, formato TMDB).
    // SuperEmbed usa query string; os outros usam path igual aos restantes.
    id: "superembed",
    name: "SuperEmbed",
    movie: "https://multiembed.mov/?video_id={tmdb}&tmdb=1",
    tv: "https://multiembed.mov/?video_id={tmdb}&tmdb=1&s={season}&e={episode}",
  },
  {
    // SMASHYStream (embed.smashystream.com, player "AnyEmbed"): anuncia legendas
    // em multiplos idiomas. Adicionado a 2026-07-31 (responde 200 com player).
    // A familia VidSrc (vidsrc.fyi/.sbs -> vsembed.ru/.su) nao foi readicionada:
    // e o mesmo backend que ja foi removido por "media unavailable" e bloqueios
    // de DNS em alguns ISPs de Portugal.
    id: "smashystream",
    name: "SMASHYStream",
    movie: "https://embed.smashystream.com/playere.php?tmdb={tmdb}",
    tv: "https://embed.smashystream.com/playere.php?tmdb={tmdb}&season={season}&episode={episode}",
  },
  {
    // VidLove. Substitui o 111Movies (2026-10-06).
    //
    // O 111movies.com morreu: o DNS do proprio dominio deixou de responder
    // (EAI_AGAIN / "falha do servidor DNS"), por isso QUALQUER url dava erro de
    // rede — e nao de pagina de erro, que e pior, porque o health-check via
    // timeout e nao via "esta morto".
    // A 2026-12-18 o player.vidlove.cc voltou a dar EAI_AGAIN (o dominio morreu
    // outra vez). Fica no fim da lista (pode voltar), mas o health-check
    // marca-o como em baixo e o seletor poe as fontes mortas no fim.
    //
    // O que o substituiu e' o servidor de video do proprio 111Movies, que
    // continua vivo em player.vidlove.cc e tem o MESMO formato de url. Medido
    // a 2026-10-06 com Fight Club (2h19, duracao correcta) e Inception:
    //   - movie: /embed/movie/{tmdb}       200, 69-122ms
    //   - tv:    /embed/tv/{tmdb}/{s}/{e}  200
    //   - traz legendas, Chromecast e picture-in-picture
    //
    // Duas coisas a saber antes de mexer aqui:
    //   - NAO arranca sozinho. O elemento <video> so existe DEPOIS de carregar
    //     no play, por isso `?autoPlay=true` nao chega: quem resolve e' o
    //     botao do player. Como o iframe dispara `load` assim que a pagina
    //     carrega, o aviso "a carregar" da app desaparece logo (certo) e o
    //     utilizador ve o botao de play.
    //   - O STREAM passa por um dominio de anuncios: os segmentos vao para
    //     `a2.<palavra>.cfd/api?d=...`, com a palavra a mudar de sesso para
    //     sesso. Por isso NUNCA adicionar `.cfd` a lista de anuncios — o
    //     video deixava de passar. (Ver electron/adblock.cjs.)
    id: "vidlove",
    name: "VidLove",
    movie: "https://player.vidlove.cc/embed/movie/{tmdb}",
    tv: "https://player.vidlove.cc/embed/tv/{tmdb}/{season}/{episode}",
  },
  {
    // VidAPI (vidapi.xyz e vidapi.site, os dois dominios oficiais). EM BAIXO a
    // 2026-11-07: o /embed devolve **HTTP 200** com a pagina
    // "404 — Page Not Found" para TODOS os titulos — incluindo os exemplos da
    // propria homepage (/embed/movie/1184918, The Wild Robot). Como o status e'
    // 200, o health-check antigo nao o apanhava e ele continuava a ser a fonte
    // default, por isso o utilizador via o 404 dentro do player.
    //
    // Fica no FIM (e nao apagado) porque, tal como o MegaPlay, pode voltar. Se
    // voltar a servir video, sobe-se na lista outra vez. A entrada
    // "404 — page not found" em DEAD_HINTS (providerHealth.js) faz o check
    // marca-lo como morto mesmo com o status 200.
    id: "vidapi",
    name: "VidAPI",
    movie: "https://vidapi.xyz/embed/movie/{tmdb}",
    tv: "https://vidapi.xyz/embed/tv/{tmdb}/{season}/{episode}",
  },
];

/**
 * Providers DEDICADOS a anime, por id do MyAnimeList ({mal}) ou do AniList
 * ({anilist}, ver `idType`) + episodio ({ep}) + audio ({audio} = "sub" ou "dub").
 * Permitem escolher legendado vs dobrado, o que os providers normais (via TMDB)
 * nao permitem.
 *
 * A ordem e preferencia: o 1º que responde e a fonte default do anime.
 */
export const ANIME_PROVIDERS = [
  // Historico dos removidos (nao voltar a adicionar sem verificar):
  //  - MegaPlay: removido em 2026-07-31 porque os endpoints /stream/... devolviam
  //    erro 410 para todos os titulos. VOLTOU a 2026-10-04 (ver entrada abaixo) —
  //    o que ensina a nao dar um provider como morto sem voltar a testar.
  //  - VidPlus (player.vidplus.to): 403 mesmo na raiz e redundante com o
  //    MegaVid (ambos usam ids do AniList) (2026-07-31).
  //  - VidLink (anime): nao devolvia fontes (resolucao de stream no cliente
  //    devolvia url=undefined). Fica so para filmes/series (2026-07-31).
  //  - MegaVid (megavid.buzz), as DUAS entradas "MegaVid (anime)" e "MegaVid 2
  //    (anime)": removidas a 2026-10-04. O /mal/ e o /ani/ passaram a devolver
  //    a MESMA pagina byte a byte (31253 bytes, titulo "KissKH Player"), ou
  //    seja as duas fontes eram o mesmo player em duplicado. Esse player e
  //    servido pelo CDN do Teniacites e so traz legendas para copias em cache
  //    (o proprio player diz "subtitle tracks ... only for OUR cached copies"),
  //    pelo que os episodios mais recentes ficavam sem legendas, e vinha com
  //    anuncios/tracking (Histats). Ficou so o VidNest, que passou para 2.a
  //    posicao quando o MegaPlay voltou (ver entrada abaixo).
  //  - VidSrc.cc (anime): removido junto com a familia VidSrc (ver PROVIDERS).
  {
    // MegaPlay NATIVO — a MESMA fonte de cima, mas reproduzida pelo nosso
    // player em vez de dentro de um iframe.
    //
    // Aparece como entrada SEPARADA de propósito: o utilizador escolhe. Sao
    // tres coisas que o iframe nao da':
    //   - as legendas sao as do MegaPlay em claro (`.vtt`), escolhiveis;
    //   - o play/pausa sincroniza no Watch Party (um iframe cross-origin nao
    //     deixa passar o `postMessage`);
    //   - a posicao entra no "Continua a ver" (o player e' nosso).
    //
    // Como fica no mesmo lugar da lista (mesmo `idType` e mesma posicao), quem
    // quise so' o iframe tem-no logo a seguir — e `native: true` e' o que diz
    // ao frontend para ir buscar o m3u8 em vez de meter isto num `<iframe>`.
    //
    // **O nome diz COMO se ve**, e nao que tipo de titulo e': o outro chama-se
    // "MegaPlay (anime)" e os dois sao de anime, portanto os dois nomes eram
    // quase iguais e nao se sabia qual era qual. No ecrã da fonte e' impossivel
    // distinguir "o nativo" de "o iframe" — que e' justamente a duvida que a
    // pessoa tem quando uma das duas funciona e a outra nao.
    id: "megaplay-anime-nativo",
    name: "MegaPlay (nativo, legendas)",
    idType: "anilist",
    native: true,
    url: "https://megaplay.buzz/stream/ani/{anilist}/{ep}/{audio}",
  },
  {
    // MegaPlay (megaplay.buzz), a fonte principal de anime. Verificada a
    // 2026-10-04 no browser: o video carrega e reproduz a 1920x1080, no sub E no
    // dub, e traz legendas COMPLETAS (o .vtt do ep 1 do One Piece tem 285 blocos
    // de texto) — que era exactamente a queixa sobre o MegaVid, cujas legendas
    // so existiam para copias em cache.
    //
    // E o mais limpo de todos os providers de anime medidos: em 12 s de
    // reproducao e com cliques (que e o que dispara popunders) so pediu
    // segmentos de video. O unico pedido de terceiros e "statlytic.net"
    // (estatisticas), que esta no electron/adblock.cjs.
    //
    // Avisos:
    //  - EXIGE um header Referer (sem ele devolve a pagina "Error - MegaPlay").
    //    Qualquer iframe envia, por isso na app funciona sempre; a health-check
    //    manda o referer do proprio site (ver probe() em providerHealth.js).
    //  - A rota /ani/ (AniList) e a /mal/ (MAL) nao sao iguais: cada uma falha
    //    em titulos que a outra resolve (o Solo Leveling so na /ani/, o Dandadan
    //    so na /mal/). Usamos so a /ani/ para nao voltar a mostrar o mesmo
    //    episodio duas vezes na lista, como aconteceu com o "MegaVid 1 e 2".
    //  - As legendas vem emingles.
    id: "megaplay-anime",
    name: "MegaPlay (anime, iframe)",
    idType: "anilist",
    url: "https://megaplay.buzz/stream/ani/{anilist}/{ep}/{audio}",
  },
  {
    // VidRift (anime): pela rota AniList, redireciona para a ficha TMDB e toca
    // no player unico (servidores, qualidades e legendas). Medido a 2026-12-18:
    // One Piece ep 1 (AniList 21) tocou a 1080p com a duracao certa (1478 s).
    // `sub=pt` liga as legendas em portugues; `dub=1` arranca no audio dobrado
    // (ingles) quando o utilizador escolheu dub.
    id: "vidrift-anime",
    name: "VidRift (anime)",
    idType: "anilist",
    url: "https://embed.vidrift.net/embed/anilist/{anilist}/{ep}?sub=pt",
    urlDub: "https://embed.vidrift.net/embed/anilist/{anilist}/{ep}?sub=pt&dub=1",
  },
  {
    // VidNest: player embed no formato /anime/{anilist}/{ep}/{audio} (sub/dub).
    // Verificado a 2026-10-04 no browser: o video carrega e reproduz, mas a faixa
    // de legendas vem DESLIGADA (track kind="captions" com mode="disabled"), ao
    // contrario do MegaPlay — e o utilizador tem de a ligar a mao. Fica como
    // segunda opcao porque o MegaPlay nem sempre tem o episodio.
    //
    // ATENCAO: NAO e' um provider "limpo". Carrega ads por JS em runtime (popunder
    // + mintads/bounceExchange/bdpcmd), so que nao aparecem no HTML inicial e o
    // health-check nao os ve. Sao barrados pelo electron/adblock.cjs. Nao ha
    // provider de anime gratis sem ads — o MegaVid era exatamente o mesmo
    // problema, mas pior (o player ERA o site de anuncios) e sem legendas.
    //
    // So aceita o caminho /anime/ com id do AniList (/mal/ e /ani/ devolvem 404),
    // por isso o id do AniList e obrigatorio; ver sources.js, que o resolve via
    // malToAnilist quando o catalogo so tem o id do MAL.
    id: "vidnest-anime",
    name: "VidNest (anime)",
    idType: "anilist",
    url: "https://vidnest.fun/anime/{anilist}/{ep}/{audio}",
  },
];

// O MoviesAPI esteve em 1.o lugar ate' 2026-11-07. A 2026-12-06 o dominio
// deixou de resolver (ENOTFOUND em `moviesapi.to` e `vidspark.to`, o destino do
// 302 que ele fazia no iframe), por isso desceu para o fim em vez de ser
// apagado: e' o mesmo criterio do VidAPI e do MegaPlay, que voltaram.
export const PROVIDER_MOVIESAPI = {
  id: "moviesapi",
  name: "MoviesAPI",
  movie: "https://moviesapi.to/movie/{tmdb}",
  tv: "https://moviesapi.to/tv/{tmdb}-{season}-{episode}",
};

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ""
  );
}

/**
 * Fontes de anime (sub/dub) por id do MAL. `episode` default 1 (filmes de anime).
 */
export function buildAnimeEmbedSources({ mal, anilist, episode, audio }) {
  if (!mal && !anilist) return [];
  const dub = audio === "dub";
  const vars = {
    mal,
    anilist,
    ep: episode || 1,
    audio: dub ? "dub" : "sub",
  };
  return ANIME_PROVIDERS
    // So inclui um provider se tivermos o id que ele precisa.
    .filter((p) => (p.idType === "anilist" ? anilist : mal))
    .map((p) => ({
      provider: p.id,
      name: p.name,
      embedUrl: fill(dub && p.urlDub ? p.urlDub : p.url, vars),
      // `native: true` diz ao frontend que esta fonte NAO vai para um
      // `<iframe>`: ele pede o m3u8 ao servidor (`/api/anime/megaplay`) e usa o
      // player proprio. Sem esta flag o frontend nao tem como saber.
      ...(p.native ? { native: true } : null),
    }));
}

/**
 * Constroi a lista de fontes de embed para um titulo.
 * @param {{type:"movie"|"tv", tmdb:string|number, imdb?:string, season?:number, episode?:number}} opts
 */
export function buildEmbedSources({ type, tmdb, imdb, season, episode }) {
  const vars = { tmdb, imdb, season, episode };
  const sources = [];
  // O MoviesAPI fica no fim sem estar na lista de cima (ver
  // `PROVIDER_MOVIESAPI`); entra aqui para nao desaparecer do seletor.
  for (const p of [...PROVIDERS, PROVIDER_MOVIESAPI]) {
    const template = type === "movie" ? p.movie : p.tv;
    if (!template) continue;
    if (type === "tv" && (season == null || episode == null)) continue;
    sources.push({
      provider: p.id,
      name: p.name,
      embedUrl: fill(template, vars),
      // `native: true` diz ao frontend que esta fonte NAO vai para um iframe:
      // ele pede o video ao servidor (ver `/api/nativo`). `nativeParams` leva o
      // que o extrator precisa — assim o frontend nao tem de saber qual e' o
      // provider nativo nem que parametros ele quer.
      ...(p.native
        ? {
            native: true,
            nativeParams: {
              type,
              tmdb: String(tmdb),
              // O `imdb` e' o que o OpenSubtitles usa para completar as
              // legendas quando a fonte nao traz portugues (ver `filmeNativo`).
              ...(imdb ? { imdb: String(imdb) } : null),
              ...(type === "tv"
                ? { season: String(season), episode: String(episode) }
                : null),
            },
          }
        : null),
    });
  }
  return sources;
}
