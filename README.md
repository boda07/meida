# MEIDA

Aplicação pessoal de filmes, séries e anime, inspirada no Stremio. Junta catálogo
TMDB e anime (Jikan/Tenrai, AniList), fontes de streaming em embeds e leitor
nativo, torrents com WebTorrent, legendas, biblioteca, histórico, estatísticas,
perfil social, comentários, notificações e Watch Party.

Existe em duas formas:

- **App desktop (Electron, Windows x64)** — instalável; o leitor nativo, os
  torrents e o Real-Debrid correm no PC. Os dados podem ficar neste computador
  ou num servidor partilhado.
- **Web/PWA** — interface no browser em <https://meida.onrender.com>,
  instalável como app. Os dados ficam no servidor de dados e o leitor nativo da
  web passa por esse servidor como relay.

As novidades de cada versão estão em [`CHANGELOG.md`](CHANGELOG.md) (técnico),
em [`web/src/changelog.js`](web/src/changelog.js) (dentro da app) e nas releases
do GitHub.

## Funcionalidades

- **Catálogo** — filmes e séries pelo TMDB (com fallback TVMaze), anime pelo
  Jikan/Tenrai e AniList; pesquisa, filtros, páginas de detalhe com elenco e
  equipa, páginas de pessoa, coleções («Parte de X»), calendário de episódios,
  «Escolhe por mim» e comparação de notas com outros utilizadores.
- **Biblioteca e histórico** — watchlist, vistos, notas de 0 a 100, listas
  pessoais, diário, histórico com tempo visto, estatísticas (incluindo gráfico
  mensal) e conquistas.
- **Conta e social** — conta local (JWT), perfis públicos, encontrar pessoas,
  seguir e bloquear, feed de atividade, comentários com respostas, gostos e
  menções, notificações no sino com preferências por tipo, exportar/importar
  dados e importação das listas MyAnimeList, AniList e Letterboxd.
- **Player** — fontes em embed (MoviesAPI, VidRift, VixSrc, VidLink, VidNest,
  VidCore, entre outras) e leitor nativo para filmes/séries (Cinejoy) e anime
  (MegaPlay); qualidade, velocidade, brilho, encaixe, saltos de 10 s, gestos,
  mini-player, próximo episódio com autoplay e confirmação de maratona, menu de
  fontes, retoma da posição e legendas (OpenSubtitles em PT-PT).
- **Torrents** — WebTorrent (P2P) e Real-Debrid opcional para torrents que já
  estejam em cache.
- **Watch Party** — salas com código, sincronização de navegação e de
  reprodução. Funciona com o leitor nativo, MegaPlay e VidRift; o VixSrc envia
  progresso mas não aceita comandos remotos. Usa o próprio servidor (SSE e
  `POST /api/wp/send`), sem serviço externo.
- **Extras** — interface em português e inglês, PWA instalável, adblock dos
  embeds no Electron e Discord Rich Presence no desktop.

## Arquitetura

| Pasta | O que é |
| --- | --- |
| `server/` | API Express (Node ESM, Node 24+). Catálogo, contas, biblioteca, listas, progresso, histórico, estatísticas, conquistas, calendário, social, comentários, notificações, MAL/AniList/Letterboxd, leitor nativo, proxy de streams, torrents (WebTorrent), legendas e Watch Party (SSE). Guarda os dados em SQLite (`node:sqlite`) e cache em disco. Ouve na porta **5175**. |
| `web/` | Frontend React 18 + Vite 6 + React Router. Compila para `web/dist/`; PWA com `vite-plugin-pwa`; PT/EN; CSS crítico, chunks adiados e fontes locais para redes lentas. |
| `electron/` | App desktop: arranca o servidor local com o Node embutido (`SERVE_WEB=1`), abre a janela, faz atualização automática (`electron-updater`), adblock de embeds e Discord Rich Presence. |
| `build/` | Ícones e recursos de build. |
| `scripts/` | Testes de regressão, verificação de releases/x86, reparação de instalação e publicação (`publicar.cjs`). |
| `deploy/` | Guia do servidor de dados partilhado (FadeHost). |

Fluxo de pedidos: UI → servidor local (ou servidor de dados) → APIs externas
(TMDB, Jikan/Tenrai, AniList, OpenSubtitles, TVMaze, provedores e CDNs de
stream). No desktop, o vídeo, os torrents e o Real-Debrid continuam locais; só
os dados leves vão para a nuvem quando o modo «dados na nuvem» está ligado.

