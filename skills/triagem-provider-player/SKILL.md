---
name: triagem-provider-player
description: Triagem de um titulo ou episodio que nao reproduz ou que salta de fonte no player MEIDA. Segue a fonte escolhida, o health-check e o caminho nativo antes de mexer em providers, sem adivinhar dominios.
---

# Triagem de provider/player

## Quando usar

- Um filme, serie ou anime fica sem fontes ou nao abre no player.
- O player troca de fonte sozinho, fica em erro ou o nativo falha.
- O health-check diz uma coisa e o utilizador ve outra.

## 1. Identificar o caso

Guardar antes de mexer:

- tipo (`movie`, `tv`, `anime`), id TMDB/MAL/AniList, temporada, episodio e audio;
- fonte que o player escolheu (ou que devia escolher), e se o modo era
  automatico ou manual;
- mensagem exata do ecra e o pedido `/api/sources` que falhou.

O health-check do nativo e o do iframe sao coisas diferentes: uma pagina HTTP
200 nao prova que o nativo extrai e desencripta o video. As duas entradas do
MegaPlay tambem tem estado proprio.

## 2. Ver o que o servidor registou

Os logs JSONL ficam em `server/data/logs/` (ou `<DB_DIR>/logs/`). Para erros do
browser/Electron:

```bash
node scripts/resumir-erros-cliente.mjs
node scripts/resumir-erros-cliente.mjs server/data/logs/2026-12-29.log
```

Procurar tambem falhas de `provider`, `sources`, `proxy` e timeouts no log do
processo/servidor. Nao colar tokens nem query strings em issues ou respostas.

## 3. Testes focados (sem rede externa primeiro)

```bash
node scripts/testar-health-nativo.mjs
node scripts/testar-nativo-motivo.mjs
node scripts/testar-provider-vidapi.mjs
node scripts/testar-fonte-lembrada.mjs
node scripts/testar-player-fonte.mjs
node scripts/testar-fontes-anime.mjs
```

- A ordem em `server/src/services/providers.js` e a preferencia: a 1.a viva e a
  fonte por omissao. Mortos ficam no fim, nao se apagam.
- `motivoDePaginaMorta` tem marcadores exatos (`DEAD_HINTS`): uma pagina de erro
  pode vir com HTTP 200.
- Ao mudar as regras de saude, mudar a `CACHE_KEY` (`provider-health-5`) para
  nao esperar 6 h pela cache antiga.
- O limite de fontes/health e a seguranca do proxy seguem a skill 9 de
  `SKILLS.md` (SSRF, redirects, assinatura).

## 4. Diagnostico ao vivo (so quando for preciso)

Os scripts de rede ja tem prazo e `AbortSignal`; usar os existentes em vez de
inventar pedidos soltos:

```bash
node scripts/diagnostico-megaplay.mjs "https://megaplay.buzz/stream/ani/<anilistId>/<ep>/sub"
node scripts/testar-megaplay.mjs
node scripts/testar-anikoto.mjs
node scripts/testar-fontes-anime.mjs
```

- Nao adivinhar dominios novos nem escrever scrapers paralelos. Medir a fonte
  real e confirmar o contrato (pagina -> getSources/enc -> playlist -> 1.o
  segmento) antes de alterar codigo.
- Um 403/404 de um embed pode ser embed morto; um timeout pode ser rede lenta.
  Distinguir os dois no veredito.

### Reproducao real (Electron escondido)

Uma pagina HTTP 200 nao prova que o video toca. Para confirmar filme e serie
sem abrir a app a mao:

```bash
node scripts/verificar-reproducao.mjs --id=<provider>
node scripts/verificar-reproducao.mjs --id=filme-nativo,megaplay-anime-nativo
node scripts/verificar-reproducao.mjs
```

- Abre o Electron escondido com o adblock da app e o player num iframe como no
  `Player.jsx`; le o `<video>` por `executeJavaScript` (espera ate 30 s) e mede
  `duration`, `readyState` e `currentTime` (duracao >= 60 s, `readyState` 4,
  avanco >= 1 s, sem pausa).
- So' conta um `<video>` com duracao >= 60 s (um anuncio curto nao prende o
  candidato); a janela de 4 s so' comeca com `readyState` 4 e o tempo a avancar.
  Falhas transitorias sao repetidas uma vez no fim e cada Electron usa um
  perfil temporario proprio, para ser estavel com copias em paralelo.
- **Nao usar CDP/DevTools** para isto: o VidNest expulsa para `about:blank`
  quando os deteta. O motor nao abre DevTools nem liga o debugger.
- `saltado` num desafio anti-bot (Cloudflare Turnstile dentro do iframe, como
  no SuperEmbed) nao e' prova de que morreu; `video sem duracao` ou sem
  `<video>` depois da espera e' falha real.
- Em falha, o motivo mostra a causa tecnica: URL do `<video>` sem query string,
  host, estado HTTP e `content-type` do pedido de midia, erro de rede (ex.:
  `net::ERR_BLOCKED_BY_ORB`, HTTP 428) e erro do proprio `<video>`.
- Tambem testa os leitores nativos: `filme-nativo` (so' Cinejoy; o VidLink
  saiu do caminho padrao, D-47) e `megaplay-anime-nativo` (One Piece 21, ep 1).
  A ponte extrai o
  stream com as funcoes do servidor e o motor toca-o com `hls.js` e um proxy
  local (Referer/Origin e playlists reescritas).
- O extrator nativo do VidLink (fora do caminho padrao) fixa
  `X-Playback-Environment: hls` e recusa fontes falsas e DASH/HEVC (`.mpd`):
  valida URL HTTPS (sem caminho de pagina HTML e sem `.mpd`), `content-type`
  (recusa `text/html`, JSON e XML) e erros HTTP antes de aceitar uma qualidade.
  Devolve `sem_video` e o player cai no iframe em vez de abrir um ecra preto.
- A sonda diaria `scripts/sondar-externos.mjs` corre esta verificacao depois do
  HTTP para os players vivos (iframes nao nativos e leitores nativos);
  `--sem-reproducao` desliga-a.

## 5. Confirmar no browser, se o sintoma for visual/player

```bash
npm run abrir:local
# ou o fumo automatico:
npm run test:fumo
```

Confirmar que a fonte escolhida e a esperada, que o fallback automatico so
troca quando deve e que o modo manual nao troca sozinho. Se nao viste o ecra,
dizer isso no resumo.

## Condicao de paragem

- Causa identificada com evidencia (fonte viva/morta, resposta do health,
  extraccao nativa, playlist/segmento ou erro do browser/Electron).
- Teste focado que reproduz o caso passa (e falha sem a correcao, quando for
  possivel).
- Nenhum dominio, provider ou dado real foi alterado sem pedido.
