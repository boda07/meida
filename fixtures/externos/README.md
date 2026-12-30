# Fixtures das APIs externas

Respostas reais gravadas de TMDB, Jikan/Tenrai, AniList, OpenSubtitles,
MegaPlay, Anikoto e dos players. Servem para os testes correrem **sem rede** e
para a sonda agendada detectar quando um provider muda ou morre.

## Formato

Cada ficheiro e' um JSON com dois campos:

```json
{
  "meta": {
    "provider": "tmdb",
    "metodo": "GET",
    "url": "https://api.themoviedb.org/3/movie/550?...",
    "gravadoEm": "2026-12-28T23:45:30.500Z",
    "origem": "API TMDB",
    "status": 200
  },
  "corpo": {}
}
```

- `corpo` e' a resposta real: objeto JSON ou texto (HTML do MegaPlay/players).
- Os HTML dos players ficam em `players/<id>.json`, um por provider de
  `providers.js` (filmes, séries, anime e MoviesAPI). Quando a página tem mais
  de 200 000 caracteres, o `corpo` e' truncado e `meta.truncado` fica `true`
  (o estado vivo/morto classifica-se na mesma).
- Nenhuma chave ou token e' guardado nas fixtures.

## Ficheiros

| Fixture | Conteúdo |
| --- | --- |
| `tmdb-filme-550.json` | `GET /movie/550` (pt-PT, `external_ids,credits,images`) |
| `tmdb-serie-1399.json` | `GET /tv/1399` (pt-PT, `external_ids,credits,images`) |
| `jikan-anime-21.json` | `GET https://api.tenrai.org/v1/anime/21/full` (schema Jikan v4) |
| `anilist-media-21.json` | `POST https://graphql.anilist.co` (query completa de `getAnimeDetailsFromAnilist`) |
| `opensubtitles-tt0137523-pt-pt.json` | `GET /api/v1/subtitles?imdb_id=0137523&languages=pt-pt` |
| `megaplay-pagina.json` | página `https://megaplay.buzz/stream/ani/164212/1/sub` |
| `megaplay-fontes.json` | `GET /stream/getSources?id=7827` (`enc` cifrado + `tracks`) |
| `anikoto-recent.json` | `GET https://anikotoapi.site/recent-anime?page=1&per_page=20` |
| `anikoto-serie.json` | `GET https://anikotoapi.site/series/<id>` |
| `players/<id>.json` | HTML/erro real de cada player; `meta.estado` e' `vivo` ou `morto`, com `motivo` |

## Regravar

```bash
node scripts/sondar-externos.mjs --gravar
```

- Sem `server/.env`/variáveis de ambiente, o TMDB usa a última resposta real em
  `server/data/cache` (se existir); no GitHub Actions usa os secrets.
- O script carrega `server/.env` localmente quando existe, só para ler
  `TMDB_API_KEY`, `TMDB_ACCESS_TOKEN` e `OPENSUBTITLES_API_KEY`.
- Jikan tenta primeiro o Tenrai e usa o Jikan como backup (o mesmo que o
  servidor faz).
- A gravação não arranca o servidor nem chama o FadeHost.

## Sonda (comparação)

```bash
node scripts/sondar-externos.mjs
node scripts/sondar-externos.mjs --relatorio sonda-relatorio.json --markdown sonda-relatorio.md
```

Compara o contrato/resumo semântico de cada resposta real com a fixture:

- TMDB/Jikan/AniList/OpenSubtitles comparam campos estáveis (ids, títulos
  originais, contagem de temporadas, presença de créditos/imagens, etc.);
  popularidade, contagens e resultados voláteis ficam de fora.
- MegaPlay compara status, `data-id`, presença de `enc` e `tracks`.
- Anikoto compara a forma de `recent-anime` e `series` (não a lista do dia).
- Players comparam vivo/morto (e não o HTML nem os milissegundos). Um provider
  que estava vivo e agora está morto conta como problema; um que já estava
  morto na fixture continua OK enquanto a razão mudar de detalhe mas o estado
  for o mesmo.
- Em seguida, os players que responderam vivos passam pela reprodução real
  (abaixo): os iframes não nativos de filmes/séries e os leitores nativos
  (Cinejoy e MegaPlay). Cada um dá `reproducao:<id>`.