Modos de dados:

- **Desktop local** — a base SQLite e o cache ficam no PC.
- **Desktop com dados na nuvem** — o Electron usa o servidor indicado em
  `electron/default-server.txt` (atualmente `https://meida.fadehost.app`) ou o
  que estiver escolhido em **Definições → Servidor** para contas, biblioteca,
  progresso, social e comentários. O vídeo continua no PC.
- **Web/PWA** — o build lê `web/public/runtime-config.json`
  (`VITE_REMOTE_DATA_BASE`, atualmente `https://meida.fadehost.app`). A variável
  `MEIDA_REMOTE_DATA_BASE` no processo do servidor substitui esse endereço no
  HTML e no `runtime-config` servido. Na web, o leitor nativo (`/api/nativo` e
  `/api/anime/megaplay`) usa esse servidor de dados como relay, porque o Render
  não alcança o CDN da Cinejoy; o tráfego de vídeo passa por lá.

## Requisitos

- **Node.js 24+** e npm (o backend usa `node:sqlite`; `engines` exige `>=24`).
- Chave do TMDB (obrigatória para o catálogo):
  <https://www.themoviedb.org/settings/api>.
- Opcionais: chave do OpenSubtitles, apps OAuth do MAL e AniList, API do
  Letterboxd, extractor Consumet e/ou aniwatch-api.
- Para gerar o instalador desktop: Windows x64.

## Desenvolvimento

```bash
npm run install:all          # npm ci na raiz + binário Electron + server + web
cp server/.env.example server/.env   # preenche TMDB_API_KEY (e JWT_SECRET)
npm run dev                  # backend :5175 + Vite :5173 com proxy para /api
npm run app:dev              # o mesmo + janela Electron em modo dev
npm run build                # compila o frontend para web/dist
npm run lint                 # ESLint
npm test                     # suite completa: rapido + servidor + lento
```

- Em dev o frontend corre em `http://localhost:5173` e o backend em
  `http://localhost:5175`; o backend recarrega com `node --watch` e o Vite faz
  hot-reload.
- O backend carrega `server/.env` independentemente da pasta de onde é
  arrancado.
- Sem chave TMDB o backend arranca, mas o catálogo devolve erros.
- `npm test` é a suite completa (111 passos nas camadas `rapido`, `servidor` e
  `lento`). O runner `scripts/testar.mjs` mostra o tempo de cada passo, esconde
  a saída dos que passam e lista só as falhas; por omissão para na primeira
  (`node scripts/testar.mjs --continuar` corre tudo). Para iterar:
  `npm run test:rapido` (verificações locais puras/estáticas, ~30 s a 1 min),
  `npm run test:servidor` (`node --test` do backend + integração local, ~1,5 a 2 min)
  e `npm run test:lento` (rede externa + browser, ~30 s a 40 s). `npm run test:completo`
  é o mesmo que `npm test`. Para correr só os testes do backend:
  `npm --prefix server test`. Há atalhos individuais como   `npm run test:adblock`,
  `npm run test:player` ou `npm run test:notificacoes`.
- As respostas reais das APIs externas que os testes usam sem rede ficam em
  `fixtures/externos/` (ver o README dessa pasta). A sonda agendada
  `.github/workflows/sonda-externos.yml` compara-as todos os dias com as APIs
  reais, confirma a reprodução real dos players vivos (filme/série nos iframes
  e leitores nativos Cinejoy e MegaPlay) no Electron escondido com
  adblock (`scripts/verificar-reproducao.cjs`) e abre
  uma issue quando um provider muda ou morre, sem precisar do servidor nem do
  FadeHost.
- Para dependências atualizadas sem respeitar os lockfiles:
  `npm run install:all:update`.

## Configuração (`server/.env`)

