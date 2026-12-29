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
- Se faltar a chave de um provider, essa sonda fica `saltado` e não falha.

O exit code é 1 quando há pelo menos um problema (`mudou` ou `morreu`) e 0
quando está tudo OK.

## GitHub Action

`.github/workflows/sonda-externos.yml` corre todos os dias às 06:17 UTC (e à
mão via `workflow_dispatch`) em `ubuntu-latest`, sem `npm ci`, sem o servidor
e sem o FadeHost. Usa os secrets `TMDB_API_KEY`/`TMDB_ACCESS_TOKEN` e
`OPENSUBTITLES_API_KEY` (opcionais: sem eles essas sondas ficam saltadas).

Quando a sonda falha, o passo seguinte procura uma issue aberta com o título
`Sonda de APIs externas: provider mudou ou morreu`; se existir, comenta com o
relatório, senão cria a issue. O job fica vermelho para não passar despercebido.

Depois de confirmar uma mudança real, regravar as fixtures e rever o diff.
O teste offline correspondente é `scripts/testar-fixtures-externas.mjs`
(camada `rapido`).