- Se faltar a chave de um provider, essa sonda fica `saltado` e não falha.

O exit code é 1 quando há pelo menos um problema (`mudou`, `morreu` ou
reprodução falhada) e 0 quando está tudo OK.

## Reprodução real (Electron)

Uma página HTTP 200 não prova que o vídeo toca. Depois de classificar os
players, a sonda testa um filme (TMDB 550) e uma série (1399, S1E1) em cada
provider de filmes/séries não nativo vivo, e também os leitores nativos:
filme/série (`filme-nativo`, só Cinejoy) e MegaPlay nativo (One Piece,
AniList 21, ep 1).

```bash
node scripts/verificar-reproducao.mjs                 # todos os alvos
node scripts/verificar-reproducao.mjs --id=vidnest     # um provider iframe
node scripts/verificar-reproducao.mjs --id=vidrift,vixsrc
node scripts/verificar-reproducao.mjs --id=filme-nativo,megaplay-anime-nativo
node scripts/sondar-externos.mjs --sem-reproducao      # sonda HTTP só
```

- Janela Electron escondida (`show: false`), `mute-audio`, autoplay permitido e
  o adblock real da app (`electron/adblock.cjs`). Os popups são negados e o topo
  não navega para fora do wrapper.
- O player é carregado num `<iframe>` servido por HTTP local
  (`http://127.0.0.1`), com as mesmas permissões do `Player.jsx`, e lido com
  `executeJavaScript`. **Sem CDP/DevTools**: o VidNest expulsa para
  `about:blank` quando os deteta.
- Os leitores nativos não usam iframe: a ponte extrai o stream com as mesmas
  funções do servidor (`extrairCinejoyNativo` e `extrairMegaPlayNativo`) e o
  motor toca-o numa página local com `<video>` +
  `hls.js` e um proxy local que põe o `Referer`/`Origin` e reescreve playlists
  HLS. O `hls.js` é devDependency da raiz para o motor o poder servir.
- O VidLink saiu do caminho nativo padrão (D-47): a ponte usa só a Cinejoy e,
  se falhar, devolve o erro sem esperar pelo VidLink. O extrator
  `vidlinkNativo.js` fica testado noutro sítio (`testar-vidlink-nativo.mjs`):
  fixa `X-Playback-Environment: hls`, valida o URL (só HTTPS, sem caminho de
  página HTML e sem `.mpd`), o `content-type` (recusa `text/html`, JSON e XML) e
  os erros HTTP, e recusa DASH/HEVC antes de sondar o CDN. Uma fonte falsa como
  `fzmovies.net` dá `sem_video` e o player cai no iframe, sem ecrã preto.
- O vídeo tem de ter duração ≥ 60 s (publicidade/preview não conta),
  `readyState` 4, avanço ≥ 1 s e não estar em pausa. O motor ignora vídeos
  curtos até aparecer um com duração de título, repete `play()` e clica no
  centro a cada 2,5 s enquanto não tocar, e só inicia a medição de 4 s depois de
  `readyState` 4 e o tempo a avançar. Espera até 30 s pelo candidato.
- Falhas transitórias (sem `<video>`, vídeo curto, `readyState` baixo, erro de
  rede ou HTTP 429) são repetidas uma vez no fim, com 2 s de pausa; falhas
  definitivas (HTML/JSON/XML com HTTP 200, HTTP ≥ 400 exceto 429, desafio
  anti-bot) não repetem. Cada execução do Electron usa um perfil temporário
  próprio (`userData`/`sessionData`), para várias cópias em paralelo não
  partilharem cache, cookies ou locks.
- Cada alvo vivo gera `reproducao:<id>`: `ok` com as durações, `morreu` se não
  reproduzir, ou `saltado` se houver um desafio anti-bot no browser (Cloudflare
  Turnstile, como no SuperEmbed dentro de iframe). Sem Electron, tudo fica num
  `saltado` agregado `reproducao` (o CLI manual sai com 2).
- Em falha, o motivo inclui a causa técnica: URL do `<video>` sem query string
  (para não guardar tokens assinados), host, estado HTTP e `content-type` do
  pedido de mídia, erro de rede (ex.: `net::ERR_BLOCKED_BY_ORB`) e erro do
  próprio `<video>` (ex.: `video sem duracao`).