Na app instalada para Windows, a configuração local fica em
`%APPDATA%\streamapp\server.env`, fora da pasta substituída pelo instalador.
Ao atualizar, o instalador copia a configuração antiga de
`resources\server\.env` para esse caminho se ainda não existir um ficheiro.
Em desenvolvimento e em servidores, continua a usar-se `server/.env` ou
as variáveis de ambiente do processo.

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `TMDB_API_KEY` ou `TMDB_ACCESS_TOKEN` | Sim (catálogo) | Chave v3 ou token v4 do TMDB; o token tem prioridade. |
| `JWT_SECRET` | Sim em produção | Segredo para assinar tokens de login. Em `NODE_ENV=production` o servidor recusa o valor por omissão. Gera um aleatório. |
| `PORT` | Não | Porta do backend (por omissão `5175`). |
| `HOST` | Não | Interface onde escutar (por omissão `0.0.0.0`). O Electron liga o servidor local só a `127.0.0.1`. |
| `TRUST_PROXY` | Não | Número de saltos de proxy à frente do servidor (por omissão `0`). Só aceita números; afeta limites por IP, bloqueio de login e Watch Party. No Render deve ficar `0`. |
| `DB_DIR` / `DB_PATH` | Não | Pasta de dados (por omissão `server/data`; no desktop é a pasta do utilizador) / caminho completo da base (por omissão `<DB_DIR>/meida.db`). |
| `ADMIN_TOKEN` | Sim no servidor partilhado | Protege `POST /api/admin/seed` e as operações de administração. Sem ele, a rota responde 404. |
| `OPENSUBTITLES_API_KEY` | Não | Legendas em PT-PT pelo OpenSubtitles (<https://www.opensubtitles.com/consumers>). |
| `MAL_CLIENT_ID` / `MAL_CLIENT_SECRET` / `MAL_REDIRECT_URI` | Não | Ligação e importação do MyAnimeList (app em <https://myanimelist.net/apiconfig/create>). |
| `ANILIST_CLIENT_ID` / `ANILIST_CLIENT_SECRET` / `ANILIST_REDIRECT_URI` | Não | Importação da lista AniList (app em <https://anilist.co/api/v1/auth/developer>). |
| `LETTERBOXD_API_KEY` / `LETTERBOXD_API_SECRET` | Não | Só para escrita (marcar visto) na API oficial do Letterboxd. A leitura do diário e das notas da comunidade funciona sem chaves. |
| `EXTRACTOR_API_BASE` | Não | Extractor externo compatível com Consumet para streams sem anúncios. |
| `ANIME_EXTRACTOR_BASE` | Não | Extractor de anime self-hosted (aniwatch-api) com sub/dub e legendas. |
| `SERVE_WEB` / `WEB_DIST` | Não | Servir o frontend compilado (`web/dist`) no mesmo processo. Usado pelos scripts da raiz e pelo Electron. |
| `MEIDA_REMOTE_DATA_BASE` | Não | Endereço do servidor de dados/relay injetado no HTML e no `runtime-config` servido (substitui `VITE_REMOTE_DATA_BASE` quando não está vazio). |
| `MEIDA_PROXY_SECRET` | Não | Chave para assinar URLs do proxy de streams; se estiver vazia, usa `JWT_SECRET`. |
| `MEIDA_DEFAULT_SERVER` | Não | Só desktop/dev: substitui o servidor predefinido de `electron/default-server.txt`. |
| `MEIDA_REMOTE_DATA_URL` | Não | Definido automaticamente pelo Electron no servidor local em modo «dados na nuvem»; não precisas de o configurar. |

> No servidor de dados partilhado (só API) não definas `SERVE_WEB` nem `HOST`.
> Os redirects OAuth do MAL/AniList têm de apontar para o endereço público desse
> servidor.

### Onde ficam os dados

- Em desenvolvimento: `server/data/meida.db` (SQLite em modo WAL, com
  `foreign_keys` ligado e `busy_timeout`) e `server/data/cache/` para respostas
  de APIs em disco.
- No app desktop: a pasta de dados é a do utilizador, `%APPDATA%\streamapp`
  (lá ficam também `desktop-config.json`, `logs/` e `porta.txt`).
- `DB_DIR` e `DB_PATH` permitem apontar a base para outro sítio.
- Para copiar a base, faz a cópia com o servidor/app parado (WAL pode ter
  alterações ainda não consolidadas no ficheiro principal).
- Migração/exportação:
  `npm --prefix server run export:json -- saida.json` exporta a base atual para
  o formato JSON antigo; `npm --prefix server run import:json -- ficheiro.json`
  importa uma base JSON antiga (`--force` substitui). Para semear o servidor
  partilhado usa-se `POST /api/admin/seed` — ver o guia abaixo.

## Self-hosting e versão web

A versão web publicada está em <https://meida.onrender.com>. O Render gratuito
hiberna quando ninguém usa: o primeiro pedido depois de um tempo parado pode
demorar cerca de 50 s a acordar.

O que a versão web **não** tem: Discord Rich Presence (é só desktop) e o adblock
próprio do Electron (no browser depende das extensões que tiveres). O WebTorrent
depende de WebRTC — Chrome, Edge e Brave suportam. Os dados ficam no servidor de
dados, não no PC. O leitor nativo passa pelo relay desse servidor, por isso o
vídeo consome tráfego e os limites do plano gratuito.

### Correr localmente

```bash
npm run install:all
npm run start:pwa        # compila o frontend e serve em http://localhost:5175
```

`start:pwa` compila o `web/dist` e arranca o backend com `SERVE_WEB=1`. Para um
processo que só arranca (sem recompilar), usa `npm run serve:pwa` — é o comando
de arranque do Render. Também podes usar
`SERVE_WEB=1 npm --prefix server run start` depois de `npm run build`.

### Runtime-config e dados numa instância própria

`web/public/runtime-config.json` é copiado para o build com:

```json
{
  "VITE_API_BASE": "",
  "VITE_REMOTE_DATA_BASE": "https://meida.fadehost.app"
}
```

- Se quiseres uma instância **independente com dados no próprio servidor**,
  muda `VITE_REMOTE_DATA_BASE` para `""` antes de `npm run build`. A UI passa a
  usar a API da mesma origem e os dados ficam no teu `DB_DIR`.
- Se quiseres dados num **servidor partilhado** teu, define
  `VITE_REMOTE_DATA_BASE` (no build) ou `MEIDA_REMOTE_DATA_BASE` (no processo
  do servidor, que substitui o valor no HTML/runtime-config) com o endereço
  desse servidor.
- Para o **leitor nativo funcionar no browser**, `VITE_REMOTE_DATA_BASE` (ou o
  relay definido) tem de apontar para um servidor que consiga alcançar o CDN da
  Cinejoy — pode ser o mesmo endereço público da tua instância se esse servidor
  tiver acesso ao CDN. Se ficar vazio, a web fica limitada às fontes em embed.

O blueprint `render.yaml` cria uma instância web+PWA: instala as dependências,
compila o frontend e arranca com `npm run serve:pwa`, com disco persistente em
`/data`. Sem o blueprint, configura no painel o Build Command
`npm run install:all && npm run build` e o Start Command `npm run serve:pwa`
(ou `SERVE_WEB=1 npm --prefix server run start` se o build já tiver sido feito).

### Servidor de dados partilhado (FadeHost)

O servidor partilhado é só API — não serve a interface e não precisa de
compilar o `web`. Precisa de Node 24, `NODE_ENV=production`, `JWT_SECRET`,
`DB_DIR=/data` e `ADMIN_TOKEN`, e arranca com `node server/src/index.js`.
Confirmar com `GET /api/health` (deve responder
`{"ok":true,"tmdbConfigured":true}`).

O guia completo (criar a app, variáveis, semear dados com
`POST /api/admin/seed`, ligar a app ao servidor predefinido, cópias de segurança
e reposição de passwords/apagar contas com `scripts/admin-conta.mjs`) está em
[`deploy/SERVIDOR-PARTILHADO.md`](deploy/SERVIDOR-PARTILHADO.md).

### Extractor de streams (Consumet, opcional)

```bash
docker compose up -d consumet
# depois no server/.env:
EXTRACTOR_API_BASE=http://localhost:3000
```

O `ANIME_EXTRACTOR_BASE` funciona do mesmo modo com uma instância própria de
`aniwatch-api`.

### Watch Party

O Watch Party não precisa de nenhum serviço externo: as salas, a presença e a
sincronização passam pelo servidor da MEIDA (`POST /api/wp/send` e o stream SSE
`/api/wp/stream`). É preciso ter sessão iniciada; os eventos são limitados por
IP (60 pedidos em 10 s). Com o leitor nativo, MegaPlay e VidRift há
sincronização nos dois sentidos; o VixSrc só envia o progresso para os outros.

## App desktop (Electron)

```bash
npm run app:pack      # build + instalador NSIS x64 em release/
npm run app:pack:zip  # build + pacote ZIP x64
npm run app:publish   # build + release no GitHub + limpeza de releases antigas
```

- `app:publish` precisa de `GH_TOKEN` (por exemplo `GH_TOKEN=$(gh auth token)`),
  faz o build, publica a release com o instalador, o ZIP, `latest.yml` e os
  ficheiros de atualização, e remove releases antigas. Antes de publicar, faz o
  *bump* de versão em `package.json`, atualiza `CHANGELOG.md` e
  `web/src/changelog.js`, segundo as regras em `AGENTS.md`.
- Numa instalação nova, se `electron/default-server.txt` tiver um endereço, a
  app liga-se a esse servidor para os dados; quem já tiver escolhido outro modo
  mantém a escolha em **Definições → Servidor**. O vídeo continua sempre local.
- Em produção o Electron arranca o servidor local com o Node embutido
  (`SERVE_WEB=1`, `WEB_DIST`, `DB_DIR` na pasta do utilizador) e abre a janela
  em cima desse servidor. A atualização automática (`electron-updater`) lê as
  releases do GitHub.
- O adblock de embeds e o Discord Rich Presence só existem no desktop.

### Windows: aviso do «Windows protegeu o teu PC»

O instalador não tem assinatura digital (falta certificado), por isso o Windows
11 pode mostrar o aviso azul do SmartScreen. É esperado: clica em **Mais
informações → Executar mesmo assim**.

O **Smart App Control** do Windows 11 pode bloquear executáveis sem assinatura
sem mostrar o aviso, deixando a instalação a meio (pasta
`%LOCALAPPDATA%\Programs\streamapp` quase vazia e atalho para um `MEIDA.exe`
que não existe). Nesse caso:

- Desliga o Smart App Control em **Definições → Privacidade e segurança →
  Segurança do Windows → Controlo de aplicações e browser → Controlo de
  Aplicações Inteligente → Desligar**. Repor a definição é possível nas
  atualizações recentes do Windows, mas a app deixa de abrir enquanto estiver
  ligado, porque continua sem assinatura.
- Ou corre `scripts/reparar-instalacao.ps1`, que apaga a instalação partida,
  volta a descarregar o instalador confirmando o `sha512` e instala.

Enquanto a MEIDA não estiver assinada, o Windows 11 com Smart App Control ligado
não a deixa instalar. Num PC com o controlo desligado instala e funciona, mas o
PC fica menos protegido. Alternativa sem instalador: usar a versão web em
<https://meida.onrender.com>.

### Diagnóstico e verificação x86

O pacote é publicado em x64. `scripts/verificar-x86.ps1` não altera o PC: lê a
release mais recente no GitHub, confere a arquitetura dos binários nativos
(`MEIDA.exe`, `node_datachannel.node`), arranca o servidor interno para testar
`/api/health` e o WebTorrent, e mostra as últimas linhas do registo de arranque
em `%APPDATA%\streamapp\logs\arranque-*.log`.

Com o repositório clonado:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verificar-x86.ps1
```

Sem clonar:

```powershell
iwr -useb https://gist.githubusercontent.com/boda07/7e23010eb543763de239ab1e7af0ffc0/raw -OutFile "$env:TEMP\verificar-x86.ps1"; powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\verificar-x86.ps1"
```

O teste manual que o script não substitui: abrir a MEIDA pelo Menu Iniciar
(janela com catálogo, não preta), entrar na conta e reproduzir um torrent com
seeders. O aviso `WebTorrent: uTP not supported Error: Cannot find module
'utp-native'` no registo é normal e inofensivo — só falta o transporte uTP por
UDP; o WebTorrent continua por TCP e WebRTC.

## Notas

- O anime usa o Jikan como fonte primária com o mirror Tenrai; filmes e séries
  usam o TMDB com fallback para o TVMaze quando o TMDB falha.
- Sem TMDB configurado o catálogo não funciona; cria `server/.env` a partir de
  `server/.env.example`.
- ESLint: `npm run lint` (config em `eslint.config.mjs`).
- O script de verificação de caracteres proibidos nos ficheiros do projeto:
  `node scripts/verificar-cjk.mjs <ficheiros>`.

## Licença

[MIT](LICENSE) — Copyright (c) 2026 Boda.