- Alvos e ponte em `scripts/reproducaoPlayers.mjs`; regras puras
  (`vereditoReproducao`) em `server/src/services/providerRegras.js`; teste
  offline em `scripts/testar-reproducao.mjs` (camada `rapido`).

### Caso VidLink (2026-12-30)

O VidLink responde HTTP 200 (`meta.estado: "vivo"`), mas a reprodução real
falha nos dois alvos (o `<video>` fica sem duração):

- **Filme 550:** o player pede `/api/b/movie/<token>` com
  `X-Playback-Environment: hls` (o que o Chromium/Electron escolhe) e a API
  (`sourceId: mwVault`) devolve as 3 qualidades com
  `https://www.fzmovies.net/movie-Fight Club--hmp4.htm-h265`. É uma página HTML
  de domínio estacionado (redireciona para o parklogic) e o Chromium bloqueia o
  pedido de mídia com `ERR_BLOCKED_BY_ORB`; não é um vídeo. Com
  `X-Playback-Environment: dash-hevc` ou `webkit` a API devolve um DASH real no
  `sbcdn7.hakunaymatata.com`.
- **Série 1399 S1E1:** a API devolve mp4 h265 em `bcdn.hakunaymatata.com`, mas
  o player reescreve para o proxy `surge.flooderrr.store`, que responde HTTP
  428 (o CDN direto responde 429).

O provider **não é removido** (D-10/D-47). O estado HTTP continua `vivo`; o
registo fica em `meta.reproducao` de `players/vidlink.json` (preservado por
`--gravar`) e a sonda marca `reproducao:vidlink` como `morreu` até o provider
corrigir. O motivo da falha já mostra o URL do `<video>` sem query, o host e o
HTTP/erro de rede (por exemplo, `HTTP 428 (text/html)` na série e
`net::ERR_BLOCKED_BY_ORB` no filme).

**Cabeçalhos testados (2026-12-30):** com `X-Playback-Environment: webkit` ou
`dash-hevc` a API devolve DASH/HEVC 480p (`.mpd` com `hev1` + `mp4a.40.2` em
`sbcdn7.hakunaymatata.com`, `requiresProxy: true` e `playlistHeaders.Cookie`
obrigatório: sem Cookie HTTP 403, com Cookie HTTP 200
`application/octet-stream`). O player só tem `hls.js`; tocar isso exigiria
`dash.js`, guardar o Cookie de edge no proxy e descodificar HEVC. O extrator
fixa por isso `X-Playback-Environment: hls` (com `Referer`/`Origin` completos)
e recusa `type: "dash"` e URLs `.mpd` antes de sondar o CDN. O VidLink saiu do
caminho nativo padrão (`filmeNativo`/`probeNativoFilme` usam só a Cinejoy; a
ponte também): o URL HTML, `.mpd` e `text/html` são recusados
(`validarUrlVideo`/`validarTipoVideo`) e a rota devolve `native: false`. Para
repetir: `node scripts/verificar-reproducao.mjs --id=vidlink`.

## GitHub Action

`.github/workflows/sonda-externos.yml` corre todos os dias às 06:17 UTC (e à
mão via `workflow_dispatch`) em `windows-latest`, com `npm ci` só na raiz para
instalar o Electron e o `hls.js` (usado no teste dos leitores nativos), sem o
servidor e sem o FadeHost. Usa os secrets
`TMDB_API_KEY`/`TMDB_ACCESS_TOKEN` e `OPENSUBTITLES_API_KEY` (opcionais: sem
eles essas sondas ficam saltadas). O timeout é 30 min; a reprodução real dos
players vivos costuma levar 2 a 4 min.

Quando a sonda falha, o passo seguinte procura uma issue aberta com o título
`Sonda de APIs externas: provider mudou ou morreu`; se existir, comenta com o
relatório, senão cria a issue. O job fica vermelho para não passar despercebido.

Depois de confirmar uma mudança real, regravar as fixtures e rever o diff.
O teste offline correspondente é `scripts/testar-fixtures-externas.mjs`
(camada `rapido`).
