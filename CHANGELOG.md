# Changelog

## 2.0.9

- **Arranque e Electron** — `electron/main.cjs` só aceita a porta anunciada por IPC pelo processo filho desta sessão (`backend-listening`; `porta.txt` fica só para diagnóstico) e centraliza as origens em `origensDaApp()` (usada por `isTrustedSender`, pela navegação e pelas permissões). O health check repete `/api/health` a cada 500 ms até 30 s, só aceita 200 e, em falha, mostra um diálogo com «Tentar novamente»/«Fechar»; a morte do backend fecha a app depois do aviso. As Definições locais abrem em `?tab=dados`.
- **Navegação e ficha** — `App.jsx` sobe ao topo em mudanças de rota (exceto voltar/avançar e âncoras) e reinicia `Header`/`Search` por conta e servidor (`key={conta}`); sair da conta navega para `/`. Na ficha (`Details.jsx`), a nota passa a campo numérico 1–100 com «Guardar» (`LibraryControls.jsx`); o botão principal reproduz diretamente e retoma o episódio guardado (mesmo noutra temporada), mostra «Reproduzir episódio N» quando não coincide, e «Terminei»/«Registar sessão no diário» substituem os textos antigos. A secção de reprodução fica oculta em filmes até ao play.
- **Leitor** — `PlayerSettings.jsx` recebe as legendas e o menu de fontes (`DestinoFontes`/`createPortal` em `painelLeitor.js`), os painéis sobem com `usePainelVisivel`, e o `SubtitleMenu` passa a diálogo com cabeçalho e fecho. A barra de navegação esconde-se enquanto há um `.pc-pop` aberto; a largura do player adapta-se à altura do ecrã; miniaturas de episódios sem imagem mostram só o número.
- **Biblioteca, pesquisa e descoberta** — Biblioteca com título, filtros recolhíveis também no desktop, resumo dos filtros ativos, ordenação desligada na cronologia e «Limpar watchlist» dentro de `<details>`; timeline com capas `w92` e meses localizados; `Category.jsx` aplica géneros só em «Aplicar» (rascunho); `Search.jsx` mostra «Título exato» primeiro, botão «Limpar» no vazio e histórico por conta (`pesquisasRecentes.js` com `conta = [servidor, user.id]`; o histórico antigo sem dono não é atribuído); `PickForMe.jsx` com botão no topo, 5 géneros populares, «Mais géneros»/filtro e resultado com ano, duração e «Ver detalhes».
- **Continua a ver, diário e destaque** — `ContinueWatching.jsx` usa imagem horizontal (episódio ou backdrop) com fundo desfocado (`--cw-fundo`) e sem escurecer no hover; `PainelDiario.jsx` mostra o número do dia só uma vez por data e a data completa a leitores de ecrã; `Hero.jsx` recebe `children` e só carrega as imagens próximas, com alturas próprias para ecrãs baixos.
- **Perfil, Wrapped e definições** — `UserProfile.jsx` move seguidores/a seguir para o cabeçalho (`.profile-connections`, com singular); `Users.jsx` lista quem segues sem pesquisa; `Wrapped.jsx`/`server/src/wrapped.js` normalizam géneros PT/EN para chave canónica (`generos`/`generosEn`) e devolvem `anos`, com salto para outro ano e cartão no singular; `Wrapped.css` com navegação fixa e progresso; `Settings.jsx` usa `?tab=`, barra lateral no desktop, pré-visualização do cartaz e diagnóstico em `<details>`; login com marca e aviso de palavra-passe; Heatmap e Timeline localizam meses/dias; textos e `aria-label` novos em `traducoes.js`.
- **Watch Party e acessibilidade** — `WatchPartyContext.jsx` só envia eventos depois de `members` confirmar presença (`openedRef`), pede `hello`/`sync-request` ao novo host, limpa o erro ao voltar e trata abortos; botão com contagem no nome acessível; `PaletaComandos.jsx` usa `useFocoDialogo`; menus de conta e Watch Party fecham com Esc; `Avatar.jsx` distingue avatar nulo de omitido; `useProgresso.js` ignora respostas após desmontagem; `Onboarding` simplificado.
- **Testes** — novos casos em `scripts/testar-ciclo-electron.mjs` (porta por IPC, health 503→200, origens), `testar-paleta.mjs` (histórico por conta), `testar-fumo-browser.mjs` (nota na ficha, Continua a ver, contagem do Watch Party), `testar-navegacao-embed.mjs`, `testar-faixa-perfil.mjs`, `testar-menu-conta.mjs`, `testar-revisao-apple.mjs`, `testar-destaques.mjs`, `testar-watchparty-seguranca.mjs` e `server/test/history.test.js`/`parametros.test.js` (géneros e anos do Wrapped).
- **Verificação** — `npm run lint`, `npm run build`, `npm --prefix server test`, `node scripts/testar-i18n.mjs` e `scripts/verificar-cjk.mjs` passaram antes do commit; a release 2.0.9 foi publicada e verificada pelo `app:publish` (3 assets, `latest.yml` com `sha512` certo, instalador x64).

## 2.0.8

- Superfícies translúcidas na navegação, menus, botões e leitor nativo, com fundos opacos para preferências de acessibilidade. As abas da biblioteca ocupam duas filas no telemóvel.
- Definições do leitor reorganizadas, saltos de 5, 10, 15 ou 30 segundos e configuração de intervalos de recapitulação.
- O Electron guarda a posição e o tamanho da janela, com instalação de atualizações ao sair. A limpeza de cache ocorre no primeiro arranque após uma mudança de versão. Os diagnósticos opcionais registam os tempos de arranque da app, do backend e da Home.
- Correções no diário, na leitura dos gráficos de atividade, no Wrapped e na apresentação dos destaques.

## 2.0.7

- **MEIDA Wrapped até 7 de janeiro** — novo `web/src/components/wrappedJanela.js` (`wrappedVisivel`, `anoInicialWrapped`, `JANEIRO_ATE = 7`): a Home mostra `WrappedLink` em dezembro e de 1 a 7 de janeiro (`Home.jsx`), e em janeiro a página `/wrapped` abre no ano que acabou em vez do ano novo vazio (`Wrapped.jsx`, `useState(anoInicialWrapped(PRIMEIRO_ANO, agora))`). A opção do seletor continua a incluir o ano atual.
- **Trabalho pendente da pasta Codex** — inclui a divisão de `web/src/styles.css` em módulos em `web/src/styles/` lidos por `web/lerEstilos.js` (o índice só admite `@import` de módulos locais; build e verificações usam a mesma ordem), «Enviar para TV» no leitor (`EnviarParaTv.jsx`, `googleCast.js`, AirPlay/Chromecast), `MenuReproducao.jsx`, `PainelDiario.jsx` com `entradasDiario.js`/`useDiario.js`, `LinkFicha.jsx`, `carregarFicha.js`, `useLarguraGrafico.js` e `fallbackFontes.js` (ordem da fonte inicial e das mortas).

## 2.0.6

- **Configuração do servidor no Windows** — o `.env` deixa de ir no pacote (`!.env` no filtro de `extraResources` do `package.json`). O app empacotado lê `%APPDATA%\streamapp\server.env` através de `MEIDA_SERVER_ENV` (`electron/main.cjs`, `server/src/config.js`); em desenvolvimento e em servidores continua a usar `server/.env` ou o ambiente. O instalador NSIS (`build/installer.nsh`, `customInit`) copia `$INSTDIR\resources\server\.env` para `%APPDATA%\streamapp\server.env` antes de substituir a instalação, só se o destino não existir; se a cópia falhar, aborta e mantém a versão antiga. `assertTmdbConfigured` e a Home deixam de apontar para `server/.env` no app instalado. `README.md` documenta o caminho.

## 2.0.5

- **MEIDA Wrapped** — resumo anual a partir do histórico e da biblioteca, com maratonas, notas, géneros e cartão PNG. Os tempos refletem os registos com duração disponível.
- **Fichas e episódios** — nova composição do destaque, retoma com tempo restante, fila horizontal com miniaturas, progresso e indicação de visto. Miniaturas de anime usam AniList quando disponíveis.
- **Perfil e estatísticas** — cabeçalho, contagens e gráficos redesenhados para desktop e telemóvel.
- **Navegação e Home** — ecrã inteiro voltou a ter botão próprio, menu Mais simplificado, atividade social passou a estar acessível pelo Feed. Correções no Top 10, nas capas e no carregamento dos logótipos.

## 2.0.4

- **Catálogo e fichas** — a Home ganha Top 10 e filas horizontais. As capas reservam espaço antes de carregar e os cartões mostram uma pré-visualização no desktop. A transição para a ficha respeita a preferência por movimento reduzido.
- **Episódios e retoma** — a lista mostra miniatura, duração, sinopse e progresso quando disponíveis. «Continua a ver» usa cartões horizontais e permite retomar num clique. O botão principal da ficha indica o episódio a retomar.
- **Pesquisa e estados** — resultados à medida que escreves, pesquisas recentes e atalho `/`. Vários ecrãs vazios e de erro passam a explicar o que aconteceu e a apresentar uma ação.
- **Leitor e guia de estilo** — controlos adaptados à largura do vídeo, tempo no arrasto, marcações de abertura e créditos, definições agrupadas e recuperação de falhas com retoma da posição. O guia documenta as regras visuais e as verificações de interface.

## 2.0.3

Controlos do leitor nativo HLS mais claros, com cores do sistema de tokens e alvos de 44 px no telemóvel; atualização de segurança de `ws` e `js-yaml` pelo Dependabot.

- **Leitor nativo HLS (PR #51)** — `web/src/styles.css` ganha uma camada para `.vplayer`: gradiente e barra de progresso, botão principal de reprodução em destaque, volume, menus (`.pc-pop`), ecrã inteiro e botões de saltar a abertura/fim; os tamanhos adaptam-se ao ecrã e `prefers-reduced-motion` desliga transições. Os valores crus de cor foram substituídos por tokens e `color-mix`, e o bloco de toque `@media (pointer: coarse), (max-width: 720px)` mantém 44 px nos controlos do player e nos botões dos menus. O guia atualiza a contagem para 86 tokens e 11 521 linhas. Testes: `testar-tokens-css.mjs` (24), `testar-anel-foco.mjs` (13), `testar-revisao-apple.mjs` (19), `testar-player-melhorias.mjs` (212), `testar-barra-player.mjs` (27), `testar-icone-velocidade.mjs` (25) e suite rápida 83 OK.
- **Segurança de dependências (PR #50)** — Dependabot atualiza `ws` de `8.23.1` para `8.23.4` em `server/package-lock.json` e `js-yaml` de `4.3.2` para `4.3.3` no `package-lock.json` da raiz, com correções de DoS e limitação de comprimento de chaves; CI `Testes` completo passou no PR.
- **Integração** — PRs #51 e #50 integrados em `main` com CI verde (`Testes`, CodeQL e Analyze); o workflow `Testes` instalou o ESLint da raiz com `npm ci --ignore-scripts` desde a 2.0.2.
- **Verificação** — `node scripts/testar-i18n.mjs`, `verificar-cjk.mjs` e `git diff --check` limpos; a release 2.0.3 foi publicada e verificada pelo `app:publish` (3 assets, `latest.yml` com `sha512` certo, instalador x64).

## 2.0.2

Correção do workflow de testes: o ESLint da raiz passa a ser instalado na CI, para o teste do hook de pre-commit não falhar por falta do binário.

- **CI (Testes)** — `.github/workflows/testes.yml` corre `npm ci --ignore-scripts` na raiz (sem descarregar o Electron) antes de instalar `server/` e `web/`; o cache de npm inclui o `package-lock.json` da raiz. Assim `scripts/testar-gancho-commit.mjs`, que usa o ESLint da raiz, passa a correr no GitHub em vez de parar a suite no 19.º teste.
- **Verificação** — `node scripts/testar-gancho-commit.mjs`, `testar-i18n.mjs`, `verificar-cjk.mjs` e `git diff --check` limpos; a suite rápida local já passava com as dependências da raiz instaladas. O workflow novo será confirmado na run do GitHub após o push.

## 2.0.1

Revisão visual: capas limpas, hero a 80dvh com logotipo TMDB, navegação em «Mais», destaques com nota mínima 7 e guia com regras e exemplos.

- **Capas limpas e hero (D-56)** — `.card-portrait:not(:has(.card-role))` esconde `.card-footer`/`.card-scrim` até `:hover`, `:focus-visible` ou `:focus-within`; cartões com papel mantêm o rodapé. No computador o hero de `[data-bg="none"] .home-feed-page` passa a `80vh/80dvh`, `.hero-content` usa `justify-content: flex-end` e `.row-scroll` alinha com o título da fila (`margin-inline: calc(-1 * var(--space-2))`). O hero pede o logotipo a `GET /api/logo` (`server/src/services/tmdb/logos.js`, `pickLogo`/`getLogo`, com idioma e votação) e cai no `<h1>` em texto quando não há logotipo. `web/src/home/destaques.js` filtra por `NOTA_MINIMA_DESTAQUE = 7` e o hero troca o emoji por `StarIcon`. Testes: `scripts/testar-destaques.mjs` (44), `server/test/logos.test.js` (5) e verificações novas em `scripts/testar-revisao-apple.mjs`.
- **Navegação e perfil (D-56)** — o cabeçalho deixa de mostrar Feed, Calendário e Escolhe algo para mim como três ícones sem texto e passa a ter `NavMais.jsx` com esses atalhos e os restantes destinos; a Home deixa de mostrar `BackButton`; `AppFullscreen` ganha a variante `menu` e passa para o menu do perfil, tal como «Novidades»; `Changelog.jsx` deixa de ter botão flutuante e abre pelo evento `meida:abrir-changelog` através de `useEventoGlobal.js`. Testes: `scripts/testar-nav-baixo.mjs` (107), `testar-menu-conta.mjs`, `testar-ecra-inteiro.mjs` e `testar-ganchos-deps.mjs`.
- **Guia, tokens e i18n (D-56)** — `Styleguide.jsx`/`Styleguide.css` ganham «Regras visuais» (3 regras) e «Exemplos da app» (hero, fila, cartão e navegação) com classes reais; os nomes dos tokens de texto foram corrigidos (`--text-secondary` 80% e `--text-muted` 60%) com os usos invertidos em `styles.css`/`Styleguide.css` para o aspeto não mudar. O guia continua com 86 tokens e passa a 11 179 linhas; traduções PT/EN e contagens dos testes atualizadas.
- **Verificação** — `npm run lint`, `npm --prefix web run build`, `auditar-pt-por-traduzir.cjs`, `verificar-cjk.mjs` e `git diff --check` limpos; suite rápida 83 OK e `npm --prefix server test` 183/183.

## 2.0.0

Compatibilidade de gosto e «Escolher para os dois» com lista partilhada; perfil com modal de seguidores/a seguir e estatísticas privadas separadas; sistema visual com tokens, um só anel de foco, campos e botões unificados; revisão externa `apple-design-skill` com alvos de toque de 44px, pesquisa visível, ficha, biblioteca, hero e diálogos com foco preso.

- **Compatibilidade e lista do par (D-48)** — `server/src/services/compatibilidade.js` (puro) cruza `watched` dos dois e calcula `round(100 - média(|notaA - notaB|))` só sobre títulos com nota dos dois, com as 5 maiores divergências (`diff > 0`); `GET /api/users/:username` devolve `compatibility` com viewer e perfil visível e `GET /api/users` o resumo `{ percent, common, compared }` sem perfis privados/bloqueados. A migração 17 cria `list_shares (list_id, user_id, created_at)` com PK e CASCADE; membros leem/editam itens, renomear/apagar fica só ao dono, `listLists` inclui partilhadas só para o membro e o perfil público mostra só as do dono; bloqueio revoga o acesso. `GET/POST /api/users/:username/duo[/list]` servem `/dois/:username` (`EscolherParaDois.jsx`), que guarda a escolha na lista do par (`ensureSharedList`); apagar a conta limpa `list_shares`. `server/test/duo.test.js` (12) e `scripts/testar-do-dois.mjs` (29; suite 104 passos).
- **Perfil (D-50, D-51)** — a faixa de números usa tokens (`--accent-text`, `--line`) e seguidores / a seguir abrem um modal com a lista (`userFollowers`/`userFollowing`), sem trocar de aba; `ProfileStats` recebe `dono={isMe}` e só desenha para o dono o gráfico de meses (`serieMensal`/`GraficoMensal`) e a distribuição por estado; visitantes continuam a ver géneros, tipos, notas e melhores notas. `scripts/testar-faixa-perfil.mjs` (12) e `scripts/testar-perfil-privado.mjs` (12).
- **Sistema visual (D-49, D-52, D-53, D-54)** — tokens no `:root` para superfícies, traços (`--line`, `--line-soft`), raios (`--radius-sm`), estados (`--danger`, `--success`, `--warning`) e gosto (`--like`), com `color-mix` no corpo e sem hex/rgba crus fora do `:root`; `--focus-ring: 2px solid var(--accent)` na regra global `:focus-visible` e campos sem `outline: none`; `Field.jsx` (`.field`) com label, ajuda, erro (`role="alert"`), `aria-describedby`/`aria-invalid` em todos os formulários; base comum de botões com `--btn-h: 40px`, `--btn-pad`, estados `:active`/`:disabled` e variantes só de cor/borda/peso. `scripts/testar-tokens-css.mjs` (24), `testar-anel-foco.mjs` (13), `testar-campo.mjs` (30, com render real) e `testar-botoes.mjs` (17; suite 110 passos).
- **Revisão `apple-design-skill` (D-55)** — `@media (pointer: coarse), (max-width: 720px)` sobe `--btn-h` para 44px e dá 44px a inputs/selects/textarea, dots do hero, controlos do player/legendas, modais, abas, listas, onboarding e «Limpar watchlist»; o hero ganha pausa/retoma (inicia pausado com `prefers-reduced-motion`), dots com `aria-label` traduzido, meta com `gap` e margens de 64px em mobile; `/search` mostra campo `role="search"` ligado a `?q=` e chips `aria-pressed`; a ficha ganha botão primário «Reproduzir» que rola e foca `.watch` (também via `?play=1`), sinopse recolhida em 5 linhas acima de 320 caracteres com «Ler mais/menos»; a Biblioteca esconde filtros/listas vazias, mostra estado vazio com CTA para `/`, agrupa filtros com `role="group"` e separa «Limpar watchlist»; as Definições ficam com abas numa linha e scroll horizontal; `useFocoDialogo` aplica `role="dialog"`, `aria-modal`, `aria-labelledby`, Escape, Tab preso e restauro do foco a 8 modais; login sem Header/NavBaixo com link «Voltar ao catálogo», labels/autocomplete e «Palavra-passe»; onboarding com input file estilizado; guia centrado, backticks em `<code>`, 86 tokens e 11 053 linhas. `scripts/testar-revisao-apple.mjs` (19, com 7 mutações; suite 111 passos).
- **Testes e documentação** — `DECISIONS.md` regista D-48 a D-55; `IDEIAS.md` marca as ideias feitas; `README.md`, `CONTRIBUTING.md`, `SKILLS.md` e `scripts/testar.mjs` atualizados para 83 passos rápidos e 111 no total; `scripts/testar-revisao-apple.mjs` entra em `RAPIDOS`.
- **Verificação** — `node scripts/testar.mjs completo` 111 OK (83 rápidos + 23 servidor + 5 lentos), `npm --prefix server test` 178/178, `npm run lint`, `npm --prefix web run build`, `git diff --check` e `verificar-cjk.mjs` limpos.

## 1.9.9

Verificação de reprodução real dos players no Electron escondido com adblock, integrada na sonda diária; proteção do VidLink nativo contra fontes falsas e DASH/HEVC; fim do VidLink como reserva do leitor nativo de filmes/séries (só Cinejoy).

- **Reprodução real (D-47)** — `scripts/verificar-reproducao.cjs` abre uma `BrowserWindow({ show: false })` com `mute-audio`, autoplay permitido, o adblock da app e o player num iframe local; lê o DOM por `executeJavaScript`, **sem CDP/DevTools** (o VidNest expulsa para `about:blank` quando os deteta). `vereditoReproducao` em `server/src/services/providerRegras.js` exige duração ≥ 60 s, `readyState` 4, avanço ≥ 1 s e não-pausado; o motor ignora vídeos curtos (publicidade), só mede depois de `readyState` 4 e o tempo a avançar, repete `play()`/cliques e espera até 30 s. Alvos: filme 550 e série 1399 S1E1 nos players não nativos vivos, mais os leitores nativos `filme-nativo` (Cinejoy) e `megaplay-anime-nativo` (One Piece, AniList 21, ep 1). A ponte `scripts/reproducaoPlayers.mjs` extrai os nativos com as funções do servidor e toca-os numa página local com `<video>` + `hls.js` (devDependency da raiz) e proxy local com `Referer`/`Origin`; CLI `node scripts/verificar-reproducao.mjs --id=<id>` (`npm run verificar:reproducao`). As falhas mostram a causa técnica (URL do `<video>` sem query, host, HTTP/content-type, erro de rede/erro do vídeo), cada execução usa um perfil temporário próprio e falhas transitórias repetem uma vez no fim (2 s), exceto anti-bot, HTML/JSON/XML, HTTP ≥ 400 exceto 429 e URL inválido.
- **Sonda diária** — `.github/workflows/sonda-externos.yml` corre em `windows-latest` com `npm ci` na raiz (Electron e `hls.js`) e timeout 30 min; `scripts/sondar-externos.mjs` corre a reprodução depois dos players vivos e regista `reproducao:<id>` (`ok`, `morreu` ou `saltado` em desafio anti-bot; sem Electron fica `saltado`); `--sem-reproducao` desliga-a. `fixtures/externos/players/vidlink.json` guarda `meta.reproducao` (preservado por `--gravar`). Testes: `scripts/testar-reproducao.mjs` (94 OK, novo passo na camada `rapido`, suite com 103 passos) e `fixtures/externos/README.md`/docs atualizados.
- **VidLink nativo: cabeçalhos e DASH** — medido a 2026-12-30 contra `vidlink.pro`: `X-Playback-Environment: webkit`/`dash-hevc` devolve DASH/HEVC 480p (`.mpd` com `hev1` + `mp4a.40.2` em `sbcdn7.hakunaymatata.com`, `requiresProxy: true` e `playlistHeaders.Cookie` obrigatório; sem Cookie HTTP 403, com Cookie HTTP 200 `application/octet-stream`), que exigiria `dash.js`, proxy com Cookie de edge e descodificação HEVC; o player só tem `hls.js`. `server/src/services/vidlinkNativo.js` fixa `X-Playback-Environment: hls` (com `Referer: https://vidlink.pro/` e `Origin: https://vidlink.pro`), recusa `type: "dash"`/URLs `.mpd` antes de sondar o CDN e mantém a validação de URL HTTPS, `content-type` e HTTP; `scripts/testar-vidlink-nativo.mjs` cobre header, DASH/MPD e ausência de Cookie no resultado (7 grupos).
- **VidLink fora do caminho nativo padrão** — `filmeNativo` (`server/src/handlers/play.js`), `probeNativoFilme` (`providerHealth.js`) e a ponte usam só a Cinejoy; sem reserva VidLink, uma falha da Cinejoy cai no iframe sem esperar ~12 s pelo `enc-dec.app` (que dava timeout; o extrator também só devolvia HTML/MP4 429 ou DASH/HEVC não suportado). O provider e o módulo `vidlinkNativo.js` ficam (D-10/D-47), com testes; `CACHE_KEY` passou a `provider-health-5`. Testes `testar-embeds.mjs` e `testar-provider-vidapi.mjs` atualizados.
- **Calendário** — `candidatosDe` (`server/src/services/calendar.js`) passa a incluir séries e animes com progresso `finished` e títulos vistos na biblioteca (`watched`), depois de «a ver» e da watchlist (prioridade e sem duplicados, sem `dropped`); testes em `server/test/calendar.test.js`.
- **VidNest e sonda** — o provider de filmes/séries VidNest passa de `vidnest.pro` para `vidnest.fun` (`providers.js`, fixture `vidnest.json`); a sonda classifica desafios WAF/anti-bot do runner como `saltado` em vez de `morreu` (`bloqueioWaf` em `providerRegras.js`) e escapa células markdown (`celulaMarkdown`).
- **Segurança (CodeQL)** — correções dos alertas: logs de password nos scripts, aleatoriedade, ReDoS em `limparUrls`, validação do alvo inicial em `seguirRedirectos`, rate limit de 60/60 s na abertura do SSE `/wp/stream` da Watch Party e URLs nos testes; overrides `minimatch`/`tar`/`zod`/`semver` atualizados (`server/test/client-errors.test.js`, `testar-embeds.mjs`, `testar-provider-vidapi.mjs`, `testar-erros-cliente.mjs`, `testar-fixtures-externas.mjs`).
- **Verificação** — `npm run test:rapido` 75 OK, `npm --prefix server test` 166/166, `npx eslint .` limpo, CJK e `git diff --check` limpos; testes focados `testar-vidlink-nativo.mjs` (7 grupos), `testar-reproducao.mjs` (94 OK), `testar-cinejoy-nativo.mjs` (13 grupos), `testar-nativo-motivo.mjs`, `testar-embeds.mjs`, `testar-provider-vidapi.mjs`, `testar-fixtures-externas.mjs` (57 OK); extração real Cinejoy nativa para filme e série; reprodução real `filme-nativo` 2 OK em 11,0 s (filme 8349 s, série 3700 s); VidLink real falhou no `enc-dec` por timeout (~12 s).

## 1.9.8

Correção do proxy para playlists servidas como imagem (o vídeo nativo de «The Guardians of the Galaxy Holiday Special» já arranca) e limpeza do código do botão «Biblioteca» fora do player.

- **Proxy HLS: playlists com extensão/content-type de imagem** — a Cinejoy serve a variante como `1080p/playlist.jpg` com `Content-Type: image/jpeg`; `isPlaylist` só olhava para `.m3u8`/`mpegurl`, por isso os segmentos relativos (`init.mp4`, `playlist_000.jpg`, …) não eram reescritos e davam 404 no nosso servidor. Novo `comecaComoPlaylist` (`server/src/services/proxy/urls.js`) e o handler (`server/src/services/proxy/handler.js`) lê os primeiros bytes do corpo; se começar por `#EXTM3U`, junta o resto, reescreve com `rewritePlaylist` e responde como `application/vnd.apple.mpegurl`. Os segmentos binários continuam em streaming, sem alteração. `scripts/testar-proxy.mjs` ganhou a secção 6 (variante `image/jpeg` + segmento binário; 28 OK). Confirmado com a variante real da Cinejoy (TMDB 774752).
- **Limpeza: `PlayerLibraryMenu` removido** — apagado `web/src/components/PlayerLibraryMenu.jsx`, o CSS `.player-ferramentas`/`.player-bib*` saiu de `web/src/styles.css` e `.player-ferramentas`/`.player-bib` saíram da lista de `ignorar` em `usePlayerGestos.js`; `scripts/testar-player-melhorias.mjs` deixa de ler o componente, passa a exigir que não exista e sem restos no CSS/gestos (212 OK).
- **Verificação** — `scripts/testar-proxy.mjs` 28 OK, `scripts/testar-player-melhorias.mjs` 212 OK, `npm run lint` limpo, CJK e `git diff --check` limpos.

## 1.9.7

Posição vertical das legendas no leitor nativo, correção dos botões ↑/↓ em `/compare`, remoção do botão «Biblioteca» do player e fecho limpo do `testar-proxy.mjs`.

- **Legendas — posição (menu do leitor)** — novo `subPosicao` em `DEFAULT_SETTINGS` (`web/src/storage/settings.js`, -10 a +40 %, omissão 0); constantes `POSICAO_MIN`/`POSICAO_MAX`/`POSICAO_DEF` em `legendasOpcoes.js`; `formatarPosicao` e `cssLegendas({ posicao })` em `legendas.js` geram `--sub-posicao` (positivo sobe, `translateY` negativo); `useSubtitlePreferences.js` lê e limita o valor; `subtitles.jsx` ganhou o slider «Posição», a pré-visualização e a reposição; CSS `.player video::-webkit-media-text-track-container` usa `var(--sub-posicao)` e soma o desvio da barra (`calc(var(--sub-posicao) - 64px)`). Tradução PT/EN em `traducoes.js`. Testes em `scripts/testar-legendas.mjs` (176 OK).
- **Comparar notas (`/compare`)** — `saveScore` atualiza também `pair` além de `items` (`web/src/pages/Compare.jsx`), senão o cartão e os controlos ficavam com a nota antiga e ↑/↓ repetiam o mesmo valor. Regressão no fumo do browser (`scripts/testar-fumo-browser.mjs`: ↑/↓ em `/compare` e modal «Comparar avaliação» da ficha; 24/24 OK) e regra registada em `AGENTS.md`.
- **Botão «Biblioteca» fora do player** — `Player.jsx` e `HlsPlayer.jsx` já não montam `PlayerLibraryMenu`/`.player-ferramentas` no leitor nativo; `Details.jsx` deixou de passar `ficha`/`onMarcarEpisodio` ao `Player`. As ações de biblioteca continuam na ficha. Teste de `scripts/testar-player-melhorias.mjs` atualizado (215 OK).
- **Teste do proxy** — `scripts/testar-proxy.mjs` fecha o servidor de teste (`closeAllConnections` + `close`) e sai com `process.exitCode` em vez de `process.exit()`, evitando o aborto aleatório do Windows (`UV_HANDLE_CLOSING`); `IDEIAS.md` marca o item como feito.

## 1.9.6

Sugestões «Podias gostar» na Home, legendas nativas mínimas com prazo e recurso a inglês, host da Watch Party herdado pelo membro mais antigo, atualização PWA automática, conquistas/Discord no idioma da interface, erros de cliente no log do servidor e ferramentas de teste (fixtures, mutações, browser, PWA e skill/hook).

- **«Podias gostar» (D-38)** — `server/src/services/gostos.js` (perfil puro: notas ≥ 80, mínimo 2, peso `score - 79`, dois géneros por tipo), `recomendacoes.js` (`getGenreIds` do TMDB em EN/PT-PT/idioma pedido, `ANIME_GENRES_PT`, `/discover` e Jikan, cruzamento (E), recurso ao 1.º género, exclusão da biblioteca e `intercalar` até 18); `GET /api/library/suggestions` atrás de `requireAuth`; `PodiasGostar.jsx` e `usePodiasGostar.js` em chunk adiado na Home, só com sessão, sem erro visível se falhar. Testes `server/test/recomendacoes-gostos.test.js` (7) e `scripts/testar-podias-gostar.mjs` (22).
- **Legendas no player nativo (D-40)** — `SubtitleTracks` deixa de montar todas as faixas (20+ na Cinejoy): só a escolhida é pedida por `obterTextoLegenda` com `AbortController` e prazo de 4 s e vira `<track>` com `blob:`; `useSubtitleSelection`/`indiceDepoisDeFalha` caem para o inglês se a preferida falhar e ficam em «Desligadas» se nenhuma carregar. O `/api/proxy` propaga o `close`/`aborted` do cliente com um `AbortController` até `seguirRedirectos`. Medido no She-Hulk S1E1: vídeo arranca em ~1 s (com todas as faixas ficava 20 s em 0:00). `scripts/testar-legendas.mjs`, `scripts/testar-proxy-redirect.mjs`.
- **Watch Party (D-37)** — o host passa a ser guardado no servidor (`room.host`); `membersPayload` envia `youAreHost` só ao próprio e `host` em cada membro sem expor ids de cliente. Quando o host fecha o stream, o membro mais antigo herda o papel; `WatchPartyContext` aceita o papel do servidor, pede `hello`/`sync-request` se o perde e `useVideoSync`/`useEmbedSync`/`useWatchPartySync` publicam o estado assim que o novo host o tem. `WatchPartyPainel.jsx` marca o host. `scripts/testar-watchparty-seguranca.mjs`.
- **PWA auto-update (D-46)** — com `injectRegister: false`, o VitePWA não aplicava os defaults do `autoUpdate`: `clientsClaim: true` em `web/vite.config.js` e o listener `controlling` fora do `waiting` em `useRegistarServiceWorker.js` (só recarrega se `isUpdate`) fazem o SW novo reclamar a página aberta, recarregar e limpar a revisão/ficheiro antigos e o cache `workbox-precache-v1-*`. Regressão `scripts/testar-pwa-atualizacao.mjs` (9 verificações, Edge/Chrome headless por CDP).
- **Paleta, i18n e Discord (D-42)** — `<PaletaComandos />` ganha `<ErrorBoundary fallback={null}>` próprio; `rotaPesquisa` e `resultadosParaOpcoes` sanitizam substitutos isolados (`codificarUrl`), o Header usa a mesma função e a paleta abre só pelo atalho Ctrl/Cmd+K (botão do cabeçalho e entrada do menu do telemóvel removidos). As 14 conquistas passam `label`/`desc` por `t()` (28 chaves PT/EN) e o Rich Presence escolhe «Paused»/«Pausado» por `idioma` (`usePresenca` → `discord.js`). Testes `testar-paleta.mjs`, `testar-i18n.mjs`, `testar-presenca-discord.mjs`, `testar-pesquisa.mjs`.
- **Erros do cliente no log (D-43, D-46)** — `POST /api/client-errors` público com rate limit de 30/min por IP, normalizador `server/src/services/errosCliente.js` e relator `web/src/lib/errosCliente.js` (tipo fechado, rota só com o 1.º segmento conhecido, URLs sem query/fragmento, tokens/segmentos redigidos, limites de mensagem/stack/nome/origem); `clientErros.js` no topo de `main.jsx`, `ErrorBoundary` e `LimiteAdiado` reportam no `componentDidCatch`; log JSONL com `tag: "cliente"`. `npm run logs:cliente` (`scripts/resumir-erros-cliente.mjs`) agrupa por tipo → rota → mensagem (contagem, última hora, nome, origem). Testes `scripts/testar-erros-cliente.mjs` (50), `server/test/client-errors.test.js` (5), `scripts/testar-resumir-erros-cliente.mjs` (20).
- **Testes e ferramentas (D-39, D-41, D-44–D-46)** — runner em camadas `scripts/testar.mjs` (rapido 74, servidor 23, lento 5; 102 no total) e CI com `npm run test:completo`; fixtures reais em `fixtures/externos/` (16 players e APIs) + `scripts/testar-fixtures-externas.mjs` + sonda diária `.github/workflows/sonda-externos.yml` (`scripts/sondar-externos.mjs`, `providerRegras.js`); mutações automáticas `scripts/mutar-critico.mjs` (19/19 apanhadas); `scripts/testar-fumo-browser.mjs` (login e fluxos reais no Edge/Chrome headless), `scripts/semear-conta-teste.mjs` e `scripts/abrir-app-local.mjs`; hook de pré-commit opcional (`.githooks/pre-commit`, `scripts/verificar-antes-commit.mjs`, `npm run hooks:instalar`, teste 15 verificações); três skills locais em `skills/` revistas pelo SkillSpector v2.14.0 (3 skills, 0 findings, `SAFE`, 100% completo); política de MCPs em D-45. As fixtures guardam CJK como escapes `\uXXXX` para respeitar a regra de não escrever CJK no repo (`sondar-externos.mjs` faz o mesmo ao gravar).
- **Documentação** — `DECISIONS.md` D-37–D-46, `IDEIAS.md` (feitas e decidido não fazer), `SKILLS.md` (runbooks 11 e 14–15), `AGENTS.md`, `CONTRIBUTING.md`, `README.md` e `fixtures/externos/README.md`; contagem da suite atualizada para 102 passos.
- **Verificação** — `npm test` 102/102 em 5 min 34 s (rapido 74, servidor 23, lento 5), incluindo `testar-pwa-atualizacao.mjs` e `testar-fumo-browser.mjs`; `npm run lint` 0, `auditar-pt-por-traduzir` limpo, `node scripts/verificar-cjk.mjs` e `git diff --check` limpos, `npm run build` OK.

## 1.9.5

Paleta de comandos (Ctrl/Cmd+K), filtro de nota mínima e link para o perfil, barra de nota nos cartões, dar nota = marcar visto, metas por `watched_at` e atalho `o` na Library. Watch Party com o host como referência (play/pausa/seek e sessão).

- **Paleta de comandos (D-33)** — `web/src/components/paleta.js` (lógica pura: páginas, filtro sem acentos, setas com volta, resultados validados), `paletaStore.js` + `usePaletaComandos.js` (estado externo lido com `useSyncExternalStore`, pesquisa em `/api/search` com atraso de 250 ms e respostas fora de ordem ignoradas), `PaletaComandos.jsx` ligado no Header; `scripts/testar-paleta.mjs`.
- **Library no URL e perfil** — filtro `?nota=60|70|80|90` em `web/src/library/urlLibrary.js`/`useLibraryUrl.js` (só fora de listas personalizadas, por `score`); o link «Ver o meu perfil» em `Settings.jsx` aponta para `/u/<username>`; `scripts/testar-library-url.mjs`.
- **Barra de nota e dar nota = visto (D-34)** — `notaVisual.js` (cor hsl 0→120 por nota 1–100) e `NotaBarra.jsx` no topo do cartaz (MediaCard, Library, UserProfile), com CSS `.card-rating`; `guardarItem` em `server/src/handlers/library.js`: `score` 1–100 grava `watched = 1`, tira da watchlist e limpa `paused`/`dropped`; `score: null` não marca; `watched: false` explícito desmarca; a `watched_at` antiga não é reescrita. `server/test/library-nota.test.js` (6 testes, cada caso com o mesmo `tmdbId` nas duas chamadas) e `scripts/testar-notas.mjs`.
- **Metas por `watched_at` (D-35)** — `anoDeMarcado` em `server/src/metas.js` com `updated_at` só como recurso para títulos antigos, usado por `contaFilmesPorAno` e `melhoresDoAno`; `routes/goals.js` e texto das metas atualizados; `scripts/testar-metas.mjs`.
- **Atalho `o` na Library** — `notaRapida.js` (puro) + `useAtalhoNotaRapida.js`: o cartão em foco guarda `onMouseEnter`/`onFocus` e `o` abre «Marcar visto e dar nota» (nota pré-preenchida; vazio = só visto). Corrigido também o `{t}` no `h3`/`alt`/noposter dos cartões da Library (devia ser `{titulo}`).
- **Watch Party (D-36)** — `KIND_ALLOWED` do servidor passa a incluir `playback`, `session` e `sync-request` (davam 400 «Evento nao permitido.», engolido no `.catch` do cliente) com validação de payload; `hello`/`sync-request` iniciais só depois de o stream abrir e em cada reconexão; `hello` entregue aos subscritores. `useVideoSync`, `useEmbedSync` e `useWatchPartySync` com o host como referência: só o host emite `playback`/`session` e responde a `sync-request`/`hello`; o convidado aplica e pede o estado quando o player dele mexe (autoplay, pausa ou salto). `WatchPartyPainel.jsx`: `maxLength={12}` (o código tem 8; era 5) e texto PT/EN a dizer que o host manda. `scripts/testar-watchparty-seguranca.mjs` (60 OK: guarda estática dos `kind`, eco real de `playback`/`session`/`sync-request` e payloads inválidos recusados) e `scripts/testar-embed-sync.mjs` (106 OK). Verificado no browser com dois clientes (normal + incógnito) e os ganchos reais: pausa do host para o convidado, continuação, convidado a tentar pausar volta ao ponto do host e seek do host no convidado.
- **Testes e docs** — `npm --prefix server test` 152/152; `testar-i18n` 38 OK, auditor limpo, `testar-solid` 2, `testar-ganchos-deps` 2, build OK, CJK e `git diff --check` limpos. `DECISIONS.md` D-33–D-36; `IDEIAS.md` atualizado.

## 1.9.4

Correções das issues #24–#48, legendas PT-PT/EN automáticas no leitor nativo, Home mais rápida no desktop (Lighthouse 86→99), estado do Discord com posição/pausa e troca dos ícones dos saltos de 10 s.

- **Home no desktop (Lighthouse 13.9.1, 3×, servidor local)** — hero em `<img>` com `srcSet` (só o slide ativo/anterior/seguinte), cartões com `srcSet`/`sizes`, favicon 32×32, fontes latin com `font-display: optional`, revelação das linhas só com `transform` e `useLayoutEffect` para `data-bg`/`--card-w`/`--poster-ratio`. Desktop 86→99 de performance, CLS 0,259→0, LCP 1,19→0,90 s, 2 490→976 KB; mobile 83→95, acessibilidade 95→100. Detalhes em `artifacts/web-quality-skills/relatorio-home.md` (D-30).
- **Legendas automáticas no nativo (D-12)** — `server/src/services/subtitles.js` (`temPortuguesEuropeu`, `temIngles`, `faltamIdiomas`, `completarLegendasNativo`) pede ao OpenSubtitles só os idiomas que faltam (PT-PT e EN, em paralelo, primeiras 3); `server/src/handlers/play.js` usa-o na Cinejoy e na VidLink; o MegaPlay pede EN quando não traz faixas (`animeLegendas.js`: `procurarLegendasAnime`, `legendasEnAnime`). `web/src/components/subtitles.jsx` cai para EN quando a preferência é PT e não há PT-PT. A faixa `kind: "thumbnails"` do MegaPlay deixa de aparecer como botão vazio no menu (`megaplayNativo.js`).
- **Player e Discord** — `PlayerControls.jsx`: `IconSaltar` ganhou `avancar` (o SVG base aponta para trás; o botão de avançar é o espelhado). `discord-presence.cjs`/`discord.js`/`main.cjs`: `position` no IPC e `startTimestamp = agora − posição` (o contador mostra a posição do vídeo); em pausa a linha de baixo diz `Pausado · S1E2` e `timestamps.paused` congela.
- **Validação NaN (issues #26, #28, #33, #37, #42–#48)** — `routes/progress.js` valida `tmdbId`/`tmdb`, `season`, `episode`, `position`, `duration`, `nextSeason`/`nextEpisode` e responde 400; `routes/comments.js` (`toIntOrNull`) converte inválidos em `null`. Teste novo `server/test/parametros.test.js`.
- **Segurança e sessão (issues #27, #35, #39)** — o login usa o username com `trim` no contador de falhas; `optionalAuth` faz o fallback `localUserFromToken` em modo remoto; o Watch Party lê o SSE com `fetch` em streaming e `Authorization: Bearer` (o `?token=` fica aceite para scripts), D-32.
- **Dados e UI (issues #25, #29, #30, #31, #34, #40, #41)** — `removerTagsHtml` só remove etiquetas HTML reais (`a < b` fica); a retoma de anime é consumida quando `resumeEp` existe; `pedirIngles` ordena por peso `q`; `express.json` sobe para `400kb` (o avatar aceita 300 000 caracteres); `@ana.` linka `ana` e deixa o ponto como texto, igual ao servidor; `toApiNotification.at` = `created_at`; `estadoAnikoto` lê `actualizadoEm` (`updated_at`).
- **Player e Electron (issues #32, #36, #38)** — `origemPermitida` aceita a origem atual da janela (porta alternativa do backend); `usePlayerFallback` só reinicia o timeout quando a fonte muda (um load já feito não é apagado); `useVideoProgress` religa os eventos quando o `videoRef.current` muda.
- **Lint e testes (issue #24)** — imports/parâmetros/variáveis sem uso, dependências do `I18nContext`, cleanup do `useCalendario` e escapes inúteis. `npm --prefix server test` (146), testes de progresso, comentários, menções, pessoa, anikoto, auth, watch party, presença, player, HLS, lint, CJK, build web e `git diff --check` passam.

## 1.9.3

A abertura em 3G/rede lenta passa a descarregar menos: CSS critico inline, CSS restante e chunks adiados (onboarding, feed, continua a ver, sino, mini-player, menu de conta, Watch Party e changelog) pedidos so' quando sao usados, `hls.js` em import dinamico, fontes locais, compressao brotli/gzip no servidor, runtime-config injetado no HTML, dicionario ingles fora do bundle principal e service worker so' depois do conteudo util. Entram a pagina de colecao («Parte de X»), o extrator Cinejoy local (sem `enc-dec.app`), cache em memoria do TMDB e o tempo relativo do sino recalculado no render.

- **Abertura em 3G/rede lenta (web)** — `web/cssCritico.js` separa `styles.css` em CSS critico (inlinado no `index.html`) e `virtual:estilos-restantes.css`; `useCssRestante` pede o restante depois do conteudo util nas rotas `/` e `/details/`, e logo nas outras. Componentes fora do bundle inicial: `OnboardingLazy.jsx`, `FeedSection` e `ContinueWatching` na Home, `NotificationBellPainel.jsx`, `WatchPartyPainel.jsx`, `ProfileMenuPainel.jsx`, `MiniPlayerAdiado.jsx`, `ChangelogAdiado.jsx` (`useChangelogAdiado`), todos com `LimiteAdiado.jsx` + `Suspense` para uma falha de chunk nao derrubar a app. `useHlsEngine.js` importa `hls.js` dinamicamente (so' quando ha uma fonte HLS; ficheiros progressivos ficam sem o pedir), repoe o contador de erros de rede em `FRAG_LOADED` e manda erros fatais de manifesto direto para `onErro`; `useNativeVideoSource` ganhou `tentarDeNovo`. As fontes Manrope/Archivo passam a ser locais (`web/public/fonts/`, OFL) em vez do `@import` ao Google Fonts. `web/index.html` ganha `preconnect`/`dns-prefetch` ao `image.tmdb.org`. `useRegistarServiceWorker` regista o PWA so' depois de `useConteudoUtilPronto` (fora do Electron); `vite.config.js` desliga `injectRegister` e tira do precache os chunks adiados. `web/i18nBuild.js` tira o bloco `pt` e o `en` do bundle principal: o `en` sai em `virtual:dicionario-ingles.js` e `dicionario-en.json`, carregado quando o idioma e' ingles ou trocado nas Definicoes; `useCssRestante`/`useRegistarServiceWorker`/`useChangelogAdiado` vive em `web/src/components/`.
- **Servidor: runtime-config e compressao** — `server/src/services/htmlIndex.js` (`paginaIndex`, `lerConfigRuntime`) injeta `window.MEIDA_RUNTIME_CONFIG` no HTML de `/`, `/index.html` e nas rotas SPA (e o dicionario EN quando `Accept-Language` pede ingles), eliminando o `fetch('/runtime-config.json')` antes do primeiro render; `main.jsx` usa o objeto inline e mantem o fetch como fallback em hospedagem estatica. `server/src/services/compressao.js` comprime respostas JSON acima de 1 KB (brotli q4/gzip 6) e serve `.br`/`.gz` gerados na hora e guardados em memoria para JS/CSS/HTML/JSON/SVG; assets e fontes com hash ficam `Cache-Control: immutable`. `server/test/runtime-config.test.js` cobre o HTML injetado, BOM, `MEIDA_REMOTE_DATA_BASE` e o dicionario EN.
- **Home e TMDB mais rapidos** — `tmdb/base.js`: cache em memoria de 5 min (LRU 400) com deduplicacao de pedidos em voo, disco como recurso se a rede falhar (`__limparCacheTmdb`). `tmdb/normalizar.js`: indice titulo/ano (`tvidx:*`) lembrado em memoria (ate 5000) para nao fazer ~100 leituras sincronas por `/api/catalog`. `tmdb/catalogo.js`: a Home espera no maximo 250 ms pelas notas do Letterboxd; se nao chegarem, usa o `top_rated` do TMDB e o scraping continua em segundo plano.
- **Colecao de filmes («Parte de X»)** — `tmdb/detalhes.js` (`colecaoDe`, `getCollection`) e `/api/collection?id=` devolvem nome, sinopse e filmes localizados (recurso ao ingles quando falta traducao); a ficha recebe `collection` so' com id/nome/cartaz. `/collection/:id` (`web/src/pages/Collection.jsx`, lazy) mostra backdrop, cartaz, sinopse e grelha de `MediaCard`; `Details.jsx` liga «Parte de X». `scripts/testar-colecao.mjs` cobre TMDB, rota, cliente, pagina e ligacao.
- **Cinejoy nativo sem `enc-dec.app`** — `server/src/services/cinejoyNativo.js` sela o pedido localmente com `crush.wasm` (`api.wing.st`, `WebAssembly` sem imports, validado entre 1 KB e 1 MB) e AES-256-GCM (`selarPedido`, `aadCinejoy` com `lumen-gate-v2` + versao + keyId + chave efemera, `decifrarResposta`), exportados para teste. A lista de servidores vem de `api.wing.st/servers` (cache 10 min, recurso `Light/Nebula/Solara/Polaris`); o extrator tenta cada servidor, continua no 404, exige `#EXTM3U` e sonda a primeira variante no CDN (`Origin: https://cinejoy.pk`). O aviso de falha do nativo em `Player.jsx` usa `mensagemNativoFilme` (sem citar MegaPlay) e tem **Tentar de novo**; `scripts/testar-cinejoy-nativo.mjs` cobre o selo local, AAD/GCM e os servidores.
- **Sino e onboarding** — `NotificationBell.jsx` calcula `quando` no render a partir de `items` (`haQuanto(n.createdAt)`), por isso o texto acompanha a troca de idioma e cada atualizacao da lista; `tempo.js` continua no bundle principal e `NotificationBellPainel.jsx` (adiado) so' mostra `n.quando`. `Onboarding.jsx` atualiza o estado local (`setEstado(novo)`) ao fechar e ao concluir, para a folha fechar sem recarregar.
- **Testes e verificacao** — `npm test` (novo `testar-colecao.mjs`), build, `testar-solid`, `testar-i18n`, `testar-tempo`, `testar-web`, `testar-onboarding`, `testar-ganchos-deps`, CJK e `git diff --check`. No browser (Edge CDP, sessao real, instancia temporaria): onboarding, feed da Home, Continua a ver, sino e mini-player carregam os chunks adiados com 200, sem erros; o sino passou de «agora mesmo» para «just now» e voltou com o painel aberto; nao houve pedido a `tempo-*.js`.

## 1.9.2

O VidRift e o VixSrc entram como fontes de filmes/series (o VidRift tambem em anime), com progresso e Watch Party por postMessage e adblock medido no Electron. O player ganha mini-player, proximo episodio, painel de definicoes, menu de fontes, biblioteca dentro do player, gestos, saltos de 10 s e confirmacao de maratona. As fichas ganham creditos clicaveis e pagina de pessoa; a Home volta a abrir com o slideshow de destaques; as preferencias de notificacoes ficam em Definicoes. As importacoes MAL/AniList/Letterboxd deixam de apagar valores locais e os filtros da Biblioteca ficam no URL.

- **Embeds: fontes novas, ordem viva/morta e fonte ativa certa** — o **VidRift** e o **VixSrc** entram como fontes de filmes/series (o VidRift tambem em anime, com `sub=pt` e `dub=1` no dub). O health-check testa o `MoviesAPI`, aceita o 403 `Embed this page in an iframe.` do VidRift como player vivo (so no dominio exato `embed.vidrift.net`) e usa a cache `provider-health-3`. O `SourceSelector` ordena as fontes vivas primeiro, marca a fonte que o `Player` esta a usar (`onFonteAtiva` tambem no auto-fallback) e ignora uma fonte guardada que tenha morrido. Com o autoplay desligado, o VidRift recebe `autoplay=0`. `scripts/testar-embeds.mjs` cobre tudo.
- **Embeds: progresso e Watch Party por postMessage** — `web/src/lib/embedSync.js` valida os dominios exatos `embed.vidrift.net` e `vixsrc.to` (so `https`), normaliza os eventos do VidRift (`progress`, `paused`, `unpaused`, `ended`, `state`) e do VixSrc (`PLAYER_EVENT` no envoltorio e direto), decide os comandos e tem o registador de progresso (a cada ~5 s, forcado ao pausar/saltar/fim, sem repetir o mesmo par). `web/src/components/useEmbedSync.js` valida `source` e `origin`, envia sempre com o `origin` do embed (nunca `*`), pede `vidrift:get-state`/`resume` ao carregar e quando chega o `startAt`, responde a `sync-request` em 0/600/1500/3000 ms e aplica `playback` remoto no VidRift; o VixSrc so emite eventos (nao tem ouvinte de mensagens). `Player.jsx` liga o gancho, `Details.jsx` esconde o aviso do Watch Party nas fontes VidRift, limpa o `tempoVivoRef` ao trocar de fonte e o painel passa a mencionar o VidRift. `scripts/testar-embed-sync.mjs` cobre tudo (102 OK). No browser: VidRift recebe `pause`/`resume`+`play` e responde; VixSrc emite `PLAYER_EVENT` com origem e `source` certos; trocar VidRift→VixSrc leva `startAt` da posicao reportada; com autoplay desligado o VidRift fica em `paused: true` e o VixSrc so arranca depois de «Carregar video» (limitacao registada em `IDEIAS.md`).
- **Adblock dos novos embeds** — `electron/adblock.cjs`: entraram para `AD_HOSTS` o script de anuncios do VidRift (`kappascurrane.rest`, `sebundydis.com`), os popunders/tracking que carrega (`eryngosseamrog.cyou`, `eideticappealsoreodon.cfd`, `intellipopup.com`, `usrpubtrck.com`, `yamaexchange.com`, `s8ey.com`) e os do VixSrc (`spbgc.com`, `my.rtmark.net`, `bef77.com`, `analytics.vixcloud.cc`). Ficaram em `NEVER_BLOCK` os CDNs de video/legendas (`hscow.com`, `darkbright6.top`, `grey58.top`, `vix-content.net`, `vixsrc.to`). `scripts/testar-adblock.cjs` passou com 46 anuncios bloqueados e 27 URLs livres. Verificado no Electron (janela escondida, `installAdBlock` real, Player dentro da app, clique real no centro do iframe): o VidRift bloqueou `kappascurrane.rest` e `sebundydis.com`, nao abriu popup e o video continuou (7,3 s → 11,3 s → 16,3 s); o VixSrc bloqueou `analytics.vixcloud.cc` (2 pedidos) e `spbgc.com`, nao abriu popup e o video continuou (5,4 s → 9,4 s → 14,4 s), com os segmentos de `vix-content.net` a passar.
- **Player: mini-player, proximo episodio, biblioteca e gestos** — `MiniPlayerProvider`/`MiniPlayer` no topo da app usam o mesmo `HlsPlayer` em modo `mini`; ao sair de uma ficha com video nativo recente (>3 s e progresso ha menos de 15 s), o video continua num canto e «Abrir na ficha» volta a `/details/:tipo/:id?s=&e=&t=` no mesmo segundo. No fim de um episodio, o player nativo mostra «Proximo episodio em 5 s» com **Ver agora** e **Cancelar** (`nextEpisodePos()` inclui mudar de temporada e o episodio global dos animes; nao aparece em filmes nem no ultimo episodio). `PlayerLibraryMenu` guarda watchlist, visto, nota 1–100 e «Terminei o episodio {n}» dentro do player. `usePlayerGestos` da duplo toque esquerda/direita (−10 s/+10 s) e deslizar vertical para brilho/volume, com o toque simples adiado 280 ms. Trocar de fonte guarda o segundo atual em `tempoVivoRef` e retoma nesse ponto nas fontes nativas; o `Details` passou a usar `posicaoTroca`/`startAtEfetivo` e o `useProgresso` deixou de consumir o `?t=` antes de os detalhes chegarem.
- **Player: definicoes, barra e qualidade** — saltos de 10 s na barra (`tempoPlayer.js`); engrenagem com painel unico (`PlayerSettings.jsx`): velocidade de 0.25x a 2x, encaixe (original/preencher/esticar), brilho 50–150% e temporizador de sono (15/30/45/60 min, pausa no fim e conta tempo de relogio); menu Fontes dentro do player (`SourceMenu.jsx`); chip do temporizador; velocidade, encaixe e brilho lembrados no browser (`useVelocidade`, `useAspeto`, `useTemporizadorSono`). O `HlsPlayer` arranca em 1080p (`testBandwidth: false`, `abrEwmaDefaultEstimate: 10_000_000` em `useHlsEngine.js`) e o ABR continua a descer se a rede nao aguentar. A tranca manual cobre o health-check (`usePlayerFallback`) e o erro fatal (`Player.onErroNativo`), que mostra «{fonte} falhou» e **Tentar de novo**; erros de manifesto vao direto para `onErro`. O `adminRouter` passou a limitar so `/admin` (o limitador global apanhava `/api/proxy` e ao 31.º pedido o video recebia 429). Barra compacta e painel cabem de 320 px a 1440 px sem transbordo. Depois de 3 episodios abertos sozinhos em autoplay, o fim do episodio pergunta «Ainda estas a ver?» com **Continuar a ver** e **Parar** (`LIMITE_AUTOPLAY = 3`, `pedirConfirmacao`). `scripts/testar-player-melhorias.mjs`, `testar-hls-attach.mjs` e `testar-rate-limit.mjs` cobrem estas rondas.
- **Creditos de anime, creditos clicaveis e pagina de pessoa** — as consultas AniList pedem `staff`, `studios`, `characters` e `voiceActors`; `normalizarCreditosAnilist` separa elenco de vozes (personagem + voice actor) de equipa tecnica, realizadores e estudios (cache `anilistmeta:v3:`/`v5:`, com recurso a v2 se a AniList falhar). `CreditosAnime.jsx` e `CreditosFilme.jsx` mostram os creditos na ficha; `/person/:source/:id` (`tmdb` ou `anilist`, `GET /api/person`) tem foto, funcoes, nascimento, local, biografia e filmografia paginada (`useFilmografiaPessoa` + `juntarFilmografia`, lotes de 4 paginas de 25), filtros por tipo/papel no URL e «Ver mais» de 24 em 24. `LinkPessoa`/`useOrigemFicha` guardam a ficha de origem e mostram «Voltar a [titulo]». `scripts/testar-creditos-anime.mjs` e `testar-pessoa.mjs` cobrem.
- **Preferencias de notificacoes** — quatro interruptores em Definicoes → Perfil → Notificacoes (respostas, gostos, novos seguidores e mencoes), guardados em `users.meta.notificacoes` (`server/src/notificacoesPreferencias.js`), lidos por `criarNotificacao` antes do `INSERT`; `GET/PATCH /api/notifications/preferences`, `useNotificacoes.js` no cliente. Desligar um tipo nao apaga avisos antigos.
- **Importacoes MAL/AniList/Letterboxd sem apagar dados locais** — `importLibraryItem` usa `camposMudados` (funcao pura em `server/src/store/importacao.js`): um valor vazio da fonte nunca apaga o local, datas (`updated_at`, `watched_at`, `rated_at`) nao sao tocadas e a resposta traz `added`, `updated` e `unchanged`. `server/test/importacao.test.js` cobre.
- **Home, Biblioteca e AniList** — a Home volta a abrir com o slideshow de destaques no topo (`pickHeroes` em `web/src/home/destaques.js`, so titulos com `backdrop`) e um fundo ambiente desfocado para quem nao escolheu imagem nem padrao; o feed de atividade fica logo abaixo. Os filtros e a ordenacao da Biblioteca vivem no URL (`urlLibrary.js`, `useLibraryUrl.js`, com `replace` para o voltar sair da Library), por isso voltar de uma ficha repoe a vista. `getAnilistMeta` deixa de guardar em memoria o resultado de recurso quando a AniList falha (`testar-anilist-meta-fallback.mjs`).

## 1.9.1

O nativo de filmes/series e o MegaPlay passam a funcionar na versao web. O Render nao alcanca o CDN da Cinejoy (`fetch failed`), por isso o pedido sai do servidor de dados (FadeHost), que ja' tem a rota e o proxy assinado. No desktop e no dev local nada muda: o nativo continua a sair do servidor local. Nos animes, quando a fonte so' traz ingles, as legendas entram pelo OpenSubtitles so' em PT-PT (o PT-BR nao entra). A mesma versao traz o feed social, o historico medido por tempo, os esqueletos de carregamento e o guia de estilo.

- **`web/src/lib/nativoWeb.js` (novo)** — `baseNativo()` so' devolve uma base no browser hospedado (`noBrowser()`), com `MEIDA_NATIVE_BASE` a ganhar ao `MEIDA_REMOTE_DATA_BASE`; em localhost e no Electron devolve `""`. `ehApiNativo()` cobre so' `/api/nativo` e `/api/anime/megaplay`. `absolutizarNativo()` torna os caminhos `/api/proxy?...` absolutos para o relay.
- **`api/client.js`** — as duas rotas nativas passam pelo relay quando ha' base; as restantes rotas locais continuam a sair da origem do site. **`Player.jsx`** — o portao passou a `active?.native && (!noBrowser() || baseNativo())`. **`useNativeVideoSource.js`** — absolutiza `sources` e `subtitles` antes de os entregar ao hls.js.
- **Servidor** — sem codigo novo: a rota `/api/nativo` e o proxy assinado ja' existiam. O FadeHost foi atualizado de 1.8.9 para 1.9.0 (a rota so' entrou na 1.9.0) e passou a responder `native: true` em 4,3 s.
- **Medido no FadeHost (2026-12-09)** — playlist `200` com CORS `*`; variante `200` (536 KB); primeiro segmento `200` (394 KB, fMP4 `styp/msdh`); legenda `200` (`text/vtt`). No Electron a sério, com a app servida em `lvh.me` (modo web, `electron:false`): `/api/nativo` e `/api/proxy` `200`, `video.readyState=4`, duracao `8348 s`, a tocar aos 21,7 s, 7 faixas de legendas e nenhum iframe.
- **Legendas de anime em portugues** — `server/src/services/animeLegendas.js` (novo): o URL `/stream/ani/{anilist}/{ep}` da' o id do AniList e o episodio; a AniList da' `idMal`, titulo, ano e formato; o TMDB (match por titulo/ano) da' o IMDb; o OpenSubtitles da' as faixas PT-PT (o PT-BR nao e' usado). Se o cliente mandar `imdb` (o `details.imdbId` do TMDB), esse tem prioridade e poupa o match. Sem IMDb, procura por titulo+ano (`year` evita o live-action homonimo). Cache de 30 dias por anime; prazo de 6 s no OpenSubtitles para a legenda nao atrasar o video. Corre em paralelo com a extracao. A temporada vem do nome da temporada no TMDB (ex.: AoT S2, Demon Slayer Entertainment District) ou, sem match, do titulo (`Season 2`/`2nd Season`/`Second Season`); sem nenhum, 1 (One Piece/longas, com episodio absoluto). Partes 2+ sao saltadas para nao dar a legenda da parte 1.
- **`searchSubtitles` / `pesquisarPortugues`** — `searchSubtitles` passou a aceitar `query` + `year` e `timeoutMs`; `parametrosBusca()` e' puro e testado. `pesquisarPortugues()` pede so' `pt-pt` (o codigo `pt` devolve zero); sem faixa europeia, fica sem legenda. O comportamento por IMDb ficou igual.
- **Bloqueio de utilizadores** — `blocks` (migracao 11), `store/blocks.js` (novo), rotas `POST/DELETE /api/users/:id/block` e `GET /api/blocks`. Bloquear apaga follows e notificacoes nos dois sentidos; o perfil de quem bloqueou fica escondido (404 para quem foi bloqueado). Comentarios, respostas, gostos e mencoes ficam fechados nos dois sentidos; a pesquisa e as sugestoes de `@` escondem os bloqueados. A lista de bloqueados fica em Definicoes -> Perfil.
- **Desfazer desfaz o aviso** — `unfollowUser` e `unlikeComment` apagam a notificacao que criaram; `criarNotificacao` recusa novos avisos entre bloqueados. As duas accoes ficaram idempotentes: repetir a chamada tambem limpa avisos antigos.
- **Apagar a conta** — `POST /api/auth/account/delete` (`requireAuth`, 20/h por IP) exige a password atual e a palavra `DELETE` na interface. A conta e' anonimizada: `username = 'apagado:<id>'`, `password_hash = '!'`, avatar/bio/metas a NULL, `is_public = 0`, `deleted_at`; biblioteca, progresso, listas, follows, notificacoes, bloqueios, atividade, gostos e `user_tokens` saem. Os comentarios ficam com o corpo vazio (`deleted_at`) para as respostas de outras pessoas nao cairem por CASCADE — a decisao esta' em `store/account.js` e na `IDEIAS.md`. O nome antigo fica livre; o tumulo nao entra em pesquisas, perfis, follows nem no login (`getUserByUsername`/`getUserById`/`getUserSession` filtram `deleted_at`).
- **Repor a password (admin)** — `POST /api/admin/users/:username/password` e `DELETE /api/admin/users/:username` (`x-admin-token`; 404 sem token ou com token errado; 30/15 min). `scripts/admin-conta.mjs` evita as aspas do PowerShell. A reposicao nao devolve a password nem a hash.
- **Sessoes por versao de password** — migracao 12 (`users.token_version`, `users.deleted_at`). O JWT leva `v`; `userFromToken` compara-o com `getUserSession`. Repor a password incrementa a versao e fecha as sessoes antigas dessa conta, sem mexer nas outras. Tokens anteriores a migracao (sem `v`) valem 0 e continuam validos. Apagar a conta tambem incrementa a versao, para o caso de algum caminho esquecer o `deleted_at`.
- **UI** — Definicoes -> Contas -> Apagar conta (password atual + `DELETE`, botao desativado ate bater certo); o login avisa que, sem email, a reposicao e' manual; comentarios de contas apagadas mostram "Conta apagada" e nao ligam ao perfil.
- **Feed social (`/feed`)** — `GET /api/feed/social` (`store/feed.js`) junta a atividade, as notas com data e os comentarios de topo so' de perfis publicos que se seguem, sem bloqueios nos dois sentidos. Migracao 13 (`library.rated_at`, retrato do comentario); a nota so' ganha data quando a pessoa a muda. A Home passa a abrir o feed completo (`FeedAtividade`).
- **Historico por tempo** — `store/progress.js` soma os segundos por titulo; a pagina mostra uma barra por titulo (episodios e tempo) e uma barra por mes medida em tempo, com os episodios no `title`. O `/stats` passou a mostrar o tempo por mes em barras e a cobertura da duracao. O teste usa tempos diferentes por mes e soma dois episodios.
- **Biblioteca em separadores** — o Historico passa a separador ao lado de «A minha lista»; o menu de legendas cabe no ecra e a barra do player fica visivel com o menu aberto.
- **Calendario, retoma e legendas proprias** — calendario de episodios (`/api/calendar`, cache propria), retoma por episodio, legendas proprias, presets, saude das fontes, sub/dub por episodio, codigos de erro e cabecalhos. O proxy passa a assinar por 6 h.
- **Esqueletos de carregamento (`web/src/components/Skeletons.jsx`, novo)** — `HeroSkeleton`, `RowsSkeleton` e `GridSkeleton` usam as mesmas medidas dos cartoes reais (184x272) e o mesmo `.grid`, por isso o ecra nao salta quando os dados chegam. O esqueleto e' visual (`aria-hidden`) e o texto acessivel fica num so' `role="status"`. Entra na Home, nas categorias, no Descobrir, na pesquisa, na Biblioteca, no «Ver todos», nos perfis e no Manga. Com `prefers-reduced-motion` o brilho fica estatico.
- **Descobrir** — um pedido novo limpa `items`, `page` e `hasMore` e mostra 12 esqueletos; «Carregar mais» mantem os resultados e poe 6 esqueletos por baixo.
- **Guia de estilo** — `/styleguide` (ferramenta interna; ligada em Definicoes -> Avancado) com os componentes e as medidas da interface (`Styleguide.jsx` e `Styleguide.css`, novos).
- **Singular e plural** — «1 dia com atividade», «1 titulo», «1 visto» e «1 episodio» passam a estar no singular; a confirmacao de bloqueio avisa que os follows e as notificacoes dos dois lados nao voltam.
- **Testes** — `server/test/conta.test.js` (reposicao fecha a sessao antiga; apagar limpa os dados, mantem a resposta de outra pessoa e esconde o tumulo). `ESPERADOS` cobre as funcoes novas.

Verificacao: `testar-cinejoy-nativo` 12 grupos (inclui a regra PT-PT sem recurso a PT-BR e uma prova ao vivo de Frieren e AoT S2). Medido a 2026-12-09 pelo chain AniList->TMDB->OpenSubtitles: AoT S2E1 devolve 2 faixas PT-PT em 846 ms; Frieren E1 devolve 1 PT-PT em 963 ms; Demon Slayer Entertainment District E1 devolve 1 PT-PT em 1161 ms; One Piece E1 nao tem PT-PT no OpenSubtitles e ficou sem legenda (antes caia para 3 PT-BR). O codigo `pt` devolve zero no OpenSubtitles; por isso `pesquisarPortugues()` pede `pt-pt` e so' depois `pt-br`. A rota HTTP local nao foi medida nesta alteracao; antes, o MegaPlay respondeu 403 ao `getSources` (upstream). Contas: `npm --prefix server test` 89/89, incluindo `conta.test.js`.

## 1.9.0

O nativo de filmes/series deixa de desistir a' primeira falha: o servidor tenta os outros servidores da Cinejoy e a app volta a pedir sozinha. Na web o nativo deixa de ser tentado (o CDN nao responde de la') e o iframe abre limpo.

- **Cinejoy: um CDN que recusa nao mata a tentativa** — o extractor continuava a devolver falha quando a sonda ao primeiro servidor falhava, apesar de os outros poderem estar noutro host. Agora cada servidor e' tentado por ordem (Light, Nebula, Sirius, Polaris), a sonda corre por servidor e a extracao so' falha quando todos falham ou o prazo de 12 s acaba. O codigo da ultima falha e' o que chega ao cliente.
- **App: novas tentativas com espera crescente** — `web/src/components/nativoTentativas.js` (novo) decide o que vale a pena repetir: falhas passageiras (`rede`, `tempo`, `http`, `sem_video`, pedido que nem chegou) voltam aos 2, 5, 10, 20 e 30 s, sem limite de tentativas; `sem_data_id` e `url_invalido` sao definitivos. O gancho `useNativeVideoSource` agenda a tentativa, cancela-a ao sair da fonte e, quando o nativo responde, o Player troca do iframe para o HlsPlayer sozinho. O iframe continua a tocar entretanto.
- **Web: o nativo nao e' tentado** — `Player.jsx` so' usa o nativo fora da versao web. Medido a 2026-12-08: o mesmo pedido devolve `native: true` em ~1 s no servidor local e `codigo: "rede"` ("o CDN do video nao respondeu (fetch failed)") a partir do Render, onde o CDN da Cinejoy nao responde. No site o iframe abre de imediato, sem o aviso "Nativo indisponivel" por cima de um player que funciona.
- **Dependabot (`glob`)** — o alerta `GHSA-c6wh-w8c3-cv3g` so' fecha no `glob` 14.0.6+. Overrides para `glob@14.0.8` e `@electron/asar@4.3.4` (o asar 3 usava `promisify(glob)` e nao funciona com a API nova; o 4 usa `glob@^14` e expoe `createPackageFromStreams`/`statFile`, que sao o que o electron-builder chama). Os dois lockfiles ficaram sem `glob` vulneravel; `npm audit` a 0 no `web/` (na raiz resta o `zod` high, anterior). O `npm run app:pack` x64 foi corrido com o asar 4.

Verificacao: `npm --prefix server test` 83/83; `testar-cinejoy-nativo` 8 grupos (inclui CDN recusado -> servidor seguinte); `testar-nativo-motivo` 79 ok; `npm run build` OK; lint 0; CJK limpo; `app:pack` OK. Na app Electron real (perfil isolado, Fight Club): com `/api/nativo` bloqueado caiu no iframe ("The request to the server failed") e, depois de desbloquear, o nativo voltou sozinho em 5 s e tocou (duracao 8348 s).

## 1.8.9

O player nativo de filmes/series passa a ter uma fonte que funciona nesta rede: a Cinejoy. O VidLink continua como alternativa.

- **Extractor Cinejoy (`server/src/services/cinejoyNativo.js`)** — `enc-dec.app/api/enc-cinejoy` cifra o pedido, o `data` vai como corpo para `api.wing.st/g`, os bytes voltam e o `dec-cinejoy` abre o JSON com `stream[0].playlist` e `captions`. O CDN (`lightspeed.st`) exige `Origin: https://cinejoy.pk`; sem ele responde 404 "Removed". O video vai pelo nosso proxy, que deriva o `Origin` do `referer` e reescreve a playlist (incluindo `#EXT-X-MAP` e as faixas de audio).
  - Os segmentos tem extensao `.png` e `Content-Type: image/png`, mas sao fMP4 normal (`styp`/`msdh`). Medido no Fight Club: 2088 segmentos, 8349 s.
  - **Prazo:** 12 s para os quatro servidores (cada pedido usa o que sobra, no maximo 6 s) e 4 s para a sonda ao CDN. Esgotado, devolve `codigo: "tempo"` e o handler **nao** tenta o VidLink, que somaria ~30 s.
  - **Guarda:** sonda o master e a primeira variante antes de responder `native: true`.
- **OpenSubtitles quando falta portugues** — `nativeParams` passa a levar `imdb`; se a Cinejoy nao trouxer nenhuma faixa `pt`/`pt-BR`, `filmeNativo` pede `pt,pt-br` ao OpenSubtitles e junta as 3 melhores (URL `/api/subtitles/download/:fileId`). Se o OpenSubtitles falhar, o video fica com as faixas que a fonte deu.
- **`/api/nativo` e' local (`web/src/api/client.js`)** — faltava em `LOCAL_API_PREFIXES`: em modo "dados na nuvem" o pedido ia para o servidor remoto e respondia 401, e o player caia sempre no iframe. Visto na app Electron real a 2026-12-06.
- **Avisos por baixo do player** — "As legendas proprias..." e "Watch Party: aqui (Providers)..." so' aparecem quando a fonte escolhida nao e' nativa.

Verificacao: `npm --prefix server test` 83/83; `npm test` completo OK; `npm run lint` 0; `npm run build` OK; `testar-legendas` 121 ok; `testar-cinejoy-nativo` 7 grupos; CJK limpo. Captura na app Electron (perfil isolado): Fight Club a tocar 0:04/2:19:08, 1080p, 10 faixas (7 Cinejoy + 3 PT-BR OpenSubtitles).

## 1.8.8

Auditoria das 12 fontes, uma fonte nova e o primeiro player NATIVO de filmes/series (ate' agora so' o anime o tinha).

- **Auditoria (2026-12-06)** — 10 fontes vivas de 12. Mortas: `moviesapi` (`ENOTFOUND` em `moviesapi.to` e no `vidspark.to` para onde redireccionava no iframe) e `vidapi` (HTTP 200 com "404 — page not found"). O `vidlove` falhou com `EAI_AGAIN` e ficou como estava: e' DNS transitorio, nao um provider morto.
- **MoviesAPI para o fim** — era a 1.a fonte e estava morta: a lista abria nela e caia sempre no fallback. Passou para o fim, como o VidAPI e com o mesmo criterio (pode voltar). Entra em `buildEmbedSources` por uma constante propria (`PROVIDER_MOVIESAPI`) para nao desaparecer do seletor.
- **VidNest (filme + serie)** — fonte nova, medida no browser: `/movie/27205` carrega com duracao 8888 s (Inception) e `/tv/1399/1/1` com 3697 s (Game of Thrones S01E01), os dois com `readyState 4` e o tempo a avancar. A pagina e' uma casca de JS (~800 bytes no `curl`), por isso quem prova e' o browser.
- **Player nativo de filmes/series (`vidlink-nativo`)** — extrator novo em `server/src/services/vidlinkNativo.js`: `enc-dec.app/api/enc-vidlink` cifra o TMDB, `vidlink.pro/api/b/...` devolve as qualidades mp4 assinadas e as legendas (15 faixas no Fight Club, 13 na serie). A rota `/api/nativo` devolve video e legendas ja' pelo nosso proxy, que ja' encaminhava `Range` (sem isso nao se avancava num filme de 2 h).
  - **Guarda:** antes de responder `native: true`, o extrator faz um pedido `Range` ao CDN. Sem bytes, responde `native: false` e o iframe abre de imediato — sem 15 s de ecra preto. Medido a 2026-12-06: `bcdn.hakunaymatata.com` responde 428 sem cabecalhos e 429 com eles, tanto no Node como no Chromium; nesta rede o nativo ainda cai no iframe, noutra pode tocar.
  - **Health-check:** sonda propria (`probeNativoFilme`) e **nao** marca a fonte como morta quando so' o nativo falha — o iframe da mesma pagina continua a servir, e tirar a entrada matava-o tambem.
  - **Erros:** os codigos vao para `mensagemNativo`; quando a fonte e' de filme/serie e nao de MegaPlay, o Player mostra a mensagem generica (as especificas dizem "o MegaPlay", que ali seria mentira).
- **Adblock** — a lista estava desactualizada desde 2026-11-10: o VidCore passou a resolver no `vidnest.pro` e os anuncios mudaram para `adsco.re` (~70 pedidos), `bicea.org` (30), `antiadblocksystems.com`, `show-creative1.com`, `1xbet-official.wiki`, popunders `.cfd`/`.qpon`, `horefund.com`/`ailettefritts.com` e tracking GTM/GA. Mais 12 dominios. O `tropascdn.click` — de onde saem o `master.m3u8` e os segmentos `video/MP2T` — entrou em `NEVER_BLOCK` e no teste, porque bloquear esse nome deixava o player preto sem erro.
- **`scripts/medir-adblock.cjs`** — repete a medicao em qualquer player, com o content-type de cada pedido e uma sonda ao `<video>` (desce aos frames, forca o play e diz se o tempo avanca).

Verificação: `npm --prefix server test` 83 pass, 0 fail; `npm run lint` 0; `npm run build` OK; `node scripts/testar-adblock.cjs` 32 bloqueados / 18 livres; `node scripts/testar-vidlink-nativo.mjs` ok; CJK limpo.

## 1.8.7

Fecha os 20 alertas do Dependabot que restavam — todos `Development` e transitivos — com `overrides`, não com dispensas. Nada muda no que o utilizador vê.

- **`tar` 8.1.2** (raiz) — os 16 alertas do node-tar (PAX, symlinks, framing, memória) só fecham em 8.x. O `app-builder-lib` 26.18.0 continua a pedir `^7.5.7`, por isso o override é a única forma de lá chegar. Não ficou pelo `npm install`: o `npm run app:pack` foi corrido a sério com o tar 8 e empacotou o instalador x64 completo (asar, nativos x64, NSIS e blockmap).
- **`minimatch` 11.0.10** (raiz e `web/`) — DoS por globparts e o `escape()` dos 4 alertas. O `glob@7`, o `filelist` e o `workbox-build` pedem `^3`/`^5`; o `npm run build` foi corrido com o 11 e o PWA saiu inteiro.
- **Escopo** — tudo `Development` e transitivo: nada disto vai para o instalador, é só a cadeia de build.

Verificação: `npm run build` OK, `npm run app:pack` OK (x64, nativos corrigidos), `npm --prefix server test` 83 pass, 0 fail, CJK limpo.

## 1.8.6

Corrige os 11 alertas do CodeQL que sobravam (os outros 31 foram dispensados com motivo) e sobe o react-router e o tar. Nada muda no que o utilizador vê.

- **`react-router-dom` 6.30.6 → 7.18.7** — fecha os 4 alertas do Dependabot: ReDoS em `matchPath`/`matchRoutes` e os open redirects de `redirect()`/`Link`/`useNavigate`. A utilização é toda declarativa (`BrowserRouter`, `Routes`, `Link`, `useNavigate`, `useParams`, `useSearchParams`), sem loaders nem `json()`/`defer()` — os 38 ficheiros que importam `react-router-dom` não mudaram uma linha. Build e lint passam; a navegação foi verificada em `/`, `/library` e `/details/tv/1399`.
- **`tar` 7.5.22 → 7.5.24** — último patch da 7.x e o único alerta do tar que fecha sem major (#43). Os outros 16 continuam a exigir tar 8, que o `app-builder-lib` 26.18.0 (o mais recente) ainda não aceita (`^7.5.7`).
- **Type confusion (#2/#3)** — `resolveLang` (`tmdb/base.js`) e `resolverIdioma` (`tmdb/localizacao.js`) só aceitam `string`: `?titleLang=a&titleLang=b` chega como array e `?titleLang[x]=1` como objeto, e nenhum dos dois pode ser chave do `LANG_MAP` nem voltar como idioma.
- **Laço sem tecto (#1)** — `discoverManga` limita os tipos a 6. Cada tipo é um pedido ao Jikan com 400 ms de espera; `?types=a,b,c…` com centenas de entradas prendia o servidor durante minutos.
- **Exception text (#33)** — a mensagem de erro das legendas perde `<`, `>` e quebras de linha antes de ir no corpo `text/vtt` (era o `err.message` cru, que pode trazer o URL do extractor).
- **Double escaping (#40/#41)** — o `decodeEntities` do Letterboxd passa a ser uma só passagem: em cadeia, `&amp;quot;` virava `&quot;` e depois `"`.
- **Sanitização incompleta (#42/#43)** — a remoção de tags do TVMaze e do Jikan repete até estabilizar (numa só passagem, `<scr<script>ipt>` deixava `<script>`).
- **Hash fraco (#34)** — o nome dos ficheiros de cache passa de SHA-1 para SHA-256; só invalida a cache antiga.
- **Rate limit (#7/#8)** — `rateLimiter(20, 60 s)` nos logins OAuth do AniList e do MAL.
- **31 alertas dispensados com motivo** — 4 SSRF (URL validado antes do fetch: `alvoSeguro`, origem/path do MegaPlay, host fixo do Real-Debrid, wrapper `netFetch`), 2 rotas estáticas (`runtime-config.json`, fallback SPA), 2 rotas que já têm `rateLimiter` próprio, 1 SSE e 21 de testes (`used in tests`).

Verificação: `npm --prefix server test` 83 pass, 0 fail; `npm run lint` 0; `npm run build` OK; CJK limpo. Os 11 alertas fecham no scan seguinte ao push.

## 1.8.5

SSRF por redirecionamento nas legendas externas (CodeQL #16). Nada muda no que o utilizador vê.

- **`server/src/services/subtitles.js`** — o `fetchSubtitleAsVtt` validava o URL inicial com `alvoSeguro` e depois chamava `fetch(url)` a seco. O `redirect: "follow"` do `fetch` seguia um `302 Location: http://127.0.0.1:…` (ou `169.254.169.254`) sem nunca passar pelo filtro: o servidor buscava o destino interno e devolvia o corpo como VTT — leitura até 2 MB. Passa a usar `seguirRedirectos`, que segue os saltos um a um e revalida cada destino, como o `/api/proxy` faz desde a 1.5.5.
- **`server/src/handlers/play.js`** — um salto bloqueado lança `ErroProxy` com `status` 403; sem isto a rota `/api/subtitles/vtt` respondia 500 e o motivo ficava escondido no `NOTE erro:`.
- **`scripts/testar-proxy-redirect.mjs`** — secção 9 nova: um upstream em `localhost` (o único host permitido no teste) responde 302 para `127.0.0.1` e prova que o pedido é recusado **e** que o destino interno nunca chega a ser buscado; o mesmo host a redirecionar para outro caminho continua a passar.

Nota: o CodeQL vai continuar a marcar o `fetch` inicial dentro de `proxy/redirecionamentos.js` (alerta da mesma família), porque não reconhece o `alvoSeguro` como sanitizador. Esse é falso positivo — ali o URL está validado antes e cada salto é revalidado. O das legendas não era.

Verificação: `testar-proxy-redirect` 29 ok (26 antes), `testar-subtitles-seguranca` 5 ok, `npm --prefix server test` 83 pass, 0 fail, `npm run lint` 0, `verificar-cjk` limpo.

## 1.8.4

Três `overrides` do `server` acima do patch e dois `ignore` no Dependabot. Nada muda no que o utilizador vê.

- **`server/package.json`** — `body-parser` 1.20.8 → 1.20.9 (DoS com bytes a mais depois de um body comprimido), `qs` 6.16.0 → 6.16.1 (`TypeError` no `stringify` com `arrayFormat: "comma"`) e `ip-address` 10.7.3 → 10.7.4 (`Address6` quadrático com zone id). Fecha os alertas #57, #58 e #56. O lockfile do `server` mudou exatamente nestas três entradas — 9 linhas, sem arrastar mais nada.
- **`.github/dependabot.yml`** — `ignore` para `ip` e `tar`. Era isto que fazia a run semanal falhar com `security_update_not_found` e deixava o grupo sem PR: o `ip` 2.0.1 é a última versão e não tem patch; o `tar` 8 é major e o `app-builder-lib` 26.18.0, o mais recente, ainda exige `^7.5.7`. O agrupamento continua a valer para tudo o resto.
- **`cross-spawn` e `ws` já tinham entrado** — o lote agrupado (#22) subiu `cross-spawn` para 7.1.2 e `ws` para 8.23.1 no `server`, muito antes do `npm audit` local se queixar delas: essa leitura era de um lock sem o #22. Depois do rebase sobre a `main`, as duas desapareceram do audit sem mais nenhuma alteração.

Verificação: `npm install --prefix server --package-lock-only` mudou só 3 pacotes; `npm ci --prefix server` exit 0 com as versões novas confirmadas (1.20.9, 6.16.1, 10.7.4); `npm --prefix server test` **83 pass, 0 fail**; `testar-auth-seguranca` 6, `testar-trust-proxy` 31, `testar-proxy-seguranca` 16, `testar-subtitles-seguranca` 5 — todos 0 falhas; `npm run lint` 0; `npx yaml@2` valida o `dependabot.yml` com o `ignore` dentro.

## 1.8.3

Manutencao: Dependabot agrupado, politica de seguranca e portas dos testes. Nada muda no que o utilizador ve.

- **Dependabot agrupado** — `.github/dependabot.yml` novo: uma entrada `npm` com `directories: ["/", "/web", "/server"]`, um grupo `npm-seguranca` com `applies-to: security-updates` e `patterns: ["*"]`, e `open-pull-requests-limit: 0`. Eram 83 alertas, um PR por dependencia e uma run da suite cada; os security updates tem um limite proprio (10) e nao sao afectados pelo 0. O `schedule` (segunda, 06:00) so' governa actualizacoes de versao: os security updates sao abertos quando sai o aviso, por isso o ficheiro garante um PR por lote, nao um por semana.
- **Politica de seguranca** — `.github/SECURITY.md`: reporte privado (`/security/advisories/new`), o que incluir, prazos de melhor esforco, ambito apontado a ficheiros reais (auth, autorizacao por utilizador, SSRF/proxy e a assinatura de 12 h, Watch Party, IPC do Electron, `latest.yml`) e fora de ambito (providers de terceiros, adblock, alertas que o Dependabot ja segue). Documenta tambem que o backend escuta em `0.0.0.0` por omissao (`HOST`) e que `HOST=127.0.0.1` fecha a rede local.
- **Portas dos testes** — `scripts/porta-livre.mjs`: `listen(0)` e le-se a porta que o sistema deu, em vez de `5900 + (process.pid % 90)`. Aplicado aos 16 scripts que arrancam o servidor a serio. O runner do Windows reserva faixas de portas e o `bind` morria com `EACCES` (5986 no `testar-fontes-anime`, outra no `testar-avatar-listas`): o mesmo commit deu verde e vermelho em tentativas seguidas.
- **Bumps do Dependabot ja em main** — `js-yaml` 4.3.2 (`cb646c0`), `brace-expansion` 5.1.2 (`fb2f57f`) e `shell-quote` 1.12.0 + `concurrently` 9.2.5 (`ba64a47`). Os PRs #3, #4 e #5 fecharam 7 alertas (83 -> 76).

Verificacao: os 17 scripts alterados corridos localmente com a porta nova (todos exit 0, zero falhas: fontes-anime 13, avatar-listas 12, wp-ip 13, trust-proxy 31, proxy-seguranca 16, auth-seguranca 6, avatar-etag 22, dias-fuso 75, filtro-alvos 111, rota-async 50, subtitles-seguranca 5, timing-login 15, validade-assinatura 26, watchparty-seguranca 39, stream-portao 42, anikoto 23), `node --check` nos 17, `verificar-cjk` limpo. A suite completa corre na CI do push.

## 1.8.2

A CI passou a correr como deve; nenhuma mudança na app.

- **O que falhou** — no primeiro run do workflow `Testes` (`46273744931`, sobre `5098526`), `testar-auditor-i18n.mjs` deu `MUTACAO IMPOSSIVEL (o codigo mudou): uma unidade CSS volta a ser apontada`, com 26 ok e 1 falha. Localmente dava 27.
- **A causa** — é a única mutação com âncora de várias linhas (`...test(limpo)) {\n    return false;\n  }`). O checkout da CI fica em CRLF (`core.autocrlf=true` do git do Windows), o `\n` da âncora não bate, e o teste lê "impossível" em vez de falhar a sério. Reproduzido: com o auditor convertido para CRLF, a versão antiga dá exatamente 26/1.
- **A correção** — `.gitattributes` novo com `* text=auto eol=lf` (o `eol=lf` ganha ao `core.autocrlf`, o checkout é o mesmo em todo o lado) e a leitura do auditor normalizada para LF antes de aplicar as mutações. Um clone com os 423 ficheiros de texto em CRLF mostrou que havia mais um teste na mesma situação (`testar-hls-attach-codigo.mjs`, âncora `useHlsEngine({ src, ... })`); com LF no repositório deixa de ser possível.
- **Segunda falha, mais adiante** — `testar-publicar.mjs` rebentava com `MODULE_NOT_FOUND` na linha 91: `require("node_modules/electron-builder/package.json")`. A CI instala só `server/` e `web/` (de propósito), por isso a raiz não tem `node_modules`. As secções 1–2 passam a imprimir `SALTA` e o resumo diz `2 saltado(s)`; as restantes (texto do `publicar.cjs`, ordem 127 → fix-latest → prune → verificar) continuam a correr sem dependências.
- **Terceira falha** — `testar-start-pwa.mjs` escrevia o script temporário em `%TEMP%\opencode`, uma pasta que só existia nesta máquina; no Windows limpo o `writeFileSync` morria com `ENOENT`. Passa a criar `%TEMP%\meida-start-pwa` com `mkdirSync({ recursive: true })`.
- **Prova** — a suite completa foi corrida num clone sem `node_modules` na raiz e com `TEMP`/`TMP` a apontar para uma pasta vazia (o mais perto da CI que se consegue localmente): **exit 0**, zero falhas. No mesmo clone, o auditor corrigido passa 27/0 (a versão antiga dá 26/1) e o `testar-publicar` salta as duas secções do electron-builder.

Verificação: `npm test` exit 0, `npm run lint` 0, `verificar-cjk` limpo.

## 1.8.1

Home curta, feed sem a própria atividade e atraso de legendas por título.

- **Home com 4 entradas** — `web/src/activity/limiteHome.js` (`LIMITE_HOME = 4`, `cortarParaHome(items, home)` pura, testável sem React) corta a lista na Home; o perfil continua com a lista completa e o "Carregar mais". `FeedSection` ganhou `perfil` (o username de quem vê, vindo do `Home.jsx` — importar `useAuth` lá dentro rebentava o teste que o renderiza sem `AuthProvider`) e o link `.feed-ver-tudo` para `/u/<user>`; o pager só aparece fora da Home. `ActivityList` aceita `tamanhoAvatar` (32 na Home, 40 no perfil). O CSS vive todo debaixo de `.feed-home`: título 24 px (era 40), linha 73 px (era ~106), cartaz 40×58. Medido com 5 atividades: ~900 px → 414 px, catálogo a começar em y=536 numa janela de 720.
- **O feed não inclui o próprio** — `listFeedActivity` (`server/src/store/progress.js`) perdeu o ramo `a.user_id = ?`; só entram perfis públicos de quem se segue. O perfil (`/api/users/:username/activity`) não mudou. `server/test/activity.test.js` passou a exigir o contrário: a atividade própria não pode entrar no feed e continua no perfil (`listUserActivity`). O texto do estado vazio deixou de prometer "ou marca um episódio como visto" — isso já não te faz aparecer no feed.
- **Opção para esconder** — `mostrarFeedHome: true` em `web/src/storage/settings.js`; `Home.jsx` só monta `FeedSection` com `user && settings.mostrarFeedHome !== false`; secção nova na aba Conteúdo de `Settings.jsx` (Mostrar/Esconder). Testado com cliques reais: esconder → Home começa no catálogo (y=122), recarregar mantém, voltar a mostrar repõe a secção.
- **Atraso por (fonte, título)** — `web/src/storage/atrasosLegenda.js`: chaves `fonte|tipo:id`, mapa LRU com `MAX_ENTRADAS = 24`, `atrasoEfetivo()` com fallback no global, `apagar()` distinto de gravar 0. `useAtrasoLegenda` guarda o mapa em estado e usa `atrasoRef` no `ajustar` (uma rajada de 22 teclas dá +10 s, não +1,5 s). `useSubtitleSelection` reaplica a legenda no `loadedmetadata` (nascia `disabled`); `useValorAdiado`/`useAvisoRapido` servem a prévia e o aviso.
- **Menu e ficha** — `subtitles.jsx` ganhou a linha do atraso (slider -10..+10, -/+ e "Repor") com prévia ao vivo; o Esc devolve o foco ao botão do CC. `Details.jsx` avisa que nas fontes em iframe a legenda é a do site (as opções de aspeto não chegam lá).
- **CI** — `.github/workflows/testes.yml`: push para `main`, PR e dispatch manual; `windows-latest`, Node 24, cache dos lockfiles de `web`/`server`, `timeout-minutes: 30`, concurrency, `npm ci` só nos dois pacotes (nenhum teste importa electron/eslint) e `npm test`. `testar-onboarding-fim.mjs` salta com `saltar()` quando não há `TMDB_*` (secrets).
- **Limpezas** — `IDEIAS.md` com a versão certa (1.8.0), `testar-watchparty-seguranca.mjs` deixou de correr duas vezes no `npm test`, 85 instaladores antigos (5,3 GB) apagados de `release/`.

Verificação: `npm test` exit 0 (com e sem `server/.env`), `npm run lint` 0, `npm run build`, `verificar-cjk` limpo; `testar-atividade` 99, `testar-atraso-legendas` 67, `testar-legendas` 119, `testar-i18n` 38.

## 1.8.0

Aparência das legendas e acabamento do player.

- **A opacidade é a da caixa** — a antiga `--sub-opacidade` (que pintava texto e caixa em conjunto) saiu. A opacidade entra agora na `rgba()` do `--sub-fundo`, montada em JS por `fundoRgba()` (`web/src/components/legendas.js`), e o texto ficou sempre opaco. O motivo de ser string montada em JS e não `rgb(var(--x) / var(--y))` no CSS: no `::cue` do Chromium uma sintaxe mais nova falha em silêncio, e a legenda ficava sem caixa sem ninguém saber porquê. `OPACIDADE_DEF` passou a **0,6** — o CSS antigo dava `0,6 × 1`, portanto quem nunca mexeu vê o mesmo.
- **Migração única** — em `web/src/storage/settings.js`, um JSON sem `subCorFundo` significa definições antigas: `subOpacidade = 0,6 × antiga` e grava as três chaves novas. A própria chave é a marca de "já migrou"; sem ela, cada arranque voltava a multiplicar (0,6 → 0,36 → 0,216).
- **Opções novas** — `subContorno` (nenhum/sombra/contorno/realçado), `subCorTexto` (branco/amarelo/preto) e `subCorFundo` (preto/cinza/branco/azul), com o `<select>` correspondente no menu. `cssLegendas()` devolve `--sub-tamanho`, `--sub-cor`, `--sub-fundo`, `--sub-sombra` e, quando há fonte escolhida, `--sub-fonte` — que precisa da classe `legenda-fonte` no `<video>` porque uma pilha de fontes com vírgulas não entra numa variável usada em `font-family`.
- **Window Color/Opacity ficou de fora** — é o `::cue-region`, que o Chromium não implementa: as regras ficariam no ficheiro sem pintar nada. Registado em `IDEIAS.md` → "Decidido não fazer".
- **O popup ancora à barra, não ao botão** — `.sub-cc` e `.pc-qual` passaram a `position: static` e o `.pc-pop` a `right: 10px`. Com os 268 px novos, ancorado ao botão o menu saía pela esquerda do ecrã num player estreito (apanhado no laboratório, com a posição medida: `x 102..370` dentro de um player `x 20..380`).
- **Acabamento do menu** — `.pc-pop` com 268 px, canto 12, borda de 1 px, `backdrop-filter`, sombra em duas camadas e entrada de 0,14 s; opção escolhida com fundo do acento e ✓ à direita (o `::after` é um item flex, por isso alinha sozinho); `<select>` com `appearance: none` e setão SVG embutido; opacidade e atraso em linha própria (nome e valor em cima, slider a 100% da largura — na mesma linha, "Opacidade do fundo" ficava cortado pelo slider de 96 px); scrollbar fina; "Repor" como ghost button.
- **Acabamento da barra** — seek com cantos redondos e transição de altura (4 → 6 px) também no foco, bolinha de 13 px com anel escuro (o vermelho desaparecia sobre imagem clara), botões com `:active` (num ecrã sem hover não havia resposta ao toque), slider do volume com 18 px de altura e escondido abaixo de 560 px, e o tempo passou a `0:01/0:04` (havia um espaço a mais antes da barra).
- **Laboratório de dev** — `web/laboratorio/` monta os componentes reais (`SubtitleMenu`, `PlayerControls`) com um `.vtt` local e um vídeo gerado por `canvas` + `MediaRecorder` (não há ffmpeg nem root na máquina). `medir.cjs` compara os pixels das capturas a 60% e a 10%: caixa 49 → 110, texto 253 nas duas, razão 2,24 (a teoria dá 0,9/0,4 = 2,25). `recorte.cjs` corta a faixa da legenda. Só existe em dev — o `vite build` só usa o `index.html` da raiz, por isso nada disto entra no `dist` nem no instalador.
- **Testes** — `testar-legendas.mjs` passou a 72 verificações (secções 7–9 reescritas: cores, contornos e migração).

Verificação: `npm test` (exit 0), `npm run lint` 0, `npm run build`, `scripts/auditar-pt-por-traduzir.cjs` limpo e `verificar-cjk` limpo.

## 1.7.9

**Workflow de Pages dividida em dois jobs** (`build` → `deploy`), sem mudança na app.

- **O que falhou** — na run `45176071825` (push da 1.7.8) o `deploy-pages` deu `No artifacts named "github-pages" were found`, com o build verde e o upload verde: o `upload-pages-artifact` finalizou o artefacto às `12:37:59.643` e o `deploy-pages` listou os artefactos às `12:38:00.09` — 14 ms depois, 0 resultados. É propagação da API do GitHub, não é o build: o artefacto `github-pages` (ID `14819850835`) existia e não estava expirado. Re-correr o job (`gh run rerun 45176071825 --failed`) passou em 44 s e o site ficou a servir o bundle da 1.7.8.
- **A correção** — `build` (checkout, Node, `npm --prefix web run build`, `configure-pages`, `upload-pages-artifact`) e `deploy` (`needs: build`, `deploy-pages`), que é a template oficial. Num job só não há nada entre "artefacto finalizado" e "deploy lista artefactos"; com o `needs` há um passo de maquinaria entre as duas coisas. Bónus: uma segunda tentativa falhada passa a ser só o `deploy`, sem reconstruir.
- **Permissões** — `contents: read` no `build`; `pages: write` + `id-token: write` no `deploy` (são do job que carrega o site, não do que compila).
- **Verificação** — YAML validado (`jobs: build,deploy`, `deploy.needs: build`); site público a servir `assets/index-D-qiOrak.js` com `1.7.8` la dentro.

## 1.7.8

Continuation of the **SRP** refactor started in 1.7.7, on the two flanks that were still open: **thin routes** and the **three largest services/pages**. Zero behaviour change; `npm test`, `npm run lint`, `npm run build` and the PWA smoke are green before and after.

- **Rotas finas** — `routes/library.js` (363 → 95), `catalog.js` (232 → 107), `sources.js` (106 → 41), `play.js` (213 → 91) and `stream.js` (144 → 72). All the rules moved to `server/src/handlers/{library,catalog,sources,play,stream}.js`: the route reads `req.query`/`req.params`/`req.body`, calls the handler and translates `{ erro, status }` into HTTP. A handler is a plain function with plain arguments — testable with a fake `req`/`res`, no Express needed.
- **`services/tmdb.js` (841 → 35)** → `services/tmdb/` — `base.js` (fetch + cache), `catalogo.js`, `grelha.js`, `pesquisa.js`, `detalhes.js`, `generos.js`, `meta.js`, `normalizar.js`, `localizacao.js`, `titulos.js`. The old file is a barrel (`export *`), so the 12 importers did not change.
- **`services/jikan.js` (977 → 48)** → `services/jikan/` — `fetch.js`, `normalizar.js`, `catalogo.js`, `generos.js`, `detalhes.js`, `episodios.js`, `pesquisa.js`, `aleatorio.js`, `anilist.js`. Same barrel rule.
- **`services/proxy.js` (479 → 27)** → `services/proxy/` — `ssrf.js` (`alvoSeguro`, BlockList, resolução), `urls.js`, `redirecionamentos.js` (the 5-hop loop, one hop at a time), `assinatura.js` (12 h HMAC), `handler.js` (the route body). The barrel keeps the public surface, so `routes/stream.js` and the tests that import `../services/proxy.js` are untouched.
- **Web — `Details.jsx` (1078 → 492)** → `web/src/details/` — `useDetalhes`, `useFontes`, `useProgresso`, `usePresenca`, `useRetoma`, `useDiario`, `useAbasPlayer`, `useAudioTitulo`, `useWatchPartySync`, `useBlocos`, `nomes.js`. The two refs that exist for bugs already fixed were kept where they belong: `loadedSeasonRef` in `useRetoma.js`/`useDetalhes.js` (StrictMode applied the resume twice and "Continua a ver" opened on episode 1) and `viuProgressoRef` in `usePresenca.js` (it is what separates "stopped" from "never knew" in the Discord presence).
- **Web — `Settings.jsx` (1556 → 823)** → `web/src/settings/` — `usePerfil`, `useServidor`, `useDados`, `useEstadoProviders`, `useAtualizacao`, `aparencia.js`, `abas.js`, `Choice.jsx`, `ColorField.jsx`, `SettingsContext.jsx` and the account sections (`contas/{Mal,AniList,Letterboxd,Debrid}Section.jsx`).
- **Testes — o `proxy` dividido obrigou a corrigir o harness, não o código** — `testar-proxy.mjs` now mutates `proxy/handler.js` (where the code lives) and copies the whole `services/proxy/` tree into `server/src/.mutproxy-*`, so the child process loads the *copies* (`proxy.js` is only a barrel; copying just it made the child import the originals and the harness reported "mutation caught" without having caught anything). `testar-filtro-alvos.mjs` extends the CJK/`\uFFFD`/`await` scans to every `proxy/*.js`; `testar-proxy-redirect.mjs` reads the `fetch`/`MAX_SALTOS_REDIRECT` from `proxy/redirecionamentos.js`; `testar-idioma-titulos.mjs` scans `tmdb/*.js`. Without this the checks would pass by looking at an empty barrel — the worst kind of green.
- **Verificação** — `npm test` (exit 0), `npm run lint` (0 errors), `npm run build` (PWA generated), `scripts/verificar-cjk.mjs` clean, and a PWA smoke that boots the server with `SERVE_WEB=1` and checks the shell, the hashed bundle, `sw.js`, `runtime-config.json` and that `/api` is answered on the same port (13 checks).

## 1.7.7

Refactor **SRP/DIP** dos dois lados, sem mudança de comportamento. Objectivo: cada ficheiro tem uma responsabilidade e as páginas/componentes deixam de falar com o `localStorage`, com a rede e com listeners globais.

- **Servidor — `server/src/store.js` (1471 linhas) para `server/src/store/`** — `users.js`, `tokens.js`, `library.js`, `progress.js`, `lists.js`, `social.js`, `notifications.js`, `comments.js`, `util.js`. O `store.js` ficou **só o ponto de entrada** (`export * from "./store/…"`), por isso as 12 rotas e os `services/auth.js`, `mal.js`, `anilist.js` continuam a importar de `../store.js`. Confirmado que o barrel expõe as **72** funções que o HEAD exportava.
- **Web — `web/src/storage/`** — `settings.js` (`settingsStore` + `DEFAULT_SETTINGS`), `token.js` (`tokenStore`), `onboarding.js`, `wpNick.js`, `changelog.js`, `audioTitulo.js`, `settingsTab.js` e `criarStore.js`. O `api/client.js` perdeu 211 linhas: os stores saíram de lá e passaram a ser importados.
- **Ganchos novos** — `useClickOutside`, `useTeclaEsc`, `useEcraInteiro`, `useAoFocarJanela`, `useAoVoltarAba`, `useAtalhosComparar`. Componentes como `QualityMenu`, `AppFullscreen`, `Trailer`, `subtitles`, `WatchParty`, `Onboarding`, `NavBaixo`, `ProfileMenu`, `NotificationBell`, `Settings`, `Library`, `Compare`, `Category` e `AddToList` passaram a compor ganchos em vez de ter `useEffect`+`addEventListener`+`localStorage` no JSX.
- **Regra nova, com guarda dupla** — ESLint (`no-restricted-globals`/`no-restricted-properties` para `localStorage`, `sessionStorage`, `fetch` e `addEventListener` em `web/src/pages/**` e `web/src/components/*.jsx`) e `scripts/testar-solid.mjs`, que varre o texto e apanha o `addEventListener` (o ESLint não o consegue restringir por nome de propriedade). Excepção declarada com `// solid-ok: motivo`.
- **Testes** — `testar-solid.mjs` e o já existente `testar-histograma.mjs` (estava fora do `npm test` desde a 1.3.9) entraram na lista. Quatro testes que procuravam código por **texto** no ficheiro errado passaram a ler o módulo certo: `testar-timeline` e `testar-cartao` (`store/library.js`), `testar-metas` (`store/users.js`), `testar-comentarios-fio` (`store/comments.js`). Sem isto, 10 verificações falhavam — e uma passava por acaso, que é o pior dos casos (o teste deixava de provar o que dizia).
- **Verificação** — `npm test` (exit 0), `npm run lint` (0 erros), `npm run build` (PWA gerada), `scripts/verificar-cjk.mjs` limpo.

## 1.7.6

**Feed de atividade** (migração 10, tabela `activity`): a página inicial passa a abrir com o que as pessoas que segues andam a ver, e cada perfil ganha a aba **Atividade**.

- **Porque não se lê o `progress`** — a `progress` guarda o estado ATUAL de um título e, numa série, avança para o episódio seguinte no momento em que se conclui o anterior. Ler dali daria "viu o episódio 4" a quem acabou o 3, e nunca mostraria dois episódios seguidos. O registo fica no momento do fim (`recordActivity`, chamado no `finishProgress`). `season`/`episode` usam `0` para filmes — não é só estética: o índice único trata NULL como valores distintos, e rever o mesmo filme criaria uma linha nova a cada vez.
- **Escrita** — `recordActivity()` no fim do progresso (séries e filmes vistos pela ficha) e no `POST /library` ao marcar um filme como visto na biblioteca (com `!existing.watched`, para não repetir). Séries entram só pelo progresso: um "visto" na biblioteca não diz QUAL episódio.
- **Filmes de anime** — na biblioteca o `type` é `"anime"` para filmes e séries (o id é o do MAL). O cliente passou a mandar `isMovie` (`normalizeAnime`, `normalizeAnilistAnime`, listas de filmes, `MediaCard`, `LibraryControls`, `Details`) e o servidor decide com `eFilme(type, isMovie)`.
- **Rotas** — `GET /api/feed` (quem segues + tu, exige sessão) e `GET /api/users/:username/activity` (perfil público ou dono; `optionalAuth`). Paginação por `offset` com tectos, `hasMore` calculado com `limit + 1`, títulos localizados em background (`localizarTitulos` + `preencherTitulosLocalizados`). A privacidade é a mesma da biblioteca (`canViewProfile`): perfil privado não entra no feed dos outros e seguir um perfil privado não abre excepção.
- **Export/import** — a atividade vai no JSON (`export-json.js`) e o import conta-a (`seed.js`).
- **UI** — `FeedSection` (cabeçalho + lista + "carregar mais") e `ActivityList` (só desenho). A frase e as ligações vivem em `activity/fraseAtividade.jsx` e `lib/atividade.js` (o link de um episódio leva `?s=&e=`, senão a ficha abria sempre no episódio 1). A Home deixou de pedir o catálogo e passou a usar `home/useCatalogo.js`; o estado do feed vive em `activity/useAtividade.js` e a deduplicação de páginas em `activity/itensAtividade.js`.

**Correções**

- `Torrents.jsx` recebia `onAudioChange` e nunca o chamava: mudar DUB/Legendado não gravava a preferência do título (`audioTituloStore`) nem actualizava os botões do separador Fontes.
- `useAtividade.js` usava `useT()` sem o importar (ReferenceError ao abrir o feed).

**Qualidade**

- Rotas finas: `responderPagina(req, res, listar)` partilha a paginação e a localização das duas rotas de atividade.
- Lint: 0 erros, 0 warnings.
- Testes: `server/test/activity.test.js` (11 testes) e `scripts/testar-atividade.mjs`, ambos no `npm test`.

## 1.7.5

Correção de traduções que ficavam em português com o site em inglês:

- **Títulos das linhas da página inicial e das páginas de Filmes/Séries/Anime** — vinham do servidor hardcoded em português (`server/src/services/catalogRows.js` e `tmdb.js`). Passaram a ser traduzidos no cliente com `t()`: `Home.jsx`, `Category.jsx` e `AllRow.jsx` (o título de recurso do servidor é traduzido como fallback quando o URL não traz o título).
- **"Série" no cartão dos títulos** — `MediaCard.jsx` mostrava `Série` hardcoded no canto inferior; agora usa `t("Série")` (que já existia no dicionário: "TV show" em inglês).
- **"NOVO" e "Visto"** — o badge de cartaz novo e o tooltip de visto também passaram por `t()`. "Visto" já tinha tradução; "NOVO" foi acrescentado ao dicionário.

Os títulos das linhas foram acrescentados ao dicionário de traduções (PT e EN): "Em tendencia" → "Trending", "Filmes populares" → "Popular movies", "Series populares" → "Popular TV shows", etc.

## 1.7.4

O leitor de fontes parou de funcionar em todos os provedores (erro `Sandboxing is not allowed`). O `<iframe>` do player em `web/src/components/Player.jsx` deixou de ter o atributo `sandbox`, que bloqueava os provedores de vídeo grátis (precisam de abrir popups e navegar livremente dentro do próprio iframe).

A proteção contra anúncios que levam a app para fora continua ativa e é mais correta agora: o `will-redirect` do iframe nunca bloqueia (era o bug do MoviesAPI/VidSpark), e apenas o **frame principal** a sair da origem da app é bloqueado — sem `shell.openExternal`. Os popups continuam negados pelo `setWindowOpenHandler` do Electron.

## 1.7.3

Correção do crash no processo principal: a 1.7.2 deixara por definir `origemPermitida` (usada pelo `setPermissionCheckHandler` do fullscreen) e a app morria com `ReferenceError: origemPermitida is not defined` sempre que um iframe de provider ou o próprio leitor pediam ecrã inteiro. A função voltou a existir, antes do handler de navegação.

Tranca de instância única (`requestSingleInstanceLock`): clicar no atalho com a MEIDA já aberta já não arranca uma segunda cópia. A segunda fecha sozinha e a que já está a correr vem para a frente (`second-instance`: `restore()` se minimizada, `show()` e `focus()`). Sem isto, a cópia nova morria com "MEIDA - o servidor não arrancou" porque a porta 5175 já estava ocupada — foi o que aconteceu a dois utilizadores a 2026-11-10.

A correção do MoviesAPI/VidSpark (o episódio abria no browser em vez de tocar no leitor) continua ativa: o `will-redirect` não dispara mais no iframe, o player tem `sandbox` sem pop-ups e dois domínios de anúncios foram bloqueados.

Testes: `testar-instancia-unica.mjs` (15 verificações, 6 mutações), no `npm test`.

## 1.7.2

O MoviesAPI abria no browser do sistema a cada episódio. A causa era o `will-redirect` do Electron, que **também dispara em subframes**: o `moviesapi.to` responde 302 para o `vidspark.to` **dentro do `<iframe>`** do player, e o handler antigo via ali uma navegação da janela — fazia `preventDefault()` e `shell.openExternal(url)`. O iframe ficava sem player e o browser abria. Reproduzido em Electron real: `WILL-REDIRECT {"url":"https://vidspark.to/tv/1399/1/1","isMainFrame":false}`.

A decisão saiu para a função pura `deveBloquear(details, origensPermitidas)` em `electron/navegacao.cjs`: iframe (`isMainFrame === false`) nunca bloqueia; frame principal para uma origem nossa passa; frame principal para fora bloqueia **sem** abrir o browser. `main.cjs` usa-a nos dois eventos (`will-navigate` e `will-redirect`) e o `shell.openExternal` fica só no IPC `open-external`, que apenas a origem da app consegue chamar.

Detalhe do Electron 44 que o primeiro teste apanhou: o **1.º argumento** do evento é o objeto de detalhes (`url`, `isMainFrame`) e o `url` solto a seguir está deprecated. A versão inicial lia-os ao contrário e bloqueava tudo; o teste no Electron real mostrou o iframe bloqueado (`iframeChegouAoVidspark: false`) e obrigou a corrigir.

Porta alternativa: se a 5175 estiver ocupada, o backend arranca noutra porta (`porta.txt`) e a app abre lá. Como o `appOrigins` só tem a porta por omissão, o handler passou a acrescentar também a origem onde a janela está agora (`webContents.getURL()`); sem isso um F5 nessa sessão era bloqueado (antes abria o browser, por isso ninguém dava por ele).

Defesa extra: o `<iframe>` do player em `web/src/components/Player.jsx` ganhou `sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"` — sem `allow-popups` nem `allow-top-navigation`. Num iframe cross-origin, `allow-same-origin` + `allow-scripts` não lhe permite tirar o próprio sandbox. Medido no browser: com o sandbox o player arranca ("Video Player - Game of Thrones S01E01").

Adblock: acrescentados `anemonytahua.com` (`dn.`) e `tectrixsnavvle.com` (`ca.`), os dois `<script>` do `<head>` do VidSpark. Não servem vídeo — a página continua a pedir `/api/vidora/v1/*` ao próprio `vidspark.to`.

Testes: `scripts/testar-navegacao-embed.mjs` (41 verificações, 7 mutações), no `npm test`. Cobre a decisão com casos sintéticos (incluindo o iframe que falhava), a ligação dos dois eventos no `main.cjs`, a ausência de `shell.openExternal` no handler, o sandbox do iframe e a higiene. As mutações tiram as linhas de comentário antes de comparar: sem isso o comentário que explica porque não se abre o browser fazia a mutação "voltar a abrir o browser" passar por engano.

## 1.7.1

Botão da velocidade: o `IconVelocidade` desenhava o **triângulo do play** (`polygon points="5 3 19 12 5 21"`) com linhas e o `1x` por cima, tudo sobreposto. Passou a ser um `<span className="pc-velocidade">{velocidade}x</span>`, sem SVG. A regra `.pc-velocidade` usa `font-variant-numeric: tabular-nums` para o `1x` não saltar ao passar a `1.5x`. O botão continua 34×34.

VidAPI em baixo (2026-11-07): o `/embed` devolvia **HTTP 200** com a página `404 — Page Not Found` para todos os títulos — incluindo os exemplos da própria homepage (`/embed/movie/1184918`, The Wild Robot) e o Fight Club. Como o status era 200, o `probe` do health-check não a apanhava e o VidAPI continuava a ser a fonte default, por isso o 404 aparecia dentro do player. O provider passou para o **fim** de `PROVIDERS` (não foi apagado: como o MegaPlay, pode voltar) e o MoviesAPI passou a ser o primeiro. Medido no browser: o MoviesAPI serve o South Park S21E06 com **21:41** de duração via VidSpark.

Health-check: o `DEAD_HINTS` ganhou o marcador exacto `404 — page not found` (com o travessão; `page not found` solto aparece no JavaScript de players que funcionam e daria falsos positivos). A detecção saiu para a função pura exportada `motivoDePaginaMorta(text)`, para o teste poder passar o HTML real sem rede. A `CACHE_KEY` passou a `provider-health-2`: a cache antiga podia ter o VidAPI como vivo e a mudança força um check novo depois da actualização, sem esperar as 6 h do TTL.

Testes: `testar-icone-velocidade.mjs` (25 verificações, 4 mutações) e `testar-provider-vidapi.mjs` (24 verificações, 4 mutações), ambos no `npm test`.

## 1.7.0

Cartões no estilo das apps de streaming: o `MediaCard` ganhou um botão de reprodução sobreposto (`.card-play`) e, no hover, o cartaz escurece (`filter: brightness(0.55)`) e a sombra fica mais discreta. O `card-scrim` continua a sustentar o texto.

Listas com setas laterais: o `MediaRow` ganhou `href` (mostra "Ver todos" no cabeçalho) e passou a calcular, com `ResizeObserver` e no `scroll`, se há conteúdo para cada lado. Cada seta só aparece quando há mesmo para onde rolar. Os glifos `‹`/`›` foram substituídos por SVGs.

"Ver todos" abre a lista completa da linha: nova página `/all/:rowId` (`AllRow.jsx`) alimentada por `GET /api/rows/:id`, com a mesma fonte que serve a row (TMDB ou Jikan). A paginação numerada (`Pagination.jsx` + `paginacao.js`) mostra a primeira, a última e uma janela à volta da atual. O TMDB recusa páginas acima de 500 com 400. A rota `/api/rows` está classificada como local no cliente, para não ser enviada ao servidor remoto em modo nuvem. A row dos géneros do onboarding leva os géneros e o título no próprio link.

Grelhas: `.grid` passou de `grid` para `flex-wrap` com `justify-content: center`, para a última fila ficar centrada em vez de deixar um buraco à direita. Os cartões mantêm a largura fixa, por isso as filas cheias ficam iguais.

Menu de conta sem sessão: `ProfileMenu.jsx` mostra Entrar, Criar conta e Definições quando não há sessão; o menu com sessão fica igual. Continua a fechar ao clicar fora.

Barra do player: a ligação aos eventos saiu para `barraPlayer.js` (testável com objetos falsos). O alvo passou a ser o contentor `.player` — a barra escondida tem `pointer-events: none` e nunca recebia o `mousemove`. Ouve `mousemove`, `pointerdown`, `touchstart`, `play`, `pause` e `ended`, e o ícone play/pausa passou a seguir o estado real do vídeo.

Aviso da fonte nativa: o servidor passou a devolver um `codigo` (`sem_data_id`, `url_invalido`, `http`, `rede`, `cifra`, `sem_video`) e o `detalhe` técnico em separado. O cliente traduz o código em `mensagemNativo.js`; o detalhe vai só para a consola. As seis mensagens existem em PT e EN.

Progresso do vídeo: a lógica saiu para `progressoVideo.js`. O `pause` deixa de reportar quando `video.ended` já é verdade (no fim o Chromium dispara `timeupdate`, `pause` e `ended` pela mesma posição) e um par (posição, duração) igual ao anterior não se repete. A limpeza continua a reportar a posição final.

Testes: `testar-rows-paginacao.mjs` (53 verificações), `testar-menu-conta.mjs` (17), `testar-barra-player.mjs` (27), `testar-nativo-motivo.mjs` (75) e `testar-progresso-fim.mjs` (46), todos no `npm test`. O `testar-stream-portao.mjs` passou a esperar pela saída do servidor filho e a usar `process.exitCode` em vez de `process.exit()`, eliminando o assert do libuv no Windows que abortava a suite no fim.

## 1.6.9

Correção (minimizar/restaurar): quando a janela voltava ao primeiro plano, o `visibilitychange` do `AuthContext` voltava a pedir `/api/me` e fazia `setUser` com um objeto novo. O `Details.jsx` tem `user` nas dependências do efeito que repõe `details`/`active`/`embeds`, por isso o `Player` recebia uma nova `lista`, o `useEffect([lista, settings.autoplay])` repunha `arrancado = false` e aparecia o botão "Carregar vídeo". Agora o `setUser` só substitui o utilizador quando o `id` ou o `username` mudam.

Nota: a falha era mais visível com o arranque automático desligado, porque nesse caso o portão do "Carregar vídeo" depende de `arrancado`.

## 1.6.8

Anime (fonte nativa): o episódio ficava parado em 0:00 porque o `hls.js` nunca era ligado ao elemento `<video>`. O `useHlsEngine` agora chama `hls.attachMedia(video)` antes de `hls.loadSource(src)`. O `isM3U8` passou a ser um parâmetro próprio do gancho (o `src` é uma string, por isso `src.isM3U8` era sempre `undefined` e os mp4 seguiam para o `hls.js`), e `onErro` saiu das dependências do `useEffect` — mudar a identidade da função deixava de destruir e recriar o `hls` a cada render.

Anime (diagnóstico): quando a fonte nativa falha, a rota `/api/anime/megaplay` responde `{ ok: false, motivo }` em vez de um erro opaco, e o player mostra "Nativo indisponível: {motivo}". O `probeNativo` passou a usar o mesmo motivo.

Anime (escolha manual): a fonte escolhida à mão tem prioridade sobre a lista `deadIds` do health-check, para uma marca antiga não esconder uma fonte que voltou a funcionar.

Torrents: parar uma descarga só fecha o vídeo depois de o servidor confirmar (`onStopped` corre no `.then`, nunca no `finally`) e o erro é mostrado traduzido em vez de desaparecer. O `useTorrentStatus` ficou só com o polling e o `useStopTorrent` duplicado foi removido.

Player: o ícone de velocidade usava atributos HTML (`stroke-linecap`, `font-size`) em JSX; passaram a `strokeLinecap`, `strokeLinejoin` e `fontSize`, eliminando os avisos do React.

Electron: o arranque da app deixa de travar durante até 5 segundos. A espera pela porta do servidor é agora assíncrona, não bloqueia o processo principal nem deixa a janela preta.

Testes: `scripts/testar-hls-attach.mjs` (19 verificações, 6 mutações) monta o gancho real com React e `hls.js` falsos e prova que `attachMedia` recebe o `<video>` e `loadSource` a URL. `scripts/testar-hls-attach-codigo.mjs` verifica o mesmo no código-fonte.

Diagnóstico: adicionado script scripts/diagnostico-megaplay.mjs para verificar passo a passo as fontes de anime (pagina do player, data-id, getSources, desencriptacao e playlist).

## 1.6.7

Eletrron: o arranque da app deixa de travar durante ate 5 segundos. A espera pela porta do servidor deixa de ocupar o processador a 100 % e agora aguarda sem bloquear a janela nem o IPC.

Qualidade de video: o contador de erros de rede do hls.js e reposto a cada segmento carregado, para uma rede instavel nao trocar de fonte so por uns poucos erros esporadicos.

Autenticacao: ao abrir a app com o servidor em baixo, o utilizador guardado na cache e mostrado de imediato; o token so e apagado se o servidor disser 401. A app tenta de novo quando a rede volta ou a janela ganha foco.

## 1.6.6

Erro da fonte nativa (anime): quando não há fonte alternativa, o player mostra "{fonte} falhou" com um botão "Tentar de novo" em vez de ficar parado. O botão recarrega a fonte. A mensagem fica acima da barra de controlos e usa a cor de destaque da app.

## 1.6.5

Correção de bug nos animes: o vídeo não corria e não se conseguia trocar de provider. O player usava sempre o primeiro provider da lista, ignorando a escolha do utilizador no seletor de fontes.

### Correção
`web/src/components/Player.jsx`: o `active` era sempre `lista[0]`, ignorando o `startIndex` que o `Details.jsx` passa quando o utilizador escolhe um provider diferente. Agora usa `lista[startIndex ?? 0]`, por isso trocar de provider no seletor tem efeito imediato.

## 1.6.4

Qualidade de código: a barra de controlos, o player, o HlsPlayer, as legendas, os torrents, os comentários, o mapa de calor e a comparação de avaliações foram divididos em pequenos ganchos com uma responsabilidade cada. A app funciona da mesma forma, mas o código é mais fácil de manter e de testar.

### Refatoração em hooks (SRP)
Cada gancho tem uma única responsabilidade:
- `useVideoState.js` — sincroniza estado do vídeo (duração, segundo, volume, mudo, buffering, PiP, barra de seek)
- `useVolumeMemory.js` — persiste volume/mudo no localStorage entre episódios
- `usePlayerFallback.js` — auto-fallback de fontes com timeout e troca automática
- `useNativeVideoSource.js` — fonte nativa MegaPlay (m3u8 + legendas)
- `useHlsEngine.js` — engine hls.js com qualidade e recuperação de erros
- `useVideoProgress.js` — reporta posição do vídeo para o "continua a ver"
- `useSubtitlePreferences.js` — preferências de exibição de legendas (tamanho, opacidade, fonte, atraso)
- `useAutoSubtitle.js` — seleciona automaticamente a legenda do idioma preferido
- `useTorrents.js` — busca torrents, disponibilidade Real-Debrid e legendas OpenSubtitles
- `useTorrentFilters.js` — filtros e ordenação da lista de torrents
- `useTorrentPlayer.js` — reprodução de torrent (Debrid vs WebTorrent)
- `useComments.js` — CRUD de comentários (carregar, enviar, like, apagar)
- `useHeatmapDestaque.js` — estado do destaque/tooltip do mapa de calor
- `useHeatmapPeriodo.js` — botões de período do mapa de calor
- `useTorrentStatus.js` — polling do status do stream WebTorrent
- `useStopTorrent.js` — parar torrent com gestão de erro
- `useCompareRating.js` — lógica de comparação de avaliações

## 1.6.3

Legendas e textos do player: tamanho visível, posição acima da barra de controlos, botão CC no sítio em ecrã inteiro, pausa em inglês.

### Legendas visíveis (S1)
`web/src/styles.css`: `.player video::cue` usava `calc(5% * var(--sub-tamanho, 1))`. Como o Chromium já usa 5% da altura do vídeo como base para `::cue`, isso dava 5% de 5% (~1,4 px num player de 540 px) — ilegível. Agora usa `calc(100% * var(--sub-tamanho, 1))`, deixando a base do navegador intacta e `--sub-tamanho` como multiplicador.

### Legendas acima da barra (S2)
`web/src/styles.css`: nova regra `.player:has(.pc-barra:not(.escondida)) video::-webkit-media-text-track-container` desloca a caixa de legendas 64 px para cima enquanto a barra está visível, para a primeira linha não cruzar a barra de progresso nem a segunda ficar sob o gradiente. Quando a barra se esconde, a caixa volta ao sítio normal.

### Botão CC no sítio em ecrã inteiro (S3)
`web/src/styles.css`: removida a regra `.player:fullscreen .sub-cc` (`bottom: 76px; right: 190px`), que colocava o botão solto acima da barra quando o `.sub-cc` passou a viver dentro da barra de controlos.

### Pausa diz "Pause" em inglês (S4)
`web/src/components/PlayerControls.jsx`: o botão de pausa agora usa `t("Pausar vídeo")` em vez de `t("Pausar")`, que em inglês era "Put on hold" (o estado da biblioteca, não a ação de pausar).
`web/src/i18n/traducoes.js`: nova chave `"Pausar vídeo"` → "Pausar vídeo" (pt) / "Pause" (en).

## 1.6.2

Player: controles que escondem, recuperação de falhas, progresso ao recuar, volume/mudo lembrados, qualidade lembrada, atalhos sem conflitos com o navegador, Watch Party sincronizada no salto de intro, tempo com horas, zona carregada, velocidade de reprodução e picture-in-picture.

### Barra de controlos que esconde (V1)
`web/src/components/PlayerControls.jsx`: `segundo` saiu das dependências do `useEffect` que mostra/esconde a barra. Agora a barra esconde-se após 2,6 s sem interação e reinicia apenas com `onPlay`/`onMouseMove`.

### Recuperação de falhas do hls.js (V2)
`web/src/components/HlsPlayer.jsx` e `web/src/components/Player.jsx`: novo `hls.on(Hls.Events.ERROR)` que atua apenas em `dados.fatal` — `NETWORK_ERROR` tenta `startLoad()` até 3 vezes, `MEDIA_ERROR` tenta `recoverMediaError()` uma vez; se esgotar, destrói o hls e chama `onErro()`, que o `Player` usa para passar à fonte seguinte (mesma lógica do timeout de 15 s) ou mostrar mensagem.

### Progresso guardado ao recuar (V3)
`web/src/components/HlsPlayer.jsx`: o efeito de `onProgress` usa `Math.abs(now - last) >= 5` (antes ficava negativo ao recuar) e reporta também em `pause`, `ended` e no `cleanup` do efeito.

### Botão do som repõe o volume (V4)
`web/src/components/PlayerControls.jsx`: `alternarMudo` repõe o som quando está a 0 (usa `ultimoVolumeRef`, default 0.5) e guarda o volume atual antes de mutar.

### Volume e mudo lembrados entre episódios (V5)
`web/src/components/PlayerControls.jsx`: `localStorage` chaves `meida:volume` e `meida:mudo`, aplicadas ao montar um vídeo novo e guardadas em `volumechange`.

### Qualidade lembrada entre episódios (V6)
`web/src/components/HlsPlayer.jsx`: nova `nivelEscolhidoRef` guarda a fixação do utilizador; reaplicada em `MANIFEST_PARSED` quando o nível existe no novo episódio. O estado React reseta (`nivelAuto=true`, `ativo=0`) no início de cada `src` para não ficar dessincronizado com o hls.js.

### Atalhos sem conflitos com o navegador (V7)
`web/src/components/usePlayerShortcuts.js`: ignora `ctrlKey`/`metaKey`/`altKey` e `e.repeat` nas teclas de alternância (espaço/k/m/f).

### Watch Party sincronizada no salto de intro (V8)
`web/src/components/HlsPlayer.jsx`: o autoskip usa `saltarPara()` (que dispara `seeked`) em vez de `video.currentTime = destino` direto.

### Tempo com horas acima de 1 h (V9a)
`web/src/components/PlayerControls.jsx`: nova `formatarTempo()` mostra `M:SS` abaixo de 1 h e `H:MM:SS` acima (ex.: `1:05:00`).

### Zona carregada e indicador de buffering (V9b)
`web/src/components/PlayerControls.jsx` + `web/src/styles.css`: nova faixa `.pc-seek-carregado` pintada a partir de `video.buffered`; estado `buffering` via eventos `waiting`/`canplay`/`canplaythrough` com spinner ao lado do tempo.

### Velocidade de reprodução (V9c)
`web/src/components/PlayerControls.jsx`: botão que cicla `0.5×`, `1×`, `1.5×`, `2×` e aplica `video.playbackRate`.

### Picture-in-picture (V9d)
`web/src/components/PlayerControls.jsx`: botão que chama `video.requestPictureInPicture()` / `document.exitPictureInPicture()` com try/catch silencioso.

## 1.6.1

O avatar não atualizava quando se mudava de perfil ou de utilizador nos comentários, e as páginas de comentários/notificações faziam pedidos desnecessários para baixar avatares.

### O `Avatar.jsx` não atualizava quando as props mudavam

O `web/src/components/Avatar.jsx` usava `useState(avatar)` para guardar o valor buscado da API. Como o `useState` só lê o valor na primeira renderização, mudar o `avatar` (por exemplo, ao navegar de um perfil para outro) não tinha efeito — continuava a mostrar o avatar antigo.

O `avatar` direto agora tem prioridade sobre o valor buscado (`const a = avatar || buscado`), e o valor buscado é redefinido sempre que o `avatar` ou o `userId` mudam.

### `u.avatar` deixava de ser buscado nas consultas de comentários

As consultas `SELECT c.*, u.username, u.avatar FROM comments c` traziam o `avatar` de cada autor, mas o `toApiComment` nunca o usava — o avatar é buscado separadamente pelo componente `Avatar`. Cada comentário de 200 KB era carregado por nada em cada linha.

O `u.avatar` foi removido dessas consultas. Agora só se busca o que é usado.

## 1.6.0

O perfil e a biblioteca de outro utilizador davam *"utilizador não encontrado"* porque o pedido ia para o servidor local em vez do servidor partilhado (FadeHost).

### `/api/users` saiu da lista de rotas locais

O `web/src/api/client.js` tem uma lista `LOCAL_API_PREFIXES` de rotas que não vão para o servidor remoto (ex.: catálogo, search, details). `"/api/users"` estava nessa lista, o que fazia com que `/api/users/:username`, `/api/users/:username/library`, `/api/users/:id/avatar`, seguir/seguir em seguida e a pesquisa de utilizadores (`/api/users?q=...`) fossem sempre para o servidor local ou para a origem do navegador. Como o servidor local não tem o utilizador "Boda" (ele vive no FadeHost), o perfil dava 404.

O `"/api/users"` foi removido da lista. Agora:

- `/api/users/:username` — perfil de outro utilizador — vai para o servidor remoto
- `/api/users/:username/library` — biblioteca pública — vai para o servidor remoto
- `/api/users/:username/lists` — listas públicas — vai para o servidor remoto
- `/api/users/:id/avatar` — avatar de outro utilizador — vai para o servidor remoto
- `/api/users?q=...` — pesquisa de utilizadores — vai para o servidor remoto
- Seguir / deixar de seguir — vão para o servidor remoto

Medido em produção: `GET https://meida.fadehost.app/api/users/Boda` devolve 200 com o perfil correcto.

O `npm test` passou (37 testes, 0 falhas). `npm run build` passou. CJK limpo. Lint sem erros novos.

## 1.5.9

Um anime sem fontes dizia *"falta o parametro tmdb"* — que manda quem investiga
para o lado errado. E a causa immediate era uma paragem global da AniList.

### A API da AniList está globalmente desligada

Medido hoje: `POST https://graphql.anilist.co` devolve **HTTP 403** com

> *"The AniList API has been temporarily disabled due to severe stability issues."*

Não é do MEIDA nem do utilizador — é uma paragem da AniList, e afecta toda a
gente. **Consequência no MEIDA:** `buildAnimeEmbedSources` só inclui um provider
**se tiver o id de que esse provider precisa**, e os três de anime (MegaPlay
nativo, MegaPlay, VidNest) precisam do **id do AniList**. Com a AniList em baixo,
`malToAnilist` falha, o `anilistId` fica `null` e o anime fica com **zero
fontes** — o `mal` sozinho não chega.

### A mensagem errada era do MEIDA

O ramo anime do frontend (`web/src/pages/Details.jsx`) mandava
`.sources({ mal, anilist, episode, audio })` — **sem `type`**. O servidor só
sabia que era anime pelo `type`, portanto um anime sem fontes caía na resposta
de filme.

**Medido, contra o servidor real:**

| pedido | resposta |
| --- | --- |
| `/api/sources?mal=21` | 400 `falta o parametro tmdb` ← o que a app mandava |
| `/api/sources?type=anime&mal=21` | 400 *"Não consegui obter as fontes deste anime agora…"* |

**A mensagem certa existia e era inalcançável.** O servidor tem a mensagem de
anime desde 2026-10-08 (o caso do Dragon Ball, quando a AniList também não
respondeu) — mas como o `type` nunca chegava, nunca era mostrada.

- O frontend passa a mandar `type: "anime"`.
- O servidor deriva o tipo (`!tipoCru && (mal || anilist)` → anime), para nenhum
  outro chamador cair no mesmo buraco.
- Um filme ou uma série **sem** tmdb continuam a dar *"falta o parametro tmdb"* —
  a correcção não trocou uma mensagem pela outra.

### O id do AniList só vivia em memória

`anilistMetaCache` e `anilistCache` eram `Map` em memória: perdiam-se a cada
reinício do servidor. E o id do AniList de um anime **não muda**, portanto cabe
num cache em disco sem prazo.

- `anilistid:<mal>` — o id, sem prazo.
- `anilistmeta:<mal>` — o id + o banner, com 30 dias (o banner pode mudar).

Com isto, um servidor que já viu o anime continua a servir as fontes mesmo com a
AniList em baixo.

### Detalhe que vale a pena saber

O `!tmdb` do `/api/sources` é, na prática, *"o parâmetro não veio"*: `tmdb` vem
de `req.query`, e portanto é uma **string** — `tmdb=0` e `tmdb=abc` são truthy e
passam. E o `get()` do cliente **omite** o parâmetro quando o valor é
`undefined`/`null`/`""`, pelo que um id que chegue vazio do servidor desaparece
em silêncio.

`scripts/testar-fontes-anime.mjs` (13 verificações, entra no `npm test`).

## 1.5.8

A versão web (a que se abre no navegador) não entrava em linha desde um deploy,
e a página do GitHub Pages não era publicada. Nenhum dos dois é do código que o
utilizador vê — são o **arranque** e a **publicação**.

### O Render não deployava: o start command reconstruía o site

O deploy falhava com `==> No open ports detected, continuing to scan...` e
depois `==> Port scan timeout reached, no open ports detected`. **Cada deploy
novo falhava do mesmo modo** — o sítio ficava em baixo, e a instância antiga
continuava a servir a versão anterior.

**O servidor não tinha a culpa.** Medido com `PORT=10000` e `SERVE_WEB=1`: liga a
`0.0.0.0:10000` e responde em **390 ms**. O `bind` está certo
(`config.host` = `process.env.HOST || "0.0.0.0"`, `config.port` =
`process.env.PORT || 5175`).

**A causa era o comando de arranque.** O `start:pwa` era
`npm run build && cross-env SERVE_WEB=1 node server/src/index.js` — reconstruía
a página inteira (**47 s**, medido no Render: *"built in 47.11s"*) **antes de o
servidor arrancar**. O Render já tinha construído no passo de build; o start
command repetia o trabalho. O scanner de portas do Render espera por um listener
TCP e dá-se por vencido entretanto — e a documentação dele diz exactamente isso
(*"Keep the start command to one long-running server"*; *"the server only starts
after the migration, so a slow migration holds the port closed"*). O scanner
corre **num namespace de rede separado** do processo, por isso só vê o porto
depois de o abrir.

- `scripts/start-pwa.cjs` (novo) decide se há de construir: compara o mtime do
  `web/dist/index.html` com o da fonte mais recente em `web/` (ignorando `dist`
  e `node_modules`). `serve:pwa` é o `--sem-build`: **só arranca**.
- `start:pwa` continua a construir quando a fonte é mais nova (o caso local), e
  `MEIDA_FORCE_BUILD=1` força.
- O `SERVE_WEB=1` passou a ser posto pelo script, e não por `cross-env`: assim o
  caminho crítico não depende de uma devDependency estar instalada no servidor.
- **Perigo antigo, agora fechado:** o servidor saltava de porta se a occupied
  (`PORTAS = [port, port+1, port+2, port+3]`). Isso é útil no PC (a 5175 às
  vezes está ocupada), mas **no Render é o pior**: a plataforma deu a porta e o
  scanner espera **essa**. As Docs dizem *"Render is usually able to detect and
  use it"* — "usually" não é "sempre", e o resultado é o mesmo erro. Agora,
  quando o `PORT` vem do ambiente, a lista tem **uma** porta e o `EADDRINUSE`
  sai com uma mensagem que diz porque.
- `render.yaml` passou a `startCommand: npm run serve:pwa`.
- **Falta ao utilizador:** o serviço Render em produção (`meida`, criado à mão —
  o `render.yaml` é só um blueprint) tem o **Start Command** no painel. Tem de
  passar a `npm run serve:pwa`. O `start:pwa` também fica bom (constrói só se
  for preciso), por isso a mudança do painel é uma melhoria e não uma
  urgência — mas sem ela o `serve:pwa` nunca é usado.
- `scripts/testar-start-pwa.mjs` (14 verificações, entra no `npm test`).

### O Pages do GitHub não estava activo

`actions/configure-pages@v5` dava *"Get Pages site failed... verify that the
repository has Pages enabled"*. A API do GitHub devolve 404 em
`GET /repos/{owner}/{repo}/pages` quando não há sítio.

- **Activa-se pela API, sem tocar no painel:**
  `gh api --method POST repos/boda07/meida/pages -f "build_type=workflow"` —
  devolve `html_url: https://boda07.github.io/meida/` e `build_type: workflow`.
- As actions estavam em `v3`/`v4`, que correm em **Node 20, já depreciado** (o
  GitHub avisava em cada run). Subidas para `checkout@v7`, `setup-node@v7`,
  `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5` (versões
  verificadas pela API).

## 1.5.7

Dez defeitos medidos contra o servidor real antes de serem corrigidos, cada um
com teste validado por mutação. Seis são de segurança, e três deles eram
negação de serviço ou exfiltração a partir de um pedido anónimo.

### `sig` não-hexadecimal derrubava o servidor inteiro

`GET /api/proxy?...&sig=zzz…` — 64 caracteres, sem autenticação — matava o
processo com código 1. **Duas falhas encadeadas:** `assinaturaValida` comparava o
*comprimento da string* com o do digest, mas `Buffer.from(sig, "hex")` descodifica
a par e pára no primeiro par inválido, produzindo um buffer de 0 bytes — e o
`timingSafeEqual` atirava `RangeError`. Como `handleProxy` é `async` e não estava
ligado a nada, no Express 4 a rejeição ficava sem dono e o Node matava o
processo por `unhandledRejection`.

- A assinatura passa a validar a **forma** (`/^[0-9a-f]{64}$/i`) antes de
  comparar, e `routes/admin.js` passou a comparar **bytes** e não caracteres
  (um emoji são 2 caracteres e 4 bytes — o `timingSafeEqual` exige bytes iguais).
- **Rede:** `server/src/services/asyncRotas.js` (novo) envolve
  `Layer.prototype.handle_request`, o ponto onde o Express chama o handler e já
  apanha o `throw` síncrono mas **ignora a promessa devolvida**. A rejeição
  passa agora para o middleware de erro que já existia. Envolver os routers no
  `index.js` não serviria: eles já estão preenchidos quando são importados.
- `scripts/testar-rota-async.mjs` (50 verificações), **5 mutações confirmadas**.

### A assinatura do proxy durava 10 minutos e partia vídeos

Medido: um segmento dava 200 aos 10 minutos e **403 aos 11**. `rewritePlaylist`
assina os segmentos uma única vez, no momento em que a playlist é lida — e um
leitor de VOD não volta a lê-la. Com 10 minutos, um filme de 3 horas partia a
meio e uma pausa de 10 minutos estragava o mesmo.

- Validade de **10 minutos → 12 horas**, com `ts` no futuro limitado a 5 min de
  tolerância (desvio de relógio).
- O segredo vinha de `randomBytes(32)` em cada arranque — e `MEIDA_PROXY_SECRET`
  não estava definido em lado nenhum, pelo que **um reinício invalidava todas as
  URLs assinadas**. Agora deriva de `MEIDA_PROXY_SECRET` ou do `config.jwtSecret`,
  com `update("meida/proxy/hls/v1")` para que um HMAC do proxy nunca sirva para
  forjar um token de login.
- `scripts/testar-validade-assinatura.mjs` (26 verificações), **4 mutações**.

### O proxy devolvia 302 sem `Location`

Com `redirect: "manual"` (posto na 1.5.5 para fechar o SSRF) a cópia de
cabeçalhos só trazia `content-type`, `content-length`, `content-range` e
`accept-ranges` — **a resposta nunca tinha `Location`**. Um 302 sem `Location` é
um beco sem saída.

- `seguirRedirectos()` salta **um de cada vez**, e **cada destino passa por
  `alvoSeguro` antes de ser buscado** — é isso que fecha o SSRF sem fechar o
  vídeo. Limite de 5 saltos (a seguir, 502).
- O URL final passa a ser a base de `rewritePlaylist`: os segmentos de uma
  playlist são quase sempre relativos, e resolvidos contra o URL do pedido davam
  o caminho errado.
- `scripts/testar-proxy-redirect.mjs` (26 verificações), **5 mutações**.

### O filtro de destinos tinha 15 buracos em 30 casos

`localtest.me` e `127.0.0.1.nip.io` devolviam `{"ok":true}` — **um bypass
completo**, porque os hostnames nunca eram resolvidos.

- Os IPv6 literais passavam todos: `url.hostname` traz os parênteses (`[::1]`) e
  `isIP("[::1]")` dá 0, pelo que `if (ip === 4 || ip === 6)` nunca era verdade.
- O CGNAT estava errado nos dois sentidos: `100.(64–79|8\d|9\d|1[0-1]\d|2[0-5]\d)`
  saltava de `119` para `200` — bloqueava `100.200.x.x` (público) e deixava
  passar `100.120.x.x`..`100.127.x.x` (que é CGNAT). Substituído por
  `net.BlockList` com `100.64.0.0/10`.
- Agora há `dns.lookup(host, { all: true })` e **todos** os endereços são
  julgados, com cache de 60 s.
- `/api/anime/megaplay` era um **SSRF cego**: a rota é pública e fazia `fetch` ao
  `url` que o cliente mandasse. Agora `embedUrlValido()` só aceita
  `origin === https://megaplay.buzz` e pathname `/stream/…`, e o resto é 400.
- `scripts/testar-filtro-alvos.mjs` (96 verificações), **7 mutações**.

### `trust proxy` fixo em 1, e o limite de login a contar sucessos

**Medido:** 12 logins **corretos** seguidos davam `10x 200, 2x 429` — partia uma
casa, uma escola, ou quem troca de conta. E 12 tentativas com senha errada, cada
uma com um `X-Forwarded-For` diferente, davam **zero 429** — sem proxy à frente,
`app.set("trust proxy", 1)` faz o `req.ip` ser o que o cliente quiser.

- `TRUST_PROXY` no ambiente, **número de saltos, 0 por omissão**. Só se aceitam
  números: `true`, `false` e listas de sub-redes são ignorados de propósito
  (`true` faz o Express confiar em TUDO).
- O limite do login passou a **contar falhas** (`registarFalhaLogin` /
  `estaBloqueadoLogin`, por ip+utilizador, 10 falhas → 15 min) e subiu para 100
  em 15 min.
- Documentado em `deploy/SERVIDOR-PARTILHADO.md` e `server/.env.example`.
- `scripts/testar-trust-proxy.mjs` (31 verificações), **4 mutações**.

### O ETag do avatar era o comprimento

Dois emojis diferentes têm o mesmo `length` (medido: `emoji:😀` e `emoji:😁` dão
ambos **8**), pelo que o ETag não mudava. O `res.json` do Express trata o
`If-None-Match` sozinho, pelo que o cliente revalidava, levava **304** e ficava
com o avatar antigo indefinidamente.

- O ETag passou a ser o **SHA-1 do valor**, e o `Cache-Control` a
  `public, max-age=300, must-revalidate` (sem `immutable`, que num URL que muda
  adiava a mudança para o dia seguinte). O SHA-1 de um avatar de 4 MB custa ~6 ms
  (medido), por isso há um memo por utilizador.
- `scripts/testar-avatar-etag.mjs` (22 verificações), **4 mutações**.

### O tempo de resposta do login denunciava que contas existiam

**Medido:** com `!row || (await bcrypt.compare(...))`, o `||` faz curto-circuito —
um nome inexistente não tinha nada para comparar e não gastava o bcrypt.
**Mediana de 8: 0,0 ms contra 74,2 ms.** Uma diferença de 74 ms que qualquer
script de enumeração de usernames aproveita sem dificuldade.

- Passa a comparar-se sempre, contra um `HASH_FALSO` quando o utilizador não
  existe: **hash bcrypt válido de custo 10, escrito no código** (gerar um no
  arranque pagaria os ~74 ms de cada `compare`). **Depois: 1,3 ms de diferença.**
- Os ganchos de teste (`__ativarModoTeste`, `__permitirHostsNoTeste`) passaram a
  exigir `NODE_ENV=test` e **atiram** a quem os chama de fora — antes nada
  impedia um import acusinho de os deixar activos num servidor público.
- `scripts/testar-timing-login.mjs` (15 verificações), **5 mutações**.

### Watch Party: limite de tamanho inútil, sem verificação de membro, e navegação para fora da app

Quatro defeitos, medidos contra o servidor real:

- **O limite de 2 KB media `"[object Object]".** O cliente envia sempre objectos
  (`{path}`) e o servidor media `String(data)` — 15 bytes, sem dependência do
  tamanho real. **Medido: `data: {x: "a".repeat(5000)}` devolvia 200.** Agora
  mede-se `Buffer.byteLength(JSON.stringify(data ?? ""))`.
- **Não havia verificação de membro.** `member = { nick, res, ip }` — sem conta
  nenhuma ligada à ligação. **Medido: um utilizador que nunca entrou na sala
  publicou eventos e os outros membros receberam.** O membro passa a guardar
  `userId`, e `/wp/send` exige `membro.userId === req.user.id` (403 caso
  contrário).
- **`/wp/send` não tinha rate limit.** Cada pedido é ecoado por todos os outros
  membros. Agora `rateLimiter(60, 10_000)`.
- **`navigate(payload.data.path)` sem validar nada.** **Medido: `\\evil.com`,
  `//evil.com` e `https://evil.com` passavam todos com 200.** A regra
  `^\/(?![/\\])[^\s\\]{0,300}$` aplica-se **no servidor e no cliente**, antes do
  `navigate`. O `\` é o que importa (CVE-2025-68470): um caminho com barra
  invertida é lido pelo browser como barra normal, e `//host` como
  protocolo-relativo.
- `scripts/testar-watchparty-seguranca.mjs` (39 verificações), **6 mutações**.

### O contador de salas por IP ficava preso até reiniciar o servidor

A sala é registada em `roomsPerIp` com o IP de **quem a cria**, mas o `cleanup`
fazia `decRoomIp(ip, code)` com o IP de **quem saísse por último**. Se não fosse
o criador, o registo do criador nunca saía do mapa — e `roomsPerIp` **não tem
varrimento nenhum** que o reconcilie com `rooms` (o único `setInterval` do
ficheiro é o ping de 20 s do SSE). **Medido: A cria 10 salas e da 11.ª leva 429,
para sempre.**

- Corrigido para `decRoomIp(room.ip, code)`.
- `scripts/testar-wp-ip.mjs` (13 verificações), **3 mutações**.

### O mapa de calor e a racha contavam dias em UTC

`dayOf` vivia **duplicada** (`server/src/stats.js` e
`server/src/routes/achievements.js`), nas duas a fazer
`toISOString().slice(0, 10)` — **UTC**. O heatmap desenha dias **locais**
(`chaveDia` usa `getFullYear/getDate`), e `semanasDoMapa` marca `fora: true` para
`cursor > chave`. Em UTC-3, o que se vê depois das 21:00 cai no dia de **amanhã**
e **desaparece do mapa**.

- O fuso vem do cliente (`?tz=Intl.DateTimeFormat().resolvedOptions().timeZone`),
  e entra em **`/api/stats` E `/api/achievements`** — a racha é a outra ponta da
  mesma coisa. Sem fuso, o servidor fica em UTC, que é o comportamento antigo.
- `dayOf` passou a `server/src/services/dias.js` (novo), uma **fonte de verdade**
  para as duas rotas.
- **`en-CA` foi verificado, não assumido:** é o locale cujo formato curto já é
  `YYYY-MM-DD`. Se um runtime devolvesse `17/10/2026`, as chaves deixavam de
  bater com a `chaveDia` e o mapa desenhava vazio **sem erro nenhum** — por isso
  há uma verificação ao arrancar que cai para `formatToParts`.
- **Medido:** `toLocaleDateString("en-CA", { timeZone })` dentro do `dayOf` custa
  **45,96 µs por chamada** contra 0,98 µs do `toISOString()` — e o `dayOf` corre
  **por linha** (até 15 000 num pedido): 689 ms. Com o formatador **em cache**
  (`format()` em vez de `toLocaleDateString()`): **1,19 µs**, 18 ms.
- `scripts/testar-dias-fuso.mjs` (75 verificações), **10 mutações**.

### A workflow de Pages não arrancava

`.github/workflows/pages.yml` tinha `environment:` sem `name`. O GitHub lê essa
chave como uma **environment do repositório** e um objecto `environment` exige
`name` — sem ele rejeita o ficheiro inteiro, antes de a workflow sequer partir.
Corrigido para `name: github-pages` + `url:`, igual ao workflow oficial.

O gatilho era `push: branches: [gh-pages]`, e **essa branch não existe no
repo** (medido na API: só há `main`) — o caminho automático nunca corria. Pior: a
workflow nunca usava o conteúdo da `gh-pages`, porque o `checkout` traz o código
e o deploy é do artefacto que ela própria compila. Agora dispara em `push` para
`main` filtrado por `paths: ["web/**", ".github/workflows/pages.yml"]`.

## 1.5.6

O ecrã inteiro (que a 1.5.5 partiu), o idioma dos títulos, e um auditor de
traduções que estava a dizer "nada por traduzir" com metade do `web/src` por
auditar.

### O `setPermissionRequestHandler` devolvia valores em vez de chamar o `callback`

Diagnóstico do utilizador, confirmado no código: no Electron o handler de
pedidos de permissão recebe `(webContents, permission, callback, details)` e a
decisão dá-se com `callback(true)`/`callback(false)`. **O valor de retorno é
ignorado.** O código fazia `return true`/`return false` e nunca chamava o
`callback`, pelo que **todos os pedidos de permissão ficavam pendentes para
sempre** — sem erro, sem aviso, e com `requestFullscreen()` sem resolver nem
rejeitar.

- Afectava o botão `.app-fs-btn` (`AppFullscreen.jsx`), o `FullscreenButton`, o
  `PlayerControls`, o atalho `F` do `usePlayerShortcuts`, o fullscreen dos
  iframes dos players e o `navigator.clipboard.writeText()` da Watch Party.
- Corrigido com `PERMISSOES_OK = new Set(["fullscreen", "clipboard-sanitized-write"])`
  + `callback(ok)`. O `setPermissionCheckHandler` (a pergunta síncrona) mantém o
  `return ok` e permite `automatic-fullscreen` só à origem da app — é o `check`
  que o Chromium faz e o `request` que é o `fullscreen`.
- `web/src/components/ecraInteiro.js` (novo) devolve `{ok, erro}` e escreve o
  motivo na consola quando o pedido é recusado, com `MEIDA_FS_DEBUG=1` a dizer
  cada pedido e cada consulta.
- `scripts/testar-ecra-inteiro.mjs` (38 verificações). Não entra no `npm test`:
  precisa de um ecrã.

### O idioma dos títulos não seguia o idioma da interface

`DEFAULT_SETTINGS.titleLang` era `"en"`. A interface e o título são **duas
definições** e só a segunda mandava no catálogo — quem punha a interface em
português via os títulos em inglês e não tinha onde descobrir que havia outra
definição.

- O omissão passou a `"auto"`, resolvido **no cliente** (`titleLangEfetivo`): o
  servidor não sabe o idioma da interface de ninguém, e `"auto"` caía no
  fallback dele, que é `en-US`.
- O título gravado é o título no momento em que o título foi visto: `library`,
  `progress` e `list_items` guardam essa string e mudar o idioma não a reescreve.
  `GET /api/library` já localizava — e é isso que fazia a biblioteca parecer
  funcionar. Agora `localizarTitulos`/`preencherTitulosLocalizados`
  (`services/tmdb.js`) são usados pelas **cinco** rotas que devolvem itens
  guardados: `/library`, `/lists/:id`, `/progress`, `/users/:username/library`,
  `/users/:username/lists/:id`.
- `t.idioma` foi acrescentado às dependências do `useEffect` que carrega o
  catálogo em `Home`, `Search`, `Category` (×2) e `Details`. Sem isso, mudar o
  idioma não recarrega nada — e o teste tem de apanhar **as cinco**, porque o
  defeito do "só a biblioteca localiza" é precisamente o que faz as outras
  parecerem ter outra causa.
- `pMap` (concorrência limitada) foi de `routes/library.js` para `services/net.js`:
  o `tmdb.js` precisa dele e **as rotas não se importam entre si**.
- Migração `aplicarMigracoes()` com a marca `streamapp_migrou_titlang`: `"en"`
  guardado passa a `"auto"` uma vez só. Sem a marca, quem escolhesse inglês a
  propósito via-se a "auto" a cada arranque.
- `scripts/testar-idioma-titulos.mjs` (68 verificações, 5 mutações confirmadas).

### O auditor de traduções estava cego para metade do `web/src`

O `auditar-pt-por-traduzir.cjs` respondia "nenhum texto por traduzir" — **estava
a mentir, e sem dar erro nenhum**. Duas falhas encadeadas no mesmo sítio:

- `semComentarios` não sabia o que era uma string. O `//` de
  `href="https://real-debrid.com/apitoken"` é o início de um URL, não um
  comentário: o `//` apagava o resto da linha **com a aspa de fecho da string**,
  a string ficava aberta e `fimDaChamada` corria até ao fim do ficheiro — em
  silêncio. Em `Settings.jsx` começava na linha 438 e deixava **as 1207 linhas
  seguintes (73% do ficheiro) por auditar**; em todo o `web/src`, 477 linhas.
- O mesmo com uma **regex**: `return /[",\n\r]/.test(s)` tem uma aspa dentro, e
  sem reconhecer regex essa aspa abre uma string fantasma que copia texto em vez
  de o apagar — o que faz um `//` de comentário deixar de ser apagado.
- `fimDaChamada`: o guarda `if (chaves === 0)` ignorava o `)` de chamadas feitas
  *dentro* do objecto de valores mas contava o `(` correspondente, inflando o
  `nivel` para sempre. Agora o `nivel` desce sempre e o guarda só decide se
  aquele `)` fecha a chamada.
- Saiu de lá: `Esconder`/`Mostrar`, `Português`/`Inglês` (×4 cada), `Desligadas`,
  `momento`, `Comentar`, `Romaji`, `Letterboxd`. E três regras novas: unidade CSS
  (`184px`) não é texto, nomes próprios via `t()` com identidade, e o marcador
  `// i18n` passa a valer na linha de cima (entre atributos de JSX é onde pode
  estar, porque `className={...}` não aceita um `//` no fim da linha).
- `scripts/testar-auditor-i18n.mjs`: 9 mutações, 27 verificações. As fixtures
  têm texto por traduzir **depois** do URL e um comentário **depois** da regex —
  uma fixture única passaria como se tivesse apanhado a mutação.

## 1.5.5

Sete buracos de segurança fechados no servidor, a lista de episódios de anime
arrumada (eram dois bugs encadeados, nenhum deles com erro no log), e a
publicação da app passou a verificar-se sozinha.

### R1 — O proxy de vídeo era um proxy aberto

`/api/proxy?url=...` encaminhava qualquer endereço que lhe dessem. Não exigia
nada, não tinha limite, e seguia redireções. Na prática dava para usar a máquina
de quem corre a app para chegar a `127.0.0.1`, à rede local e aos endereços
internos da cloud onde a app está a correr.

- `buildProxyUrl` assina o alvo com **HMAC-SHA256** e junta `ts`; a assinatura
  expira a 10 minutos. `handleProxy` recusa (403) o que não vier assinado.
- `alvoSeguro()` bloqueia loopback, privados e link-local, em v4 e v6 — incluindo
  a forma mapeada `::ffff:`.
- `redirect: "manual"`: o alvo final é verificado, não o que veio no pedido.

`scripts/testar-proxy-seguranca.mjs` (13 verificações).

### R2 — `/api/subtitles/vtt` aberto

O mesmo problema nas legendas: qualquer pessoa podia pedir o `.vtt` de qualquer
endereço. Passou a usar `buildSubtitleVttUrl`/`assinaturaValida` (exportados de
`proxy.js`), os dois sítios de `play.js` (hianime e stream) passaram a assinar, e
a rota valida assinatura + `alvoSeguro` + limite de 2 MB (413).
`scripts/testar-subtitles-seguranca.mjs` (5).

### R3 — O portal de torrents era público

Qualquer pessoa podia mandar um magnet à vontade e ver o que os outros estavam a
ver. `addTorrent` passou a recusar (`TORRENT_DESCONHECIDO` / `INFOHASH_INVALIDO`)
o que não esteja em `magnetConhecido`, com cache de 2000 entradas em FIFO;
`GET /torrents`, `GET /stream/active` e `DELETE /stream/:infoHash` levam
`requireAuth`. `GET /stream/:infoHash` fica sem login de propósito: é o `<video
src>`, que não leva cabeçalho — parar aí partia a reprodução.
`VideoPlayer.jsx` usa `api.stopTorrent()` (que manda `Authorization`) e só chama
`onRemoved()` no `.then()`. `scripts/testar-stream-portao.mjs` (41).

### R4 — A autenticação não tinha nada que a travasse

`FALHAS_MAX` de 5 para **10** em 15 minutos, `rateLimiter(10, 15min)` no login e
`rateLimiter(10, 1h)` no registo, rotas de auth assíncronas, bcrypt awaited,
palavra-passe 8–72 e username `^[A-Za-z0-9_]{3,20}$`, `trust proxy` ligado,
`express.json({limit:"100kb"})` geral e 4 MB nas duas rotas que o precisam
(`/auth/profile` e `/export/import`), e comparação do token de admin com
`timingSafeEqual`. `testar-auth-seguranca.mjs` (6) e `testar-rate-limit.mjs`
reescrito (36 — antes esperava 15 min e 1 h por caso).

### R5 — As Photographs de perfil vinham repetidas

Cada pessoa numa lista mandava a sua fotografia dentro do JSON. `normalizeAvatar`
rejeita data URLs acima de 300 000 caracteres (~200 KB), deixou de haver `avatar`
inline em `toUserCard`/`toApiComment`/`toApiNotification`, e passou a existir
`GET /api/users/:id/avatar` (com `ETag` e cache de 1 dia). O `Avatar.jsx` aceita
`userId` e busca por lá. `testar-avatar-listas.mjs` (12 — 20 comentários agora
dão menos de 100 KB).

### R6 — Qualquer pessoa criava salas de watch party

`ROOM_CODE_RE = /^[A-Z0-9]{6,12}$/`, 500 salas no máximo, 10 por IP, 20 pessoas
por sala, 2 KB por mensagem, e só os tipos de evento que fazem sentido.
`/wp/send` exige `Bearer`; `/wp/stream` exige `?token=`. No cliente,
`makeCode()` passou a usar `crypto.getRandomValues` (8 caracteres).
`testar-watchparty-seguranca.mjs` (10).

### R7 — O Electron não estava endurecido

`sandbox: true`, `nodeIntegration: false`, `webSecurity: true` e
`contextIsolation: true`; `will-navigate` e `will-redirect` bloqueiam o que não for
origem da app e abrem no browser de fora; `setPermissionRequestHandler` só aceita
`fullscreen`; e os handlers de IPC passaram a validar `isTrustedSender`
(`open-external`, `app-version`, `check-update`, `get-server-config`).

### Animes sem episódios — "Temporada 1 (0 eps)"

Sintoma: o *Zan Sayonara Zetsubou Sensei* (2009) e outros apareciam com uma
temporada e zero episódios, sem erro no log nenhum. Eram **dois** bugs:

1. **O espelho Tenrai não devolve o número do episódio.** O Tenrai passou a ser o
   primário a 1-out-2026 e responde a `/anime/{id}/episodes` só com `title` e
   `aired` — sem `episode` e sem `mal_id`. O filtro era
   `(e.episode ?? e.mal_id) != null`: com os dois a `undefined`, o `??` dava
   `undefined` e o `!= null` era falso para **todas** as linhas, em qualquer anime.
   `normalizarEpisodios()` usa agora a posição na lista quando não há número (a
   API devolve por ordem, portanto a posição é o número).
2. **A lista vazia não caía para o outro site.** Para alguns títulos o Tenrai
   devolve **HTTP 200 com `data: []`** (base incompleta) e, como não houve erro de
   rede nem de HTTP, o `jikanFetch` não tentava o Jikan oficial. Passa a tentar.

E, quando mesmo assim a lista não vem, o número sabe-se na mesma: o `/anime/{id}`
devolve `episodes: 13` para o 6377 e o espelho preenche esse campo sempre. Os
números são sintetizados com `episodiosPorNumero` — só o número interessa, porque
os providers resolvem o episódio pelo número e não pelo título.

**O contra, que é o que torna isto difícil de apanhar:**
`groupEpisodesBySeason([])` devolve **uma** temporada vazia, nunca `[]`. O
`Details.jsx` caía no seu fallback com `if (!seasons.length)`, que nunca era
verdade — o fallback existia e estava certo, mas estava morto. Passa a ser
`seasons.some(s => s.episodes.length)`.

Medido contra a API, depois: 2605 → 12 eps, **6377 → 13 eps**, 3228 → 13,
Cowboy Bebop → 26, One Piece → 1180, Hunter x Hunter → 148 (todos a bater certo
com o declarado, sem truncamento). `scripts/testar-episodios-anime.mjs` (32
verificações, 4 mutações confirmadas a falhar com linha de resumo).

### Fonte lembrada por tipo

`lastSource` guarda a fonte escolhida **por tipo de título** (anime/filme/série),
não por episódio — guardar por episódio era tautológico, porque o episódio já
está a ser visto. O `playerIndex` tem de andar com o `active`, senão o botão
fica marcado na fonte certa e o vídeo arranca noutra. `testar-fonte-lembrada.mjs`
(41).

### Health-check do nativo separado do iframe

`probeNativo` é uma função à parte, com os seus próprios nomes: o nativo e o
iframe do mesmo provider deixam de aparecer como duas fontes iguais.
`testar-health-nativo.mjs` (31).

### `app:publish` que se cura sozinho

Já falhou quatro vezes (1.2.0, 1.2.1, 1.2.2 e 1.3.2), sempre com `422` ao criar a
release — e a release ficava **publicada e pela metade**, sem dar erro útil.
`scripts/publicar.cjs` faz a cadeia inteira: `electron-builder` → se falhar,
`fix-latest.cjs` (que é idempotente) → `prune-releases` → `verificar-release`,
que confirma os 3 assets e que o `latest.yml` público devolve a versão certa com
o `sha512` a bater com o do instalador assinado. O `fix-latest.cjs` usa `fetch`
e não `curl`: o `System32` não está no PATH que o processo Node vê, e o
`execFileSync("curl")` dava `ENOENT` depois de já ter publicado os assets.

### Também

- `scripts/verificar-cjk.mjs` — verificador de caracteres chineses, reutilizável.
- Teste de contraste do `--accent-text`.
- `testar-rate-limit.mjs` reescrito para não esperar 15 minutos por caso.

## 1.5.4

A app deixa de esconder-se atrás de um ecrã de espera, e traz os primeiros 60
segundos depois de criar a conta.

### O ecrã de arranque foi embora

**Sintoma.** A app de desktop abria sempre com "o servidor de dados está a acordar",
~40 s de cada vez, com o servidor acordado. Quem ia ver que estava vivo e não
percebia porque é que a app insistia.

**O que media, antes de mexer.** Com a app real a correr (Electron com
`--remote-debugging-port`, a perguntar ao renderer):

| Onde | Tempo | Ecrã |
| --- | --- | --- |
| fadehost acordado, renderer real | 175 ms | não aparece |
| pedido a frio, processos novos | 150–340 ms | — |
| `/api/health` do servidor local | 19 ms | — |

Ou seja: com o servidor acordado nunca aparecia. Ficam excluídos, com evidência: o
adblock (a função `adHostFor` real, 55 entradas, `fadehost` passa), o CORS (`*`
nas duas origens), o Private Network Access (preflight 204, e o renderer em
`127.0.0.1` fez-o em 175 ms) e o URL inválido que prendeu a app na 1.5.0
(corrigido na 1.5.1).

**Duas causas.**

1. **O `fetch` do health não tinha tempo limite.** Um pedido pendurado — a ligação
   é aceite mas a resposta não vem: IPv6 sem rota, VPN, portal cativo — **não entra
   no `.then()` nem no `.catch()`**. Como a repetição só estava no `.catch()`, um
   pedido pendurado significava *zero* novas tentativas: o ecrã ficava preso para
   sempre a dizer que o servidor dormia, e o servidor não tinha nada a ver. Os 40 s
   que a pessoa media são a assinatura disso: o primeiro pedido não falhou logo,
   ficou pendurado, e a repetição seguinte resolveu.

2. **A tapava a aplicação inteira.** A interface já estava carregada — o servidor
   local tinha servido a página. O que não estava era *um pedido de dados*, e isso
   tem o seu próprio estado de carregamento e o seu próprio erro, com a mensagem
   verdadeira.

**A correcção é estrutural, não uma margem maior.** O `<App/>` passou a ser montado
directamente em `main.jsx`: não há nada a esperar por um pedido de dados. Isto mata
o sintoma independentemente da causa, o que é o que interessa quando a causa não
está verificada.

Foi com o código morto à mistura: `healthDados`, `fetchComTempo`, `TEMPO_HEALTH` e
os 7 textos do ecrã nas traduções deixaram de ter consumidor e foram embora.

**Fica o ecrã estático do `index.html`.** Diz "a app está a arrancar" e sai quando o
JS monta (~1 s) — é verdade, e é o que evita o ecrã preto. O outro esperava por um
pedido de dados, que é outra coisa.

**Medido depois**, com o servidor de dados apontado para um endereço inalcançável
(`192.0.2.1`, TEST-NET-1): interface em **630 ms**, com conteúdo. Com o fadehost
real: **504 ms**, 600 cartazes, sem erros na consola. Não há ecrã preto a substituir.

### Os primeiros 60 segundos (`web/src/components/onboarding.js`)

Folha de 4 passos para quem cria a conta: importar, géneros, cor, pronto.

**Mostra-se a quem está vazio, não a quem se registou há pouco** (`count === 0`, com
`null` = ainda a carregar). `null === 0` é falso, e é isso que evita importar por
cima de quem já tem 300 títulos.

**Uma porta de importação só é oferecida se for capaz de importar.** O único CSV
aceite é o exportado pela MEIDA — o `toLibraryEntry()` lê `o.tmdbId`; a Letterboxd
dá `Date, Name, Year`. MAL e AniList exigem as *duas* metades: servidor configurado
*e* conta ligada.

**A porta em primeiro é a mais barata** (Letterboxd: escreve-se um username), não a
mais popular.

**Géneros guardam-se como `{ id, name }`** e o `Home` extrai o `id` — o `/api/discover`
exige IDs (`?genres=Terror` devolve 0 itens; `?genres=27` devolve 20). Nomes passam
sem erro e devolvem lista vazia: o pior tipo de bug.

É uma **folha de lado, não um modal** (`aria-modal="false"`), montada **fora** do
`ErrorBoundary` — quem cria a conta tem de poder ver um erro de rede. A cor
aplica-se ao clicar, não no fim.

### Barra de navegação em baixo no telefone (`web/src/components/navBaixo.js`)

5 separadores + folha "mais".

Os dois limites (esconder os botões fixos / mostrar a barra) são **o mesmo número**,
720, e de propósito: limites diferentes deixavam uma faixa de 20 px com a barra em
baixo *e* os botões por cima.

Medido num iframe de 375 px (o mais comum é 365): a pílula de cima tem 395 px, o
"Início" ficava a x = −8 (cortado) e os quatro botões fixos (`z-index: 70`) estavam
em cima dela (`z-index: 60`) — tocar no sino respondia o botão de ecrã inteiro.

### `scripts/verificar-release.mjs`

Prova a release a sério em vez de acreditar no código de saída: os 3 assets, o
`latest.yml` público com o `sha512` a bater com o do instalador assinado, e o
cabeçalho PE do `.exe`.

## 1.5.3

Quatro funcionalidades novas e três correcções. Cada uma com teste, e os
testes verificados por mutação.

### A data em que viste (migração 9)

O pedido era uma vista por data de visionamento, e **não havia histórico
nenhum**. A `library` só tinha `updated_at`, que é a última vez que tocaste na
linha: dar nota, mudar o estado ou reordenar a lista escreve nela. E o
`progress` tem **uma linha por título, não por episódio** — `patchProgress`
reescreve, e ao avançar um episódio `finishedAt` passa a ser a data de agora.
Ou seja, "quando viste o último episódio", não uma história.

A migração 9 acrescenta `library.watched_at`, gravada quando `watched` passa
a 1.

**Não se preenche com `updated_at`.** Seria dar a data do último toque a tudo o
que já estava visto, e a timeline apareceria com meses e anos errados sem
ninguém ter como saber. `NULL` significa "não se sabe", e a interface diz isso.

A regra de escrita tem três casos, e o do meio é o que a torna útil:

```sql
watched_at = CASE
  WHEN excluded.watched = 0 THEN NULL                -- reverteu: apaga
  WHEN library.watched = 0 THEN excluded.updated_at  -- marcou agora
  ELSE library.watched_at                           -- ja estava visto: fica
END
```

O terceiro caso é o erro fácil: um `COALESCE` simples trataria "marcar como
visto" e "dar nota a um filme visto" do mesmo jeito, e a segunda escreveria
`NULL` por cima, apagando a data.

`upsertLibrarySafe` (o caminho do import) tem regras **diferentes**, e é por
isso que são funções separadas: um import não é "marcar como visto agora", é
restaurar o que o ficheiro gravou. Aplicar-lhe a regra da transição punha
`watched_at` na data do import para tudo o que o ficheiro trouxesse sem data —
ou seja, fabricava meses e anos.

A timeline (`web/src/components/timeline.js`, `Timeline.jsx`) **nunca usa o
`updatedAt` como data de visionamento**. Quem não tem `watchedAt` vai para um
grupo "sem data" no fim, separado e sem ponto na linha — dar-lhe um ponto
faria a pessoa contar como se fosse um mês.

Testes: `testar-timeline.mjs` (75 verificações, 10 mutações) e
`testar-timeline-fim.mjs` (19), que arranca o servidor a sério — os três casos
da regra de escrita só existem quando o SQL corre.

### Metas e desafios em `/achievements`

Uma meta com anel de progresso, com o alvo escolhido pela pessoa
(10/25/50/100/200/365) guardado na coluna `users.meta` (migração 8). E um
desafio de ver um filme de cada década desde 1930.

**A meta conta o que MARCASTE COMO VISTO neste ano, não o que viste**, e todos
os textos dizem "marcaste" — a mesma limitação da `watched_at`. Filmes que
puseste na watchlist não contam (`watched = 0`), e é isso que impede o número
de ser generoso. A limitação está escrita em `server/src/metas.js`.

**O ano é do cliente.** O servidor manda três anos de contagem em UTC e o
cliente escolhe o dele com o relógio de casa, porque o Render e o FadeHost
estão em UTC e as 00:30 de 1 de Janeiro a meta reiniciava na hora errada.

Grava-se com **PATCH**, não PUT — é o verbo que o `patch_` de `api/client.js`
manda, e o `updateProfile` já fazia o mesmo. Com PUT o servidor respondia 404,
o `handle()` do cliente rebentava e a secção das metas desaparecia sem dizer
nada. Há teste a comparar o verbo HTTP entre os dois ficheiros.

O `/api/stats` devolve `filmesPorAno` e `topDoAno` para o cartão de partilha.
`statsFor` lê a biblioteca com `SELECT *`, logo as linhas são cruas
(`media_type`, `updated_at`); as funções de `metas.js` esperam a forma de
`listLibrary` (`type`, `updatedAt`). **Sem o `toApi` a contar dava zero, sem
erro nenhum** — foi o bug mais discreto da sessão, e nenhum teste puro o
apanhava porque nenhum executa SQL.

Testes: `testar-metas.mjs` (86 verificações, 14 mutações) e `testar-cartao-fim.mjs`.

### Cartão de partilha em imagem

Um cartão do teu ano no fim de `/stats`, desenhado num `<canvas>` e guardado
como `meida-<ano>.png`.

A ideia original em `IDEIAS.md` trazia três ressalvas que a medição desmentiu:

- **"Ver o que a secção do CSS diz dos gráficos"** — essa secção não existe.
- **"Sai com a fonte do sistema"** — a app usa web fonts (Manrope e Archivo,
  do Google Fonts). O perigo existe mas é outro: havia pesos `unloaded` no
  `document.fonts`, e o canvas **cai para a fonte do sistema em silêncio** se
  se desenhar antes de o peso estar carregado. `carregaFontes()` pede cada peso
  pelo nome, em vez de se fiar em `fonts.ready`.
- **"Sem retina"** — falso: este ecrã tem `devicePixelRatio` 1,25 e um canvas de
  1080 sairia a 81%. São duas linhas, e o dpr é limitado a 3 por causa da memória.
- **"Gerar fora do browser"** — falso, e era o caminho errado: a app é Electron
  **e** site, e o canvas corre igual nos dois.

O que a ideia não mencionava e rebenta tudo: um `drawImage` de host sem CORS
deixa o canvas "tainted" e o `toBlob()` lança `SecurityError`. O CDN do TMDB e
o do MAL mandam `access-control-allow-origin: *`, mas só se pedir a imagem com
`crossOrigin="anonymous"` **antes** do `src`.

Os números do cartão são todos deste ano e os cartazes são só filmes, para
baterem certo com o número de cima. Mostrar um cartaz de série ao lado de uma
contagem que não inclui séries é contar uma coisa e mostrar outra.

Testes: `testar-cartao.mjs` (86 verificações, 15 mutações) e
`testar-cartao-fim.mjs` (18, com o servidor a arrancar).

### A barra de pesquisa volta ao normal

Depois de escrever, a barra fecha e o menu mostra os botões. **O texto fica**:
tocar outra vez na pesquisa abre com o que se escreveu, para corrigir.

O `onBlur` antigo só fechava com o campo vazio, e a decisão passou para
`headerPesquisa.js` — pura e testada. O `relatedTarget` é o que separa "a
pessoa foi-se embora" de "tocou no botão da própria pesquisa"; sem ele, tocar
no ícone com o campo em foco dispara `blur` (fecha) e logo `click` (abre), e a
barra oscila no mesmo toque.

Faltava também largar o foco ao fechar: o input encolhe para 0 px mas continua
no DOM, e no telefone o teclado ficava aberto a escrever para um campo
invisível.

Testes: `testar-pesquisa.mjs` (43 verificações, 8 mutações).

### Dois gráficos novos e os rótulos do eixo

Em `/stats`: **de que décadas** são os teus filmes (a API já devolvia `decadas`
desde sempre e nada o desenhava) e **a que horas** mexes. A hora vem do
`updated_at` em UTC, com o cliente a rodar o histograma para o fuso de quem
vê — rodar um histograma é exacto e custa 24 números em vez de milhares de
datas.

Corrigido de passagem um bug antigo nos rótulos do eixo: a regra era
`i === 0 || i % 2 === 1`, que dá os índices 0, 1, 3, 5 — dois rótulos colados no
início ("Jan Fev Abr Jun") e um salto. Passou a `i % 2 === 0`, e a regra saiu do
JSX para `indicesRotulados()`, em `serieStats.js`, porque escrita dentro do
`.map()` não era alcançável por teste nenhum.

---

## 1.5.2

### O fundo escolhido nas Definições não aparecia

Regressão introduzida na **1.4.9**, com o bloco `<style>` do ecrã de arranque em
`web/index.html`:

```css
html, body { margin: 0; padding: 0; background: #070708; color: #fff; }
```

O fundo da app (imagem, glow, aurora, mesh, pontos, grelha) vive num
pseudo-elemento:

```css
body::before { position: fixed; inset: 0; z-index: -1; }
```

Um pseudo-elemento com `z-index: -1` pinta-se **por trás** das caixas do
documento. Com `background: #070708` opaco no `body`, essa cor tapava o
pseudo-elemento inteiro — e **todas** as opções de fundo deixavam de se ver,
não só a imagem. O `html` continua opaco (é o que evita o flash branco antes de
o `styles.css` carregar); o `body` passa a `transparent`.

Confirmado no browser com `getComputedStyle(body).backgroundColor`: antes
`rgb(7, 7, 8)`, depois `rgba(0, 0, 0, 0)`, com a camada `::before` com conteúdo
nos cinco estilos.

`scripts/testar-fundo.mjs` (16 verificações, ligado ao `npm test`) apanha o
regresso, e foi verificado por mutação: reposta a regra errada dá
`15 ok, 1 falha(s)` (exit 1); restaurada dá `16 ok, 0 falha(s)` (exit 0).

## 1.5.1

### Corrigido: o ecra de arranque ficava no ecra e a app nao abria
- **Isto era um bug meu** (tinha entrado na 1.4.9 e na 1.5.0, e ja vinha da 1.4.8
  do laptop). Pior do que o ecra preto que ia resolver: a app ficava presa no
  ecra de arranque.
- **Causa**: `api.healthDados()` construia um URL **absoluto**
  (`https://.../api/health`) e passava-o a `get()`. Mas `get()` faz
  `baseFor(path) + path`, e o `baseFor` so' desvia para o servidor remoto
  quando o path comeca por `/api/`. Com um URL absoluto nao desvia, e o
  resultado era:
  ```
  http://127.0.0.1:5197https://meida.fadehost.app/api/health   -> Invalid URL
  ```
  O pedido falhava sempre, o gate repetia de 4 em 4 segundos, e o ecra nunca
  saia. Confirmado: `new URL()` do URL antigo da `Invalid URL`; o novo da
  `https://meida.fadehost.app/api/health` e' valido e responde 200.
- **Correccao**: `healthDados()` deixa de passar por `get()` e faz `fetch()`
  direto ao URL absoluto. Sem a base para prepor, nao ha como dar a volta.
- **Rede de seguranca (esta e' a parte que importa)**: o `BootScreen` tem um
  **periodo de graca de 3,5 s**. Quem tem o servidor local (ou o
  partilhado acordado) **nao ve o ecra nenhum** — a app aparece logo. So' quem
  esta mesmo a espera e' que o ve, que e' a raza de ser dele. Antes, qualquer
  falha no `healthDados()` deixava a app presa; agora ela aparece na mesma ao
  fim de uns segundos e sao os pedidos de dados que mostram o erro.
- Isto afecta a **app de desktop tambem** (que usa o mesmo `BootScreen`), e nao
  so' a versao web.

### investigated: a imagem de fundo
- Testado a serio, dentro do Electron, com a imagem nas DEFINICOES (nao
  aplicada a mao, porque o `SettingsContext` re-aplica as suas e apaga o que o
  teste acabara de meter — foi esse o erro de dois testes meus seguidos).
- A camada e' `body::before` com `position: fixed; inset: 0` e mede o ecra todo
  (1280x800 numa janela de 1280x800), e **nada a tapa**. O screenshot do
  utilizador, com a imagem aparece so numa faixa e e' cortada, nao se reproduz
  com a app a serio.
- **Fica registado como tao**: nao foi possivel reproduzir aqui, e a app no PC
  de desenvolvimento mostra o fundo por inteiro. A proxima passagem e pela conta
  de quem viu: as Definicoes mostram a pre-visualizao (a imagem esta guardada), e
  o `body::before` esta a ser medido certo. Falta o passo do meio — se o que
  tapa e' `html`/`body` com `background` opaco, e' um elemento especifico.

## 1.5.0

### Corrigido: as novidades da 1.4.9 estavam so' em portugues
- A release **1.4.9 ja foi publicada**; esta e' a mesma mais a versao em ingles
  do changelog (e nada mais mudou).
- O `ChangelogModal.jsx:27` escolhe com
  `t.idioma === "pt" ? entry.items : entry.items_en`. A entrada da 1.4.9 foi
  escrita so' com `items`, portanto **quem tem a app em ingles via o texto em
  portugues** nessa versao.
- Acrescentado o `items_en`. E acrescentada a verificacao que faltava em
  `scripts/testar-i18n.mjs`: as **3 entradas mais recentes** tem de ter as duas
  linguas, e o **numero de itens tem de ser igual** nos dois (um item em portugues
  que fique de fora em ingles aparece a meio da lista, que e' pior do que nao
  aparecer).
- **A regra nao e' "todas as entradas"**: a i18n so' chegou na 1.4.x, e as 72
  entradas antigas (desde a 0.4.0) nao tem `items_en` — o modal cai de volta no
  portugues de proposito (`|| entry?.items`). Traduzir 70 notas antigas nao vale
  o esforço; o que nao pode voltar a acontecer e' uma release nova sair so' em
  portugues.
- Testado por mutacao: removendo o `items_en` da 1.4.9 o teste falha com
  `-> 1.4.9`, e volta a passar com ele la.

### O ecra de arranque: a versao web nao fica mais preta a espera do servidor
- **Sintoma**: ao abrir `meida.onrender.com` com o servidor adormecido, o ecra
  ficava **preto, sem nada**, durante 30-50 s. Era lido como "a app esta
  partida".
- **Causa raiz** (`web/src/main.jsx`): o React so era montado **depois** de
  `loadRuntimeConfig()`, e essa funcao faz `fetch("/runtime-config.json")`. No
  Render esse e' o primeiro pedido e e' o que acorda o servico. Nesse intervalo
  o `#root` esta vazio e so se ve `html { background-color: var(--bg-dark) }`
  = `#070708`, ou seja preto. E o mesmo acontecia a seguir, a espera do
  servidor de **dados** (FadeHost), que hiberna tambem.
- **Esta correccao ja estava na 1.4.8 publicada e nunca chegou ao repositorio.**
  A tag `v1.4.8` aponta para a commit da 1.4.7 e tanto o `package.json` como as
  duas changelogs em `main` paravam na 1.4.7: a release foi feita de um bump
  local que nao foi committado. Como o Render faz deploy do repositorio, o ecra
  nunca chegou a ser publicado. Foi daqui que se tirou o codigo — do bundle
  minificado da release, ja que o fonte nao existe em lado nenhum.
- **O que foi recriado**:
  1. `web/index.html` — ecra **estatico** (`#boot`) que aparece no instante em
     que o HTML chega, sem esperar por um byte de JavaScript. O CSS vai em
     linha de proposito: uma folha de estilos externa seria mais um pedido a
     esperar, que e' precisamente o que se quer tapar. A imagem tambem nao
     entra (um `logo.png` por carregar seria mais um pedido a falhar).
  2. `web/src/components/BootScreen.jsx` — o gate do React: insiste no
     `/api/health` do servidor de dados e vai mudando a mensagem conforme passa
     o tempo (0 s, 6 s, 25 s, 55 s), com contador. Limite de 90 s, para nunca
     ser um ecra preto eterno.
  3. `main.jsx` — remove o `#boot` estatico e envolve a `<App/>` no gate.
  4. `web/src/api/client.js` — `healthDados()`, que pede o health ao servidor
     de dados (e nao ao local, que e' o `health` que ja existia).
  5. `styles.css` e `traducoes.js` (pt/en).
- **Provado com fotografias**, nao com palavras: um servidor local que atrasa 9 s
  em `/runtime-config.json` e `/api/health`, dentro do Electron. Antes dava
  preto; agora o estatico entra logo e depois o gate com mensagem e contador.
- **Um ajuste ao codigo original**: a `.boot-msg` tinha
  `animation: boot-entra .35s ease both`. O `fill-mode: both` deixa o elemento no
  estado inicial (`opacity: 0`) enquanto a animacao nao corre, e um teste com a
  janela escondida provou exatamente isso — mensagem invisivel. Como essa
  mensagem e' o unico feedback que o utilizador tem, ficou sem `both`: sem
  animacao, mostra-se na mesma.
- **Os dois ecras sao diferentes de proposito**: o estatico diz "a app esta a
  arrancar", o do React diz "o servidor de dados esta a acordar" (que demora
  muito mais e precisa de contador). O `main.jsx` tira o primeiro antes de
  montar o segundo, senao ficavam os dois no ecra (e o estatico, com
  `z-index: 9999`, tapava o outro).

### Corrigido: as Definições perdiam-se em silencio
- `settingsStore.get()` fazia `catch { return padroes }`: uma preferencia
  corrompida repunha **tudo** — imagem de fundo, accent, legendas — sem um
  aviso nenhum. O sintoma do utilizador era um ecra preto (sem imagem fica so a
  cor escura) e nenhuma pista de porque. Pior: o `update()` seguinte gravava os
  valores por omissao por cima, selando a perda.
- `settingsStore.set()` nao tinha `try`/`catch` e era chamado **dentro** do
  actualizador do `setSettings`. Se o `localStorage` recusasse (limite de ~5 MB,
  facil de bater com uma imagem grande), a exceccao subia como erro de render
  em vez de "nao guardei" — o utilizador via a mudanca no ecra e achava que
  estava guardada.
- Agora: guarda uma copia em `streamapp_settings_aviso` e escreve na consola; o
  `set()` devolve `false` e as Definicoes mostram o aviso; e quando o estilo de
  fundo e' "Imagem" mas nao ha imagem, aparece a explicacao.

### `npm test` passou a correr inteiro (estava a falhar antes de nada disto)
- **Tres testes com o caminho absoluto do laptop** (`file:///C:/Users/white/
  Documents/Meida/...`) em `testar-estados`, `testar-notificacoes` e
  `testar-tempo`: rebentavam com `ERR_MODULE_NOT_FOUND` **antes de correr uma
  verificacao**. Agora o caminho e' calculado a partir do ficheiro.
- **Tres testes que renderizavam em ingles**: o i18n escolhe pelo
  `navigator.language`, e o do Node e' `en-US`. `testar-comentarios-render` e
  `testar-grafico-mensal` procuravam os textos em portugues e falhavam; o
  `testar-tempo` esperava "59 seg atras" e recebia "59 seg ago". Fixam o
  idioma em `localStorage`.
- **Tres testes de mutacao que acusavam "o codigo mudou" sem o codigo ter
  mudado** (`testar-megaplay`, `testar-pular-intro`, `testar-legendas`): os
  blocos de texto das mutacoes estao escritos com `\n` e os ficheiros estao em
  **CRLF**, por isso `includes` nunca encontrava. Normaliza-se antes de
  procurar. E' um bug de portabilidade que so aparece no Windows — e um teste
  que nunca chega a mutar parece estar a proteger o codigo quando nao protege.

### Notas
- A release 1.4.8 esta publicada mas o seu codigo nunca foi committado (ver
  acima). Por isso a proxima versao e' **1.4.9** e nao 1.4.8: confirmar sempre
  a release mais recente no GitHub antes de bumpar, porque o `package.json`
  mente.

## 1.4.7

A barra de controlos do player passa a ser nossa, a qualidade entra nela, e o
proxy deixa de mentir sobre os 404.

### Barra de controlos própria (`PlayerControls.jsx`)

O `<video>` ficou **sem `controls`** nos dois players próprios (`HlsPlayer` e
`VideoPlayer`). A barra que o browser desenha não é DOM: não tem posição que se
possa ler, e não há CSS nem biblioteca que meta um botão dentro dela — que era
exatamente o problema do botão de legendas, que ficava a chocar com o volume
porque os dois tentavam ocupar o mesmo sítio.

O que a barra nova traz: play/pausa, barra de progresso (arrastar só pinta, o
seek acontece ao largar), tempo, volume com mudo, legendas, qualidade e ecrã
inteiro. Esconde-se quando o vídeo dá e o rato está parado; em pausa fica
sempre visível, senão não havia como carregar no play.

Duas decisões que valem registo:

- **O preenchimento da barra é escrito por um `ref`, não por estado.** O
  `timeupdate` dispara ~4×/s e um render por quarto de segundo redesenharia o
  componente inteiro, popup incluído. O texto do tempo só muda quando muda o
  segundo.
- **O seek dispara o `seeked`** de propósito. Um seek nosso que não passa pelo
  evento deixaria o Watch Party dessincronizado.

Os atalhos de teclado (`usePlayerShortcuts`) não foram afectados: operam sobre o
elemento `<video>`, não dependiam dos controlos.

### A qualidade dentro da barra

Medido antes de mexer, porque a resposta à pergunta "não conseguimos trocar a
qualidade?" precisava de ser medida e não de suposta:

```
25 episódios de 10 séries
  19  → 1 variante só (1080p) — não há o que escolher
   6  → 3 variantes (1080 / 720 / 480) — todos Attack on Titan
   5  → native=false / falhou
```

Confirmado que a troca é real, medindo a resolução **do que é desenhado** e não
o texto do `.m3u8`:

```
pedi 1080p -> 1404x1089
pedi  720p ->  936x726
pedi  480p ->  624x484
```

O botão mostra a resolução que está a dar em vez de um ícone, e o menu só existe
com duas ou mais variantes. O seletor deixou de ser um `<select>` a flutuar por
baixo do vídeo (que se via a dar mal assim que a barra ficou nossa).

As classes do popup passaram de `.sub-cc-*` para `.pc-pop*`: o popup da qualidade
e o das legendas são o mesmo menu, e tê-los com nomes diferentes era pior.

### `proxy.js`: um 404 dizia 200

O ramo das playlists reescrevia o texto mas **não copiava o `upstream.status`**.
Um 404 (ou 403) do fornecedor voltava como **200**, com a página de erro do
MegaPlay — HTML — reescrita "aos bocados" como se fosse uma playlist. O
`hls.js` aceitava aquilo em silêncio e o erro só aparecia muito mais tarde, sem
dizer nada.

Os outros dois ramos (legendas e segmentos) já faziam `res.status(...)`; este era
o único que não. Corrigido, e agora um erro também **não é reescrito**: não há
uma única linha de playlist para reescrever num HTML de erro, só texto a estragar.

`scripts/testar-proxy.mjs` (14 verificações, 3 mutações, todas apanhadas) chama o
`handleProxy` com `req`/`res` falsos mas com um servidor HTTP a sério ao lado —
é o status real que interessa. Ligado ao `npm test`.

### `VideoPlayer` (torrents) com a mesma barra

O `controls` e o `FullscreenButton` de topo saíram; o ecrã inteiro passou para a
barra. O `FullscreenButton` continua em uso no `Player.jsx`, que é o player de
iframe.

---

## 1.4.6

Duas correcões que vieram de um utilizador, e uma promessa que eu tinha feito sem medir.

### Legendas visíveis no MegaPlay nativo

O `HlsPlayer` era montado **dentro** do `<div className="player">` do `Player.jsx`, e esse `.player` tem:

```css
.player { position: relative; aspect-ratio: 16 / 9; overflow: hidden; }
```

É o que faz o iframe ficar na caixa preta. Mas o `HlsPlayer` traz o **seu** `.player` **e os menus por baixo** (legendas, qualidade) — que ficavam **cortados** pelo `overflow: hidden`. Via-se o vídeo e não se via os menus, exatamente o que foi reportado.

O `Player` passou a embrulhar em `.player` **só quando é iframe**; com o nativo pronto, embrulha num `div` simples. Verificado no browser: o pai do `.vplayer` passou de `overflow: hidden` para `visible`, e o menu de legendas aparece com as suas opções (`Desligadas`, `English`, …).

### `{b}` em português hardcoded

`Details.jsx`, no texto de fim de episódio:

```js
b: '"Continua a ver"',   // <- português fixo
```

Com a interface em inglês, o texto de fora traduzia e o de dentro não: *"moves "Continua a ver" to the next episode"*. A chave `"Continua a ver"` **já estava traduzida** no dicionário — faltava passar por `t()`.

### A promessa da qualidade era especulação minha

Eu tinha escrito (na `IDEIAS.md` e no changelog) que o `master.m3u8` trazia variantes 1080p/720p. **Não é verdade, e eu não tinha medido** — foi suposição a partir do formato comum de HLS.

Medido em 5 episódios reais (2026-10-12):

```
#EXT-X-STREAM-INF:BANDWIDTH=1201097,RESOLUTION=1440x1080   <- a variante jogável
#EXT-X-I-FRAME-STREAM-INF:BANDWIDTH=40570,RESOLUTION=480x360  <- NÃO é outra qualidade
```

A segunda entrada é uma faixa de **I-frame**, que o HLS usa para saltar no vídeo rapidamente — não é uma segunda qualidade. O `hls.js` reporta `levels.length === 1`, e o menu esconde-se, o que está certo.

O menu ficou feito (`MANIFEST_PARSED` → `levels` → `<select>`) e **aparece sozinho** se a fonte passar a dar mais variantes. Mas não é trabalho do lado da MEIDA — é a fonte. O changelog e a `IDEIAS.md` foram corrigidos para dizer isto.

## 1.4.5

### Fonte lembrada entre episodios + qualidade do video

- **Fonte escolhida lembra-se**: antes, a `fonteManual` vivia so' na sessao do `Details.jsx` — mudavas de episodio e voltavas ao primeiro provider. Agora guarda-se no `localStorage` (`meida:last-source:<tipo>:<temporada>:<episodio>`), e o `SourceSelector` usa-a como ponto de partida se ainda existir e nao estiver morta pelo health-check.
- **Qualidade (menu pronto, mas invisivel)**: o `HlsPlayer` le as variantes no `MANIFEST_PARSED` e mostra um menu quando ha' mais de uma. **Medido em 5 episodios a 2026-10-12: o `master.m3u8` do MegaPlay traz UMA variante jogavel (1080p) mais um `#EXT-X-I-FRAME-STREAM-INF` (360p, para saltar no video, nao outra qualidade).** O `hls.js` reporta `levels.length === 1` e o menu esconde-se — o que esta certo. A ideia original (em `IDEIAS.md`) dizia "1080p/720p" e era **especulacao, nao medicao**. Para o menu ser util a fonte tem de dar mais variantes; nao e' trabalho do lado da MEIDA. Se um dia der, o menu aparece sozinho.
- **Legendas no MegaPlay nativo — o que estava partido de verdade**: o `HlsPlayer` era montado DENTRO do `<div className="player">` do `Player.jsx`, e esse `.player` tem `aspect-ratio: 16/9` + `overflow: hidden` (e' o que faz o iframe ficar na caixa preta). O `HlsPlayer` traz o seu `.player` E os menus por baixo, que ficavam **cortados**: via-se o video e nao se via os menus. Por isso o `Player` ja so embrulha em `.player` quando e' iframe; com o nativo pronto, embrulha num `div` simples. Verificado no browser: o pai do `.vplayer` passou de `overflow: hidden` para `visible`, e o menu de legendas aparece com as suas opcoes.
- **`{b}` com portugues hardcoded**: em `Details.jsx`, o texto "Guarda no diário e avança o {b} para o próximo episódio" passava `b: '"Continua a ver"'` em portugues fixo. Com a interface em ingles o texto de fora traduzia e o de dentro nao: *"moves "Continua a ver" to the next episode"*. A chave "Continua a ver" **ja estava** traduzida no dicionario — faltava passar por `t()`.
- **O `ErrorBoundary` estava partido desde que o i18n entrou**: usava `this.context.t()` quando o contexto do `I18nContext` e' a propria `t` (nao `{t}`). O `tSeguro()` e' uma funcao que nunca lanca, mesmo sem provider. E o `Header`/`BackButton` saem do boundary (antes, uma queda levava-os com ela — o teu amigo nao tinha botao para voltar atras).
- **`Compare.jsx`**: `const t = displayTitle(...)` tapava o tradutor; `t("A tua nota...")` chamava uma string.
- **`Hero.jsx`**: `const t = e.touches[0]` tapava o tradutor.
- **`testar-i18n.mjs`**: passa a verificar que `t` nao e' tapado por uma declaracao local, com uma regra que nao apanha timers inofensivos (`setTimeout`), mas apanha valores de dados (um titulo, um toque). E o harness das mutacoes passa a incluir o `process.exit` na cauda — antes os sub-testes saiam com 0 mesmo a falhar.
- **`pularIntro.js`**: `intro`/`outro` do MegaPlay (`{start:0,end:0}` quando nao ha' fim) e' filtrado; `Number.isFinite` rejeita texto, `NaN`, `Infinity` e `undefined` numa so' regra; `formatarTempo` e `rotuloNivel` sao puras e testadas.

## 1.4.4

### Saltar a abertura e o fim nos episódios de anime

O `getSources` do MegaPlay devolve `intro: {start, end}` e `outro`, e a 1.4.3
já os trazia até ao frontend — que os deitava fora. O "Autoskip" das Definições
prometia *"funciona nos nossos players"* e, nos episódios de anime, era mentira:
funcionava **só** nos iframes, e porque o `Player` acrescentava
`?autoSkipIntro=` ao URL, que é um parâmetro do *site*, não nosso.

**A forma real, medida em três episódios:**

```
intro: {start: 140, end: 229}      outro: {start: 1376, end: 1447}
intro: {start: 31, end: 111}       outro: {start: 0, end: 0}      <- sem fim
```

`{start: 0, end: 0}` é a armadilha: é o que o site manda quando o episódio **não
tem fim**, e sem o filtro o botão aparecia aos 0 segundos de qualquer episódio.
Quando `native: false` os campos nem vêm — a rota responde `{native: false}` sem
eles.

`web/src/components/pularIntro.js` — a decisão (quando mostrar, para onde saltar,
o que já foi saltado) está toda aqui, **pura e sem React**, para se poder partir
por mutação. Duas regras vieram da medição: uma janela só vale se
`Number.isFinite` nos dois lados e `end - start >= 1`, e o salto é limitado ao fim
do vídeo quando a janela o passa. Com o Autoskip ligado salta sozinho uma vez e
sem botão — as Definições prometem "tenta saltar a intro", não "pergunta".

### O harness de mutações estava a mentir

Duas coisas encontradas ao escrever `scripts/testar-pular-intro.mjs`, e as duas
valem para todos os testes de mutação do projecto:

1. **Código morto, descoberto porque a mutação não era apanhada.** O
   `typeof start !== "number"` era redundante: `Number.isFinite` não converte,
   logo já rejeitava `"140"`, `undefined`, `NaN` e `Infinity`. Tirar o `typeof`
   não mudava nada — por isso a mutação "não era apanhada". O filtro ficou só no
   `isFinite`, e agora a mutação é observável.

2. **O `split` cortava o `process.exit`.** O sub-teste corria, imprimia as
   falhas, e **saiu com código 0 na mesma** — o `apanhou` via `r.status !== 0` e
   era sempre falso. O harness reportava "mutação não apanhada" em casos em que
   o teste a apanhara. Pior: quase levou a "consertar" testes que estavam
   certos. O harness ganhou a cauda com o `process.exit` e imprime a saída do
   sub-teste quando não apanha, para se saber se a mutação não aplicou ou se o
   teste não a viu.

57 verificações, 7 mutações, todas apanhadas. Entrou no `npm test` (24 passos).

## 1.4.3

### MegaPlay nativo: o mesmo site, reproduzido dentro da app

O `getSources` do MegaPlay já devolvia as legendas em claro (`.vtt`) desde
2026-10-04, e o vídeo num campo `enc` cifrado. Este ficheiro dizia que o `enc`
"não dá para reproduzir nativamente sem fazer engenharia reversa". **Era
exagero.**

O `enc` é `AES-CBC` e a chave e o IV estão em **texto simples** no próprio
`megaplay.buzz/lib/newclient.min.js` (`__MegaPlayCfg`, com valores por defeito
que a página não sobrescreve). O texto claro é `{"file":"https://.../master.m3u8"}`.

Medido num episódio real: **339 segmentos** (~24 min) e `.vtt` com **378 blocos**.
Os segmentos aceitam CORS (`*`), por isso o browser pode buscá-los
directamente. Não é contornar DRM — os segmentos aceitam o mesmo `Referer` que o
player usaria.

**O que isto resolve, e o que o `<iframe>` não resolvia:**

| | iframe | nativo |
| --- | --- | --- |
| Legendas | as do site, ligadas à mão | em claro, escolhíveis |
| Watch Party | não sincroniza (cross-origin) | sincroniza |
| "Continua a ver" | não guarda posição | guarda |

**É uma fonte separada, não uma substituição.** Na lista aparece "MegaPlay
(nativo)" ao lado de "MegaPlay (anime)" — quem quer o iframe continua a tê-lo.
Se a chave mudar um dia, o servidor devolve `native: false` e o `Player` cai no
iframe da mesma fonte: a falha é invisível para quem só quer ver o episódio.

`server/src/services/megaplayNativo.js` + `GET /api/anime/megaplay`.
Testes em `scripts/testar-megaplay.mjs` (16 verificações, 3 mutações, **a bater
no site real** — a cifra não dá para testar com um `enc` de mentira).

### Catálogo do Anikoto como fonte extra

`services/anikoto.js`, tabela `anikoto_series` (migração 7). O `embed_url` do
Anikoto é o **próprio MegaPlay pela rota `/stream/s-2/`** — o mesmo site por um
caminho que resolve títulos que a `/ani/` não resolve. Aparece **depois** das
providers normais e nunca os substitui.

O que mudou face ao que a ideia previa: a **API mudou** (`/recent-anime?page=N` e
`/series/{id}`, e a chave passou a ser o `embed_url` de cada episódio), e o
`mal_id`/`ani_id` vêm como **texto** com `""` nos que não têm. Guardar `""` num
INTEGER dá **0**, que é um id válido de outra série — o `idValido()` trata
disso, e há uma mutação a prová-lo.

Rasteio incremental (2 páginas ao arrancar, mais 3 por título desconhecido,
1,4 s entre pedidos; o limite é 60/120 s). **Separar "catálogo conhecido" de
"embeds buscados"** dá ~100 títulos por página com 1 pedido, em vez de pedir
`/series/{id}` a todos.

### Um bug que matava a app ao arrancar

`index.js` fazia `aquecerCatalogo().catch(() => {})` e a função **não devolvia
nada** (faltava o `return`). O servidor morria no `listening` e a app mostrava
"o servidor não arrancou".

**Nenhum dos 23 testes dava por isto, porque nenhum arrancava o servidor.**
É a segunda vez que um teste passa porque o código está certo sem estar a
provar o arranque (a primeira foi o `t` sem import, apanhado pelo `eslint`).

Corrigido, e `scripts/testar-anikoto.mjs` passou a **arrancar o `index.js` de
verdade** (porta livre, base temporária, falha se o processo morrer logo a
seguir). **Verificado por mutação**: reintroduzir o bug é apanhado.

### Traduções (continuação da 1.4.2)

O `Login.jsx` estava praticamente todo por traduzir (`Criar conta`, `Entrar`,
`Utilizador`, `Password`, `Já tens conta?`) e o `Diary.jsx` tinha as seis
etiquetas do formulário. `TextoComMencoes.jsx` usa `t` como variável local para
`setTimeout` (duas vezes), por isso importa o tradutor como `tt`.

`"em baixo": "below"` passou a `"down"`: *below* é posição vertical, *down* é
estado. `x264`, `x265`, `Trailer` e `min` ficam declarados como iguais nos dois
idiomas, com `// i18n:` no código a dizer porquê.

O `IDEIAS.md` foi reorganizado: a secção "Feitas" deixou de ser uma promessa e
passou a existir a sério, com os 17 itens `[x]` movidos de cima e o texto do
*como* e do *porquê* preservado.

## 1.4.2

### O modo P2P (torrents sem Real-Debrid) deixou de esperar pelo ficheiro inteiro

O problema: `addTorrent` esperava pelo evento `ready`, que só dispara com o
ficheiro **completo** em disco. Retomar um episódio, ou vê-lo pela segunda vez,
ficava bloqueado até acabar o download — ou seja, não havia buffering nenhum.
Era o que tornava o modo grátis inutilizável fora de um torrent já em cache.

**Agora resolve nos `metadata`** (`torrentEngine.js`), que chegam em segundos.
O `createReadStream` continua a ir buscar as peças de que precisa enquanto o
resto vai atrás, que e' o buffering que sempre esteve lá — nunca chegou a ser
usado.

`c.add()` também deixa de poder pendurar o pedido para sempre: sem `error`, sem
`metadata`, o que resta era uma barra de progresso parada sem fim. Agora dá `504`
com uma mensagem, e **destrói o torrent** — senão ele fica em `client.torrents`
a tentar e cada reprodução nova espera os mesmos 30 s.

### Priorização das peças (`torrent.critical`)

`webtorrent@2.8.5` expõe `torrent.critical(start, end)`, e `_request(wire, piece,
critical)` usa essa marca para pedir primeiro. **Não estava a ser usado.**

O `hotswap` do WebTorrent, que já lá está, **não** faz isto: ele reatribui uma
peça de um wire lento para um rápido (L1865), não prioriza por posição de
leitura. Por isso a otimização era mesmo nova, e não redundante.

`pecasDaJanela()` é uma **função pura** (`offset`, `tamanho`, `pieceLength`,
`inicio`, `fim` → `[primeiraPeca, ultimaPeca]`), e é isso que a torna testável
sem WebTorrent, sem disco e sem rede.

Três decisões dentro dela:

- **O `offset` conta.** As peças são do *torrent*, não do ficheiro. Num
  pack/batch de anime o episódio não é a primeira coisa; sem o `offset` marcava
  as peças do **episódio errado**.
- **A janela tem de ser limitada a 8 MB.** O browser pede `bytes=0-` (fim
  aberto) para começar, e o `end` nesse caso é o fim do ficheiro. Sem o limite,
  `critical` marcaria o ficheiro inteiro — o mesmo que não marcar nada, porque
  a prioridade é uniforme.
- **`Janela a partir de ONDE, não do início.** Um seek a 3000 MB marca as peças
  à volta dos 3000, não do início.

A rota chama `priorizarPecas(torrent, file, start, end)` nos dois ramos (com e
sem `Range`), e o `getStatus` devolve agora `temMetadados` — é o que distingue
"ninguém tem isto" de "está a descarregar devagar", que se espera de maneiras
completamente diferentes.

### Um buraco de auditoria, e o que ele estava a esconder

Procurando o texto "Debrid indisponível, a tocar via torrent local" — que
estava por traduzir — encontrei a **5.ª vez** que o auditor de textos por
traduzir dizia "limpo" sem estar.

Desta vez eram **texto de uma palavra**. `pareceTexto` descarta o que é uma
palavra só (é indistinguível de um identificador) e `pareceFrase` exige duas.
Ou seja: entre `>` e `<` — onde não há código nenhum, só interface —
**"Apagar", "Entrar", "Utilizador", "Conquistas", "Acabou" nunca foram vistos.**

Somando ao buraco anterior (texto misturado com expressão, 26 textos), são
**~50 botões e etiquetas** que estavam em português com o auditor a passar.

**A regra nova (`pareceTextoDeTag`)** não pode usar o filtro de identificadores
nem exigir duas palavras. O filtro que sobra é de caracteres de JavaScript
(`(){}?&=;|!+*` e `.` seguido de letra), porque o scanner também passa pelo
fecho de uma expressão e lê `) : other ? (` como se fosse texto.

### `scripts/testar-auditor-i18n.mjs`

Passou de 11 verificações / 4 mutações para **16 / 5**. A quinta mutação apaga
`pareceTextoDeTag` do ramo do JSX e o teste tem de apanhar.

Corre o auditor contra ficheiros de teste num `web/src` de mentira, montado na
pasta temporária do sistema — `web/src` nunca é tocado. (Uma corrida anterior
deixou `_mut-*.mjs` em `web/src` e o `eslint` do `build` apanhou-os.)

### Traduções

O `Login.jsx` estava praticamente todo por traduzir (`Criar conta`, `Entrar`,
`Utilizador`, `Password`, `Já tens conta?`), e o `Diary.jsx` tinha as seis
etiquetas do formulário.

`TextoComMencoes.jsx` usa `t` como variável local para `setTimeout` (duas
vezes), por isso importa o tradutor como `tt` — como já se fazia em
`lib/tempo.js`.

`"em baixo": "below"` passou a `"down"`: *below* é posição vertical, *down* é
estado. `x264`, `x265`, `Trailer` e `min` ficam declarados no dicionário como
iguais nos dois idiomas, com `// i18n:` no código a dizer porquê.

### `scripts/testar-grafico-mensal.mjs` partido pela tradução

`GraficoMensal` passou a usar `useT()`, e o teste monta o componente fora do
`main.jsx` — o contexto era `undefined` e o `useT()` rebentava. Envolve agora a
árvore no `I18nProvider`.

### Testes novos no `npm test`

`testar-p2p.mjs` (26 verificações, 4 mutações) e `testar-p2p-metadados.mjs`
(22 verificações, 3 mutações, com um WebTorrent de mentira injectado).

O de metadados encurta `META_TIMEOUT_MS` para 400 ms **só no ensaio** — não é
mutação, é o harness. Em produção o prazo é 30 s.

## 1.4.1

### Novo: botão para descarregar a app, no site

Quem chega pela página web vê agora um botão no cabeçalho que leva à release
do GitHub. **Na app de desktop não aparece** — não faz sentido oferecer a
descarregar a app a quem já a tem instalada.

**A regra está em `web/src/lib/web.js`** (`ehVersaoWeb`), e tem três condições
porque cada uma cobre um caso diferente:

| Onde | Electron? | Host | Vê o botão? |
| --- | --- | --- | --- |
| App de desktop, dados locais | sim | — | não |
| App de desktop, servidor partilhado | sim | — | não |
| `meida.onrender.com` | não | domínio | **sim** |
| `npm run dev` | não | `localhost` | não |

**Por que detetar pelo `hostname` e não pelo `runtime-config.json`:** esse
ficheiro está também em `web/public/`, portanto o `npm run dev` lê-o igual e
passaria a mostrar o botão em desenvolvimento. Detetar pelo hostname não depende
do servidor e dá o mesmo resultado.

Pior: no Electron em modo "remoto", `MEIDA_REMOTE_DATA_BASE` **está**
preenchido (é o processo principal que o mete). Um teste que olhasse para essa
variável mostraria o botão *dentro da app*. É por isso que o teste da
app-em-modo-remoto existe.

**O link é para a página da release**, não para o `.exe`: o nome do ficheiro
leva a versão (`MEIDA-Setup-1.4.0.exe`), por isso um link direto passaria a
apontar para uma versão antiga. A página mostra o instalador *e* as notas.

**O `npm test` ganhou `scripts/testar-web.mjs`** — 19 verificações mais duas
mutações (sem o teste do Electron, e sem o teste do localhost). A regra é uma
função pura que recebe `{ electronAPI, hostname }` em vez de ir buscar o
`window`, que é o que a torna testável sem browser.

### Um erro que os testes não apanharam

O botão apareceu **sempre**, também em `localhost`. A causa:

```js
import { noBrowser as ehWeb } from "../lib/web.js";
// ...
{ehWeb && (...)}      // <-- funcao, sempre verdadeira
```

`ehWeb` é a *função*, não o resultado de a chamar — e uma função é sempre
truthy. O teste passava na mesma, porque testava `noBrowser()` e não o `{ehWeb && }`
do JSX. Só apareceu quando se abriu a página no browser.

É o mesmo bug só visto de outra maneira: **um teste da função não prova nada
sobre o sítio onde a função é chamada.** Por isso o ficheiro agora chama
`ehVersaoWeb()` explicitamente e o comentário ao lado avisa.

## 1.4.0

### Novo: a interface esta' toda em ingles tambem

Antes a app era so' em portugues. Agora ha **dois idiomas**, e muda-se sozinho
conforme o que o navegador pede (`navigator.languages`), com selector nas
**Definicoes > Conteudo** para trocar a mao.

**A traducao e' no cliente, nao no servidor.** O servidor nao sabe o idioma do
pedido, e nao precisa: cada texto vem com a sua propria traducao indexada pela
**frase em portugues**. E' o mesmo principio do resto do interface — a chave e' o
proprio texto em portugues, nao um identificador tipo `nav.home`. Por isso as
**46 mensagens de erro que o servidor devolve** traduzem sem tocar no servidor
e **sem redeploy** do `meida.fadehost.app`.

Tres ficheiros, e porque:

- **`web/src/i18n/traducoes.js`** — o dicionario. **548 chaves** em portugues e
  548 em ingles. A chave e' sempre o texto em portugues.
- **`web/src/i18n/I18nContext.jsx`** — o `t()` dos componentes. `useT()` chama
  o hook normal do React, por isso os componentes re-renderizam quando o
  idioma muda. `<html lang>` tambem muda (leitores de ecra).
- **`web/src/i18n/traduzir.js`** — a funcao **pura**, fora do React. Importada
  pelo `I18nContext` **e** pelo `api/client.js`, para que a mensagem de erro do
  servidor e a do interface traduzam **pelo mesmo codigo**. Ter duas copias
  seria a forma mais facil de elas divergirem em silencio.

**O `t()` aceita elementos React.** Uma frase que ja' tem markup a volta de uma
palavra (`Usa o filtro <b>x</b> na lista`) traduz-se inteira, com o elemento
dentro:

```jsx
{t("Usa o filtro {filtro} na lista de torrents e escolhe um {formato}.", {
  filtro: <b>✓ Reproduz no browser</b>,
  formato: <b>.mp4 / x264</b>,
})}
```

Quando algum valor e' um elemento, `traduzir()` devolve um **array** em vez de
uma string — `String(<b>x</b>)` daria `[object Object]` no ecra.

### Corrigido: `useT()` dentro de um `.map()` (rebentava com varias notificacoes)

O `frase()` do `NotificationBell.jsx` fazia `const t = useT()` e era chamada
dentro de `items.map((n) => ...)`. Isso executa o hook **uma vez por
notificacao**: assim que chegasse uma nova (ou saisse uma), o React contava
mais hooks do que no render anterior e rebentava com *"Rendered more hooks than
during the previous render"*.

O mesmo padrao apareceu em `Comments.jsx` (`whenTitle`) e `Manga.jsx`
(`MultiChips`). Agora o `t` entra como **parametro** — quem tem o hook e' o
componente, e passa-o. Em `Manga.jsx` o `t()` traduz no momento de mostrar
(`{t(o.label)}`), porque o array e' de nivel de modulo e la nao ha hook.

### Corrigido: dois nomes `t` a colidir no mesmo ficheiro

O nome bonito para a traducao e' `t`. O nome bonito para o **titulo** de um
filme tambem era `t`. Em `Library.jsx` e `CompareRating.jsx` o `const t =
displayTitle(...)` dentro do `.map` sombreava o `t = useT()`, e o
`{t("Remover da lista")}` traduzia o proprio titulo: o botao aparecia com o nome
do filme em vez do texto.

O titulo passou a chamar-se `titulo`. O mesmo vale para `lib/tempo.js`, onde o
`t` local e' o timestamp — por isso o `t()` puro e' importado ali como `tt`.

### Corrigido: os generos e as datas apareciam sempre em portugues

- **Generos**: `ROTULO_GENERO` dava o rotulo em portugues e o interface mostrava
  "Acao", "Ficcao Cientifica" com a app em ingles. Agora `rotuloGenero()` passa o
  rotulo pelo dicionario.
- **Datas relativas**: `lib/tempo.js` escrevia "ha 20 min" e usava
  `toLocaleDateString("pt-PT")` fixo. Agora segue o idioma, e a data absoluta sai
  em ingles quando o interface esta' em ingles.
- **Unidades** (`Torrents.jsx`): `"h"`, `"min"`, `"seg"`, `"dia"` — iguais nos
  dois idiomas, por isso ficam como estao (marcado com `// i18n`).

### Corrigido: os labels dos separadores ficavam em portugues

`TABS`, `SORTS`, `sets` e companhia sao **arrays de nivel de modulo**, onde nao
ha `useT()`. Traduzir na definicao dava `t is not defined`; traduzir com o
`t()` puro resolveria o erro mas nao a mudanca de idioma, porque o valor era
calculado uma vez no carregamento do modulo.

A convencao adoptada: o `label` guarda a **chave em portugues** e traduz-se no
momento de mostrar, em `{t(x.label)}`. O auditor sabe que e' uma chave e nao um
texto por traduzir.

### Novo: `scripts/auditar-pt-por-traduzir.cjs` (esta no `npm test`)

Nao ha forma de provar por leitura que **nao** ha texto esquecido — e este
projecto provou isso duas vezes. A primeira auditoria disse "nenhum texto por
traduzir" com **45 textos** por traduzir.

Por isso o auditor varre o `web/src` inteiro e corre em `npm test`. **Falha com
6 mutacoes** que apanham cada tipo de esquecimento: palavra isolada, texto de
JSX partido por varias linhas, atributo `title`, template literal com
expressao, ternario com expressao, e `label` de modulo usado sem `t()`.

Tres coisas que o auditor aprendeu a fazer, cada uma porque falhou:

1. **O limiar de uma palavra, e nao duas.** Com duas, "Novidade", "Nota" e
   "Apagar" passavam — e sao os textos mais faceis de esquecer.
2. **Reconhecer frases sem depender do dicionario.** "Usar URL" e "Criar sala"
   nao tem nenhuma palavra da lista de portugues. No texto de JSX e nos
   atributos de texto, **duas palavras e' interface quase certo**.
3. **Nao se perder no codigo.** Um `import { useEffect } from "react"` fazia o
   scanner ler a aspa de fecho como inicio de uma string que nunca mais fechava
   — e o ficheiro ficava **inteiro** por auditar. `Hero.jsx` tinha "Reproduzir"
   e "Mais info" no ecra em portugues com o auditor a dizer "limpo".

As exclusoes ficam **no codigo**, com `// i18n:` — nao numa lista do script, para
ninguem as "arranjar" sem ver que a traducao ja la esta.

### Corrigido: texto que o proprio extractor nao via

O `extrair-textos.cjs` so' olhava para 4 pastas e so' para texto na mesma linha.
Ficou de fora, e so' apareceu quando se abriu a app no browser: template
literals, ternarios com expressao, texto de JSX partido por varias linhas,
atributos, e ficheiros inteiros na raiz (`App.jsx`) e em pastas que nao eram
abertas (`lib/`, `watchparty/`, `auth/`, `api/`).

O `App.jsx` e' o exemplo mais barato: tres linhas de uma pagina inteira
(`A carregar`, `Filmes`, `Series`).

### Ferramentas de traducao

O trabalho foi feito com scripts, nao a mao, porque eran 330 textos:

- `extrair-textos.cjs`, `extrair-erros-servidor.cjs` — puxam os textos.
- `traduzir-*.cjs`, `gerar-dicionario.cjs` — escrevem o dicionario.
- `acrescentar-uset.cjs`, `corrigir-lint-i18n.cjs` — tratam de imports e de
  falsos positivos do lint.
- `verificar-t-em-codigo.cjs` — confirma que um `t()` nao ficou com a chave
  errada.

**Os testes apanham mais do que se pensava.** O `eslint` (`no-undef`) apanhou
seis `t` usados sem import — que **compilavam sem erro nenhum**, porque o build
nao verifica identificadores. E o `testar-i18n.mjs` apanhou chaves iguais em
portugues e ingles onde deviam ser differentes (`Watch Party`, `DUB`,
`Debrid`).

### Notas

- **O servidor nao mudou.** Zero alteracoes em `server/`: as mensagens
  continuam a vir em portugues e traduzem-se no cliente.
- **A web funciona igual.** O mesmo codigo corre em `meida.onrender.com`; so' a
  deteccao de idioma e' a nova.
- **Os titulos e as sinopses seguem o idioma do catalogo** (TMDB), que ja era a
  configuracao antes — nao se mexeu nisso.

## Por publicar

### Corrigido: dava para nao responder a uma resposta
O botao **"Responder" aparecia nas respostas e nao acontecia nada ao clicar.**
Nao dava erro, nao aparecia formulario nenhum — clicas e nada.

Tinha **duas metades**, uma em cada lado:

- **O store achata o aninhamento.** `addComment` gravava
  `parentId = p.parent_id ?? p.id`: responder a uma resposta pendurava o
  comentario **na raiz**. Era deliberado ("aninhamento a um nivel") e estava
  escrito no codigo.
- **O formulario so' sabia desenhar ao nivel de topo.** Vivia no `comments.map`,
  ao lado do comentario de topo. Mas o `CommentItem` desenha as respostas
  **recursivamente** — por isso o botao aparecia em todos os niveis e nao tinha
  onde abrir. Era esta metade que via a pessoa; a outra era silenciosa.

Agora o aninhamento e' real, sem limite, como o `CodCP_Pai` do projeto antigo
(RAI PAP / ProdSound) — que ja' o fazia a tres niveis e nunca teve o problema.

**Como se lee um fio fundo.** A indentacao para depois do terceiro nivel: cada
nivel comia 14px de margem e um fio de dez respostas deixava o texto numa tira
estreita, pior no telefone. A partir dai, todas as respostas ficam no mesmo recuo
e **cada uma cita quem se esta' a responder** — autor e um pedaco do texto, com
ligacao para o comentario. E' o mesmo truque do `vp-comment-quote` do projeto
antigo.

**Alem disso, a notificacao passou a ir para a pessoa certa.** O aviso de
"respondeu-te" apontava para o comentario de topo, porque era esse o `parent_id`
guardado — ou seja, notificava alguem que nao estava a ser respondido. Agora
aponta para a resposta.

Verificacoes: 50 testes do servidor (2 novos, um deles de um fio de 6 niveis com
os pais conferidos um a um), 16 verificacoes de ligacao da UI e 18 de
renderizacao — estas ultimas renderizam o componente de verdade com
`react-dom/server` e leem o HTML, sem jsdom. Todas as tres foram verificadas com
mutacao: reintroduzir o achatamento, tirar o formulario do `CommentItem`, ou
parar de passar o `parent` na recursao faz cada uma falhar com a mensagem certa.

O limite de seguranca (NIVEL_MAXIMO = 30) tambem foi verificado com um ciclo de
`parent_id` a apontar para si mesmo. **A primeira versao nao o impedia** — a
frase de aviso aparecia mas a recursao continuava, e rebentava com "Maximum call
stack size exceeded". O `!cortado` na guarda do `map` e' o que corta.

### Seguranca: cinco dependencias transitivas actualizadas
No log do deploy do servidor partilhado aparece `npm audit` a dizer **9
vulnerabilidades, uma crítica**. Auditoria feita a 2026-10-09.

**Nao se correu `npm audit fix`, de proposito.** Alem de exigir `--force` para o
`ip`, instalava tambem `utp-native`, `bufferutil` e `utf-8-validate` — modulos
**nativos** (`.node`). Cada `.node` novo no `server/` e' mais um ficheiro que o
empacotamento tem de trocar por arquitectura correcta antes de entrar no pacote, e
foi exactamente assim que os instaladores ARM sairam partidos (ver AGENTS.md). O
`utp-native` ainda nem e' preciso: o aviso dele e' inofensivo e o WebTorrent
funciona por TCP.

Em vez disso, `overrides` em `server/package.json` para as actualizacoes uteis:

| pacote | de | para | aviso |
| --- | --- | --- | --- |
| `proxy-addr` | 2.0.7 | **2.0.8** | **critico** — IP spoofing |
| `express` | 4.22.2 | 4.22.3 | patch (directa) |
| `body-parser` | 1.20.5 | 1.20.8 | DoS com `limit` invalido |
| `qs` | 6.15.2 | 6.16.0 | bypass do limite de arrays |
| `ip-address` | 10.2.0 | 10.7.3 | 7 avisos de SSRF/trust-boundary |

Todas sao JavaScript puro, sem quebras e **sem modulos nativos**. `npm install`
mudou 5 pacotes e **nao adicionou nenhum**.

Duas notas sobre o alcance real, para nao exagerar o que isto resolve:

- **A crítica nao e' exploravel hoje.** O `proxy-addr` so' entra no caminho de IP
  spoofing com `trust proxy` activo, e o servidor **nunca o activa**. Actualizar
  nao e' urgente; e' o patch que a pagina de seguranca pede.
- **O `body-parser` tambem nao e' alcançavel**: o aviso e' sobre um `limit`
  invalido desligar a verificacao de tamanho, e aqui o `limit` e' `'4mb'`
  (fixo no `src/index.js`).

**Fica por resolver** o `ip` (high, SSRF em `isPublic`). A correcao obriga a
`webtorrent@0.7.3`, quando estamos na **2.8.5** — um downgrade com quebras. Nao foi
feito. O `npm audit` continuara a dizer "4 high" por causa disso, e isso e'
esperado.

### Corrigido: a cache do AniList deixava um anime partido para sempre
Reportado a 2026-10-09 em `/details/anime/223`. **Isto e' do servidor, por isso
precisa de push para o servidor partilhado, nao de release** — o 1.3.8 ja foi
publicado. Detalhes no commit `9011f32`.

## 1.3.9

### Novo: pagina de Estatisticas (`/stats`)
Seis figuras (titulos, vistos, para ver, nota mais alta, genero, decada) +
histograma das notas + tempo visto + decada favorita. As ressalvas (o que o
numero nao diz) estao escritas na pagina — e' o mais importante desta release.
Ver detalhes na secao dentro desta versao.

### Novo: o ano dos titulos passa a ser guardado
`setLibraryYear()` (PATCH `/library/year`), com `COALESCE` e `IS NOT`. Os
imports do MAL (`start_season.year`) e Letterboxd (`filmYear`) trazem-no.

### Corrigido: tempo visto nao contava saltos; ano nao se perdia ao marcar visto
`avancoVisto()` com `delta > 120` (TETO_AVANCO). A rota `POST /library` aceita
`year`. Os testes falham com o codigo partido (5 mutacoes confirmadas).

### Melhorado: decada favorita conta a cobertura (`comAno`)
A pagina `/stats` diz quantos titulos entraram (`comAno` vs `titulos`).

### Corrigido: comentarios aninhados respondem ao pai certo (`CodCP_Pai`)
Notificacao para a pessoa certa, citacao `.comment-cita`, limite 30.

### Notas
`statsFor()` numa passagem pela biblioteca + diario. `HistogramaNotas.jsx` e'
SVG a mao, sem biblioteca. `runtime-config.json` nao alterado. Nao publicada
com binarios (fica para depois).

### Testes
70 no servidor (+5 mutacoes: faixa do histograma, salto, `IS NOT`, decada por
dezena, desempate alfabetico). `testar-histograma.mjs` (render do componente).

## 1.3.8

### Novo: "@mencoes" nos comentarios
Como no TikTok e no Instagram: escreve-se `@`, aparece uma lista, escolhe-se com
as setas e o Enter, e o nome fica escrito no texto. Quem e' mencionado leva
notificacao no sino.

**Frontend** (`web/src/lib/mencoes.js`, sem React, testado):
- `mencaoEmCurso(texto, cursor)` — o que a pessoa esta a escrever depois do `@`, e
  onde. E' a regra mais sensible: devolve `null` em quase todos os casos, porque um
  falso positivo mostra a lista no sitio errado. Regras: o `@` tem de estar no
  inicio ou depois de espaco/pontuacao (assim `a@b.com` e `ola@ana` nao contam), so'
  pode haver caracteres de username entre o `@` e o cursor, e um username a
  comecar por ponto nao vale. O `@` sozinho **tem** de abrir a lista — com `+` em
  vez de `*` no teste de caracteres, nao abria, e a pessoa via que estava partido.
- `insereMencao` — escreve `@fulano ` e deixa o cursor depois do espaco.
- `pedacosComMencoes` — divide o corpo em texto e mencoes, para desenhar.
- `porPrioridade` — quem tem ligacao connosco sobe. Normaliza os ids para `Number`
  dos dois lados: com um `Set` de textos e ids numericos, `set.has(2)` e' falso e
  nao subia ninguem — **em silencio, sem erro nenhum**.

`web/src/components/TextoComMencoes.jsx`: a caixa com a lista. Dois cuidados que
custaram:
- o `onBlur` do textarea chega **antes** do `click` da opcao e fechava o menu; por
  isso o clique usa `mousedown` com `preventDefault`, e o `onBlur` tem um
  `setTimeout` de 120 ms.
- o cursor so pode ser posto depois do React escrever o novo valor; antes disso o
  textarea ainda tem o texto antigo e a selecao cai no sitio errado. Fica num
  `requestAnimationFrame`.

`web/src/components/Comments.jsx` usa o componente nos dois sitios (comentario e
resposta) e desenha o corpo com `<CorpoDoComentario>`, que devolve **elementos e
nao HTML** — o texto do utilizador vai tal e qual para a base de dados, por isso
nao ha nada ali que possa injectar marcacao.

**Servidor**:
- `GET /api/users/suggest?q=` devolve a lista de sugestoes ja ordenada (quem tem
  ligacao connosco primeiro) e o campo `linked`, com os ids marcados. Query vazia
  e' valida de proposito: e' o que se pede logo apos o `@`, e `searchUsers("")`
  devolve vazio. A ordenacao e' feita aqui e nao no frontend, porque "quem comeca
  por 'an'" e' assunto deste. Os ids vao em blocos de 400 — o SQLite tem limite de
  parametros e uma lista maior rebentava a query.
- `addComment` extrai os usernames mencionados e notifica cada um, com
  `kind: "mention"`. **Nao houve migracao**: a coluna `kind` e' `TEXT` sem `CHECK`.
  As duas regras da `criarNotificacao` resolvem o resto sem codigo novo — nunca
  notificar-se a si proprio, e nao duplicar (o indice unico e' por
  destinatario+kind+ref, por isso `@fulano @fulano` no mesmo comentario avisa uma
  vez so).
- `NotificationBell` sabe escrever a frase: "fulano chamou-te num comentario".
  Distinta do "respondeu" de proposito, porque a mencao pode ser num comentario
  que nao responde a nada da pessoa.

### Duas implementacoes das mesmas regras, de proposito
`mencaoEmCurso` (web) trabalha sobre o cursor; `usernamesMencionados` (servidor)
sobre o texto todo. Nao se podiam fundir: o `server/` e' um pacote separado e no
pacote instalado **nao existe `resources/web/src`**, portanto o `store.js` nao
conseguia importar do `web/` — o import rebentava a app instalada.

Tendo de ser duas, a divergencia e' o perigo: se o servidor tratasse `a@b.com` como
mencao e o frontend nao, aparecia uma notificacao a partir de um `@` que a
interface nunca mostrou. A seccao 7 do `testar-mencoes.mjs` compara as duas nas
frases que costumam dar problemas e fixa tambem a **diferenca conhecida** do ponto
final (o servidor corta, o frontend filtra por "ana." e a lista fica vazia — nao e'
bug, mas fica escrito para se saber porque).

### Testes
- `scripts/testar-mencoes.mjs`, 61 verificacoes, ligado ao `npm test` (130 -> 191).
- `scripts/testar-mencoes-fumo.mjs`, 19 verificacoes, precisa de servidor a correr
  (`npm run test:mencoes:fumo`). Prova que a rota responde, que quem se segue sobe,
  e as tres regras: notifica, nao notifica a si proprio, nao duplica.
- O verificador de mutacao (`/tmp`) confirma que o teste falha com o codigo
  partido: `@` sozinho a nao abrir, ponto final a ser parte do nome, email a contar
  como mencao, ligacoes a nao subir. **Primeiro corrigiu-se o verificador** para
  abortar quando o teste ja falha em codigo bom — a primeira versao dava "o teste
  apanha o bug" sobre um teste que ja estava roto.

### Verificado no browser
Escrever `@` abre a lista (8 sugestoes); `@an` filtra so os Ana; seta + Enter
insere `@ana30phat ` com o cursor no sitio certo; o comentario publicado mostra a
mencao como link para `/u/ana2zrbz1`; `a@b.com` **nao** vira link; o sino mostra
"bentoumo4g8 chamou-te num comentario" com **uma** notificacao apesar de duas
mencoes.

### Nos dois servidores, ja verificado
`/api/comments`, `/api/auth` e `/api/users` **nao** estao em `LOCAL_API_PREFIXES`,
por isso vao para o servidor partilhado — que e' o caminho que interessa.

Este texto estava escrito antes do push, com a ideia de que a funcionalidade ia dar
404 ate o servidor fazer deploy. **Nao foi preciso**: o deploy foi automatico e
rapido, e antes de publicar a 1.3.8 ja se confirmou contra o servidor a correr.

`testar-mencoes-producao.mjs` (15 verificacoes, so' contra o servidor partilhado)
prova o ciclo completo em producao: registar duas contas, `/api/users/suggest`
responde e filtra, quem se segue sobe com a marca `linked`, um `@fulano` gera uma
notificacao e aponta para o comentario certo, tres `@fulano` num comentario dao
uma so, e `a@b.com` nao gera nada.

As contas que o teste cria ficam no servidor (`tan...` e `tbento...`, com sufixo
aleatorio). Nao ha rota de apagar conta, por isso ficam la.

## 1.3.7

### Corrigido: a app nao abria nenhum titulo depois da 1.3.6
Reportado a 2026-10-08 por um utilizador no ARM. **Foi um erro meu na 1.3.6, e
affectou toda a gente que a instalou** — nao era especifico do ARM.

Sintoma: a app abre, o login funciona, a pagina inicial carrega — e ao tocar num
anime, serie ou filme aparece

```
Algo correu mal
Ocorreu um erro ao mostrar esta pagina. Recarrega para tentar de novo.
```

que e' o `web/src/components/ErrorBoundary.jsx`. Pior: como o reinicio limpava,
dava a impressao de que era preciso reiniciar depois de atualizar.

Causa, no console do browser:

```
ReferenceError: Cannot access 'active' before initialization
    at Details (.../pages/Details.jsx:108:55)
```

O bloco do Discord introduzido na 1.3.6 ficou **antes** da seccao "Fontes / player"
do `Details.jsx`, onde vive o `const [active, setActive] = useState(null)`, e metia
`active` no array de dependencias de dois `useEffect`. O React avalia esse array **no
sitio da chamada**, ainda dentro do corpo do componente, e da' em cima da declaracao.

**E' o mesmo bug da v1.1.1** (que partiu os `embeds`), pela mesma confusao. Nem o
lint nem o `npm run build` o apanham: o Vite compila isto sem dizer nada. So se
descobre abrindo a app — que e' o que devia ter feito antes de publicar.

A regra que faltava na cabeca: um **array de dependencias** so' pode citar `const` ja
declaradas acima. O **corpo** do efeito pode usar o que quiser, porque so' corre
depois do render (por isso o `reportPos`, que usa refs no corpo, pode estar em
qualquer sitio).

- `web/src/pages/Details.jsx`: o bloco do Discord e o `reportPos` foram para depois
  das declaracoes das fontes.
- `scripts/testar-ganchos-deps.mjs` (novo, ligado ao `npm test`): procura
  dependencias citadas antes de serem declaradas, em todos os `.jsx`, **respeitando
  as fronteiras entre componentes**. Confirma-se que falha com o codigo partido
  (apanha os dois pontos) e passa com o corrigido.
  - Sem o cuidado das fronteiras o teste dava 7 falsos positivos (`Manga.jsx` e
    `UserProfile.jsx` declaram nomes em componentes diferentes). Um teste com falsos
    positivos e' pior do que nenhum: ninguem confia nele e deixa de ser corrido.

### Corrigido: o atalho do menu Iniciar apontava para a pasta de compilacao
No mesmo PC, o `MEIDA.lnk` do menu Iniciar apontava para
`Documents/Meida/release/win-arm64-unpacked/MEIDA.exe` — a pasta que o
`electron-builder` apaga e refaz a cada compilacao. O atalho ficava a apontar para
nada e o WindowsEDIA que o shortcut estava corrompido, a oferecer "Reparar" (que,
com `NoRepair = 1` no registo, nao faz nada).

Consequencia pratica: quem o usava estava a correr a **build de desenvolvimento**,
nao a app instalada — o que e' tambem porque o crash da 1.3.6 aparecia mesmo depois
de "instalar". A 1.3.7 recria o atalho no sitio certo.

### Corrigido: a instalacao em Windows ARM deixava a app sem executavel
Reportado a 2026-10-08. Este bug **e' anterior a 1.3.6** — o instalador da 1.3.5
falha exactamente igual — e so' afecta o ARM. O x64 estava sempre bem.

Sintoma: o instalador acaba com **codigo 0**, escreve o registo, cria o
desinstalador e os atalhos — e o `MEIDA.exe` **nao existe**. A app nao arranca, e
quem installou fica sem atalho no ambiente de trabalho.

Comparando `release/win-arm64-unpacked` (2740 ficheiros) com o instalado (2733),
faltavam **7, todos no topo, todos `.exe`/`.dll`**: `MEIDA.exe`, `ffmpeg.dll`,
`vulkan-1.dll`, `d3dcompiler_47.dll`, `dxcompiler.dll`, `dxil.dll`,
`vk_swiftshader.dll`. Os `.pak`/`.dat`/`.bin` estavam todos la.

**A causa: o `app-arm64.7z` embutido no instalador esta truncado.** Com
`7z t` nos dois arquivos do mesmo instalador:

```
app-arm64.7z  ->  ERROR: Unsupported Method : vk_swiftshader.dll
                   Sub items Errors: 7
app-64.7z     ->  Everything is Ok   (2740 ficheiros, 620 pastas)
```

As entradas corrompidas sao as **ultimas** do arquivo, e o `MEIDA.exe` (227 MB) esta
nessa cauda. Isto explica porque `Nsis7z::Extract` **e** `nsisunz::Unzip` falham
(o problema e' o arquivo, nao o metodo de extracao) e porque `useZip: true` e'
**pior** — aborta com codigo 2 e nao instala nada.

Descartado: espaco em disco (694 GB livres), antivirus (zero deteccoes),
permissao de escrita (copiar o `MEIDA.exe` a mao para a mesma pasta funciona),
binarios de arquitectura errada (o `MEIDA.exe` do pacote e' ARM64 a serio).

**Correcao: `--x64` sem `--arm64`.** O Windows ARM corre x64 emulado, e o
`extractAppPackage.nsh` escolhe o pacote "64" em ARM quando `APP_ARM64` nao esta
definido. Troca-se ARM nativo (que nao funcionava) por x64 emulado (que
funciona). Para recuperar o ARM nativo, compilar num PC x86 — o `7za` do
electron-builder e' x86 24.09 e corre emulado aqui; o `app-64.7z` feito nesta
maquina sai perfeito, por isso o problema e' do caminho arm64 sob emulacao.

Verificado de ponta a ponta: codigo 0, 2741/2740 ficheiros (0 em falta, 0
tamanhos errados), `MEIDA.exe` = 0x8664, atalhos do menu Iniciar e do desktop a
apontar para a pasta de instalacao, e a app arrancada com `/` e `/api/health` a 200.

`app:pack`, `app:pack:zip` e `app:publish` ficaram so' com `--x64`.

### Corrigido: o log do instalador
`build.nsis.logging` esta agora `true`. Sem isso o instalador nao deixa rasto do
que fez, e um ficheiro que falha a extrair e' silencioso (ver "Instalador" abaixo).

## 1.3.6

### Corrigido: a presenca no Discord conta o tempo com o video parado
Reportado a 2026-10-08.

O sintoma: o Discord dizia que estavas "a ver" desde o momento em que escolhias
um servidor de video, antes sequer de carregares no play. E o contador nunca
parava — pausar continuava a contar. So' saires do episodio limpava.

Duas causas, no mesmo sítio.

**1. A presenca aparecia ao escolher a fonte.** O `Details.jsx` tinha um efeito
que chamava `showPresence` sem `position` assim que `active` (a fonte escolhida)
mudava. Ia ao Discord a dizer "a ver" sem nada estar a dar. O comentario no
codigo justificava ("nos providers com iframe nao da para saber se estao a
tocar"), mas isso so justifica mostrar o TITULO — nao mostrar como se estivesse
a ver. O efeito foi removido.

**2. O tempo nunca parava.** O `discord-presence.cjs` mandava
`timestamps: { start }` fixo ao escolher a fonte e nunca mais tocava. O Discord
conta "12 min a ver" desde esse instante porque era a unica informacao que
tinha. Sem `paused` nao ha como dizer-lhe que parou.

### Tres estados, em vez de "sempre a ver"
A primeira correcao (deste e do commit anterior) tratou "sem progresso" como
"em pausa", com `timestamps.paused`. Isso estragou o caso dos players em iframe:
nele o progresso **nunca** chega, nem com o video a dar, e portanto ficavam
todos marcados como "Pausado" para sempre — pior do que o defeito original, que
ao menos tinha o contador a verdade.

A distincao que faltava e' entre "parou" e "nunca soube":

| estado | quando | o que vai para o Discord |
| --- | --- | --- |
| `a-ver` | o progresso chega (players nossos) | `timestamps.start`, contador a correr |
| `pausa` | o progresso chegou e parou | `timestamps.start` + `timestamps.paused` (congela, escreve "Pausado") |
| `sem-dados` | nunca chegou progresso (iframes) | **sem `timestamps` nenhum** |

Em `sem-dados` o Discord mostra o titulo, nao conta tempo e nao diz "Pausado".
Nos tres casos o titulo aparece — o que muda e' so se o Discord pode afirmar
alguma coisa. Nos iframes nao sabemos se da', e afirmar seria mentira.

O que separa "parou" de "nunca soube" e' o `viuProgressoRef` do `Details.jsx`:
uma vez que houve progresso, soubemos que aquele player da' sinal, e uma
ausencia a seguir e' uma pausa. Sem isso, um player nosso que arranca devagar
era acusado de pausa logo a partida.

- `electron/discord-presence.cjs`: `activityPayload()` passou a `buildActivity()`,
  funcao pura e **exportada** — e' a logica que decide os `timestamps` e ja esteve
  errada duas vezes, sem ponto testavel nao dava para apanha-la. `setPresence()`
  passou a receber `estado` (valores invalidos caem em `a-ver`, nunca em
  `pausa` — acusar alguem de ter pausado sem provas seria pior).
- Uma mudanca de estado sai **na hora**, sem esperar o `MIN_UPDATE_MS` de 15 s.
  Sem isso o Discord ainda mostrava o estado anterior durante mais 15 s.
- `electron/main.cjs`: acrescentado `estado` a lista de campos do
  `ipcMain.handle("set-presence")`. **Este handler lista os campos um a um**, nao
  passa o objeto — e o `estado` tinha ficado de fora, o que faria o Discord
  receber sempre a omissão e o defeito voltar **sem erro nenhum em lado nenhum**.
- `web/src/pages/Details.jsx`: `presencaPausada` (booleano) substituido por
  `presencaEstado` ("a-ver" | "pausa" | "sem-dados"). `PRESENCA_PAUSADA_MS` = 10 s,
  entre o intervalo com que o player reporta (uns 5 s) e o minimo do Discord
  (15 s), para a pausa aparecer sem demorar. O efeito que envia o estado nao leva
  `position` — quem a manda e' o `reportPos`, porque o `subLine` so escreve o
  tempo se a posicao existir.
- `web/src/discord.js`: `showPresence` passa `estado` em vez de `paused`.

### Testes
`scripts/testar-presenca-discord.mjs`, 24 verificacoes, ligado ao `npm test`
(104 -> 128). Cobre os tres estados e o que cada um manda, o default de um
estado invalido, o encaminhamento do `estado` pelo IPC, e as guardas do
`Details.jsx`.

**O teste foi verificado com o codigo partido** (mutacao + teste), senao nao
prova nada: tirando o `estado` do IPC, mandando `timestamps` sempre, tirando o
`paused` da pausa, e tirando a guarda do `viuProgressoRef`. As quatro dao falha.
(A primeira tentativa de verificar isto **nao aplicou as mutacoes** — o regex nao
batia com o codigo — e o teste passou verde sobre codigo intacto. Passou a
imprimir `mudou? true/false` antes de cada corrida.)

### Nao verificado
O efeito real no Discord so' se ve na app Electron; no browser a presenca e'
no-op (`window.electronAPI` nao existe). Falta testar na app.

## 1.3.5

### Corrigido: a fonte de video escolhida a mao mudava sozinha
Reportado a 2026-10-08, com South Park.

O sintoma: clicavas no VidLove e, uns segundos depois, aparecia o VidLink sem
teres pedido nada.

Causa: o auto-fallback de 15 s do `Player.jsx` dispara sempre que o `load` do
iframe nao chega a tempo. O VidLink e' o provider logo a seguir ao VidLove na
lista de `server/src/services/providers.js` (ordem: vidapi, moviesapi, vidlove,
vidlink), por isso era esse que ficava com o video. Num player de serie pesada
isto acontece com regularidade.

O selector de fonte punha o VidLove (`setPlayerIndex`), mas nao dizia ao player
que a escolha era da pessoa — o timeout continuava a contar.

- `Details.jsx`: novo estado `fonteManual`, posto a `true` nos dois `onSelect`
  (filme e serie) e passado ao `Player` como `manual`.
- `Player.jsx`: com `manual`, o timeout espera `TIMEOUT_MANUAL_MS` (45 s) em vez
  de 15 s e, em vez de trocar de fonte, so chama `setLoaded(true)` — deixa de
  mostrar "a carregar" e a fonte fica.
- O health-check (`deadIds`) continua a trocar de fonte: uma fonte marcada como
  morta esta mesmo partida, e ai mudar e' o que ajuda. O que deixou de acontecer
  e' a troca por lentidao.
- Titulo novo volta ao automatico (`setFonteManual(false)` no efeito que carrega
  os detalhes). Dentro do mesmo titulo, a escolha mantem-se de episodio a
  episodio.

`scripts/testar-player-fonte.mjs`, 7 verificacoes da decisao do timeout.

### A barra da pesquisa: cinco tentativas, e a que resulta
O problema original (1.3.4): a pilula da barra e' **centrada**
(`left: 50%` + `translateX(-50%)`) com `backdrop-filter: blur(20px)`. Quando o
input crescia de 0 para 180 px a barra recentrava e deslizava 90 px para a
esquerda, e o fundo ia com ela.

Cada tentativa de corrigir criou um defeito diferente, todos medidos:

| tentativa | defeito |
| --- | --- |
| `position: absolute` no input | a barra parava de mexer, mas o input crescia por cima dos links de navegacao |
| `min-width: 400px` no `.search` | barra de 744 px com os links a ocupar 222 px — 484 px de vao morto |
| `background` opaco no input | rectangulo de cor ligeiramente diferente do fundo da pilula |
| `outline` para o foco | desenha-se por FORA da caixa e nao e' recortado pelo `border-radius` da pilula — a linha vermelha saia da barra |

A solucao: **os links e o input trocam de lugar com a mesma largura**. Ao abrir,
o `nav-left` encolhe para `width: 0` (com `overflow: hidden`) e o input cresce
para a esquerda pelos mesmos 222 px — a largura real dos links, medida, nao um
valor inventado. A pilula fica com a mesma largura nos dois estados.

- input transparente e sem borda: e' uma janela dentro da pilula, nao uma caixa
- `caret-color: var(--accent)`: o cursor na cor da app e' o sinal de "podes
  escrever aqui", sem precisar de moldura
- foco desenhado pela propria pilula com `box-shadow: inset 0 0 0 1px` — o
  `inset` fica sempre dentro e nunca transborda

Medido: barra 382 px igual fechada e aberta, nav-left 222 -> 0, input 0 -> 222,
sem sobreposicao.

### Testes
`npm test` de 97 para **104** verificacoes (48 servidor + 14 adblock + 14
autoplay + 22 estados + 17 notificacoes + 44 tempo + 7 fonte de video).

## 1.3.4

### Corrigido: aviso "a carregar" permanente e troca de fonte com o video a dar
Reportado a 2026-10-07, so na app de desktop (nao no browser).

O sintoma eran dois na mesma causa: o aviso `megaplay (anime) a carregar...`
ficava no ecra com o video a reproduzir, e a fonte mudava uns segundos depois de
o episodio arrancar.

Causa: `deadIds` estava nas dependencias do efeito que reinicia o player
(`web/src/components/Player.jsx`). O health-check chega **depois** do video
comecar — no backend local gasta ~2 s a sondar os 10 providers e o
`useProviderHealth` volta a perguntar de 3 em 3 s — e ao passar de `null` para
`Set` disparava:

1. `setReloadKey(k + 1)`: o React deitava fora o iframe e criava outro **com a
   mesma URL**, que vinha do cache. Da' a "fonte a mudar uns segundos depois".
2. `setLoaded(false)`: o aviso "a carregar" reaparecia com o video a dar.
3. O `load` do iframe recriado disparava em milissegundos, as vezes antes de um
   efeito ter tempo de lixar o listener `addEventListener`. Perdia-se o evento,
   `loaded` ficava a `false` para sempre, e aos 15 s o timeout de fallback trocava
   de fonte com o video a reproduzir bem.

Tres mudancas:

- `deadIds` saiu das dependencias do reinicio. Houve agora um efeito separado que
  so sai da fonte actual **se ela estiver mesmo nos mortos** (e nao quando o
  health-check chega).
- O `load` passou para o `onLoad` do React, para o listener estar ligado quando
  o elemento e' criado em vez de depois.
- O timeout passou a guardar o estado em refs e a respeitar `arrancado` (com o
  autoplay desligado nao ha iframe, e contar 15 s trocava a fonte sem a pessoa
  ter carregado em nada).

Verificado no browser durante 40 s, com o health-check a resolver dentro da
janela: zero recreacoes de iframe, zero avisos. A troca de titulo continua a
reiniciar o player.

### Corrigido: "vistos" e "para ver" em branco nas Estatisticas do perfil
Desde a 1.3.2. `ProfileStats.jsx` renderiza `s.vistos` e `s.aVer`, mas
`detalheStats()` nunca os devolvia — so' `statsFrom()` os calcula, e a aba nao o
chama. Passavam a ser `undefined`, que o React renderiza como vazio. O cabecalho
do perfil nao se notava porque usa `statsFrom()`.

Passaram a ser calculados no mesmo ciclo, com o mesmo `estadoDe()`, e por isso
tambem respondem a qualquer filtro.

### Corrigido: filtro da biblioteca nao voltava a pagina 1
`Library.jsx` chamava `setFilter`/`setSort`/`setTypeFilter` sem mexer em `page`.
Estar na pagina 9 e carregar em "Em pausa" saltava para a pagina 9 de uma lista
com 2 — ou seja, para o fim dela. O `safePage` escondia o defeito: limitava a
pagina mas limitava para a ultima.

### Corrigido: a barra da pesquisa mexia o fundo desfocado
`.nav-bar` e' uma pilula **centrada** (`left: 50%` + `translateX(-50%)`) com
`backdrop-filter: blur(20px)`. Quando o input crescia de 0 para 180 px a barra
recentrava e deslizava 90 px para a esquerda, e o fundo ia com ela (medido:
fechada `left=184`, aberta `left=94`, centro fixo em 395).

O input passou a `position: absolute`, a crescer para a **esquerda** por cima dos
links de navegacao. Fora do fluxo, nao contribui para a largura do pai, portanto a
pilula mantem-se constante. Depois: `mexeu: false`, barra e menu de perfil
identicos nos dois estados.

### Novo: paginacao na biblioteca do perfil
`PosterGrid` (que serve a biblioteca e as listas) passou a paginar a 60 por
pagina — o mesmo que a pagina de biblioteca, para o dedo saber onde esta o
"Seguinte". Mudar de perfil ou de lista volta a pagina 1; a pagina nunca passa do
fim. A biblioteca principal ja paginava (60 por pagina); o scroll gigante era o
do perfil.

### Novo: sino de notificacoes
Migracao 5 (`server/src/db/schema.js`), rotas em
`server/src/routes/notifications.js`, store em `server/src/store.js`, sino em
`web/src/components/NotificationBell.jsx`.

Tres eventos: resposta a um comentario, gosto num comentario, e "comecou a
seguir-te". Duas regras que o store garante: nunca notificar a pessoa de si
propria, e nunca duplicar (indice unico em `(user_id, kind, ref_id, actor_id)`).
O `like` so notifica se o like foi mesmo novo (`guard.changes > 0`).

Detalhe importante de montagem: o `requireAuth` esta **em cada rota**, nao com
`router.use(...)`. Um `router.use(requireAuth)` corre para todos os pedidos que
entram no router e, sem token, responde 401 em vez de seguir — e como este router
e' montado em `/api`, isso partia o registo e o login de toda a gente. Apanhado
pelo teste de fumo ponta a ponta.

### Novo: rosto do comentario e datas relativas
- A contagem do like passou a aparecer **sempre**, mesmo a zero. Antes so
  aparecia com `likes > 0`, e com zero ficava um coracao solto sem contexto —
  dai a conclusao de que nao havia likes. O `.on` ganhou contorno alem da cor
  (para se ler sem depender so da cor) e `aria-pressed`.
- `when()` (data absoluta "07 out") deu lugar a `haQuanto()`: "agora mesmo",
  "ha 10 seg", "ha 3 min", "ha 5 h", "ha 2 dias", e data completa depois de uma
  semana. Datas no futuro nao dao negativos (desvio de relogio entre maquinas).
- O campo do momento deixou de ser `<input type="number">` (pedia `125` para
  dizer 2:05) e passou a texto em `m:ss`, aceitando as duas escritas, com
  mensagem de erro e a bloquear o botao. Ganhou um "neste momento" quando o
  player sabe a posicao (nos providers em iframe nao ha, e ai o botao nao
  aparece em vez de aparecer morto).

Novo modulo `web/src/lib/tempo.js` com **44 verificacoes** em
`scripts/testar-tempo.mjs`.

### Melhorado: generos das Estatisticas em portugues
A BD guarda os generos em ingles (vem da TMDB/AniList). `ROTULO_GENERO` traduz
para mostrar e o que nao tiver traducao usavel aparece tal e qual ("Isekai",
"Shounen"). A chave continua a ser o nome original: `"Music"` e `"Música"`
existem os dois na BD e traduzem para a mesma palavra, e chaves repetidas fazem o
React trocar linhas.

### Testes
`npm test` passou de 84 para **97** verificacoes (48 servidor + 14 adblock +
14 autoplay + 22 estados + 17 notificacoes + 44 tempo).

## 1.3.3

### Corrigido: o autoplay desligado nao impedia o MegaPlay de arrancar
Reportado a 2026-10-07, no MegaPlay (o provider de anime principal).

A app ja fazia as duas coisas obvias (ver `Player.jsx`): tirar `autoplay` do
atributo `allow` do iframe, e acrescentar `?autoplay=false&autoPlay=false` ao
URL. Nao chegava, por dois motivos medidos:

**O MegaPlay nao aceita o parametro.** O HTML do player
(`megaplay.buzz/stream/ani/<id>/<ep>/<audio>`) tem:

```js
window.settings = { time: 0, autoPlay: "1", ... }   // fixo, sempre "1"
// o unico parametro lido da query string e' ?time= e ?unix=
```

Ou seja, nao existe parametro que faca o player nao arrancar.

**O `allow` so pode dar permissao, nunca tirar.** E mesmo sem delegacao, o
Chromium autoriza o autoplay quando a origem tem Media Engagement Index — ou
seja, depois de algumas semanas a ver anime com som no mesmo sitio. E' por isso
que o defeito so aparecia no MegaPlay.

Primeira tentativa (mantida): injectar `Permissions-Policy: autoplay=()` nas
respostas de documento, em `electron/autoplay.cjs`. O log de diagnostico
confirmou que o cabecalho **sai mesmo** (`subFrame BLOQUEIA autoplay ->
autoplay=()`) e mesmo assim o video arrancou. Ficou como segunda barreira,
porque e' correcta e vale para outros providers.

A correcao que resolve e' no `Player.jsx`: **com o autoplay desligado, o iframe
so nasce depois de um clique.** Enquanto ele nao existir nao ha video para
arrancar — nao depende do browser, do provider, nem de politica nenhuma.

Cuidados que dao jeito:

- So o **primeiro** carregamento precisa de clique. Depois o auto-fallback de
  15 s volta a trocar de fonte sozinho, como sempre.
- Volta a aparecer em **fonte nova** (episodio seguinte, trocar de audio).
- Se ligares o autoplay, desaparece e o player abre logo como antes.
- O botao e' um `<button>` de verdade (Tab/Enter/Space), com `focus-visible`.

`MEIDA_AUTOPLAY_DEBUG=1` liga o log de diagnostico, como o do adblock.

### Novo: "em pausa" e "abandonado" na biblioteca
Os estados que o MyAnimeList e o AniList tem e que aqui faltavam. Sem eles, os
estatisticos do perfil contavam tudo o que estava na watchlist como "para ver".

**Migracao 4** (`server/src/db/schema.js`): uma coluna `status TEXT`. Uma coluna
em vez de mais duas flags porque os estados sao **mutuamente exclusivos** — com
flags e' possivel ficar "visto E abandonado" ao mesmo tempo, e cada consumidor
tinha de inventar a sua regra para desempatar. `NULL` = usa as flags de sempre,
portanto os titulos existentes nao mudam de estado.

**`estadoDe()`** em `server/src/store.js` e' a unica funcao que decide o estado
final, para nao haver duas regras. A mesma regra esta replicada em
`web/src/components/profileStats.js` — o frontend **nao pode** importar o store
do servidor, porque essa cadeia traz o SQLite e abriria uma base de dados
dentro do browser.

`scripts/testar-estados.mjs` (22 verificacoes, ligado ao `npm test`) passa por
cima das **duas** versoes e compara os 12 casos possiveis de
`status` x `watched` x `watchlist`. Se uma mudar sem a outra, falha. Foi a
divergencia entre as duas que causou o bug original.

UI: dois botoes na ficha (`LibraryControls.jsx`) ao lado do "Watchlist" e do
"Marcar como visto". O abandonado fica **riscado**, como no MyAnimeList. Dois
filtros novos na biblioteca.

Ao atribuir `paused`/`dropped`, a rota **limpa** `watched`/`watchlist` — se nao, o
titulo contava duas vezes (como "em pausa" e como "para ver"), que e' exactamente
o bug do 389. Tirar o `status` nao repoe a watchlist: quem despausa decide de
novo o que quer com o titulo, em vez do app adivinhar.

### Corrigido: o perfil dizia "a ver" quando queria dizer "para ver"
Duas coisas diferentes com o mesmo nome em portugues:

- No **diario**, "A ver" e' o `status: watching`, que so existe depois de
  arrancar um titulo. E' mesmo o presente.
- No **perfil**, `aVer` contava `watchlist && !watched` — a intencao.

Resultado: o perfil dizia 389 "a ver" quando a pessoa via 2. Agora sao dois
numeros separados. "A ver agora" vem do diario e so aparece **no teu proprio
perfil** — o diario de outra pessoa nao e' publico, e mostrar 0 ai seria
mentira.

### Corrigido: o grafico das notas nao dizia nada
As barras de 20 em 20 davam `1 / 3 / 30 / 167 / 104`. Numa escala 0-100 quase
toda a gente nota entre 60 e 100, por isso tres quartos da biblioteca cabia em
duas barras: tres quartos do grafico para dizer que duas barras eram maiores que
as outras.

Substituido por um **espectro** — uma linha 0-100 com as marcas da nota mais
baixa, da mediana e da mais alta. E' a mesma linguagem visual do "Comparar com a
comunidade" que ja existia na ficha (`.lib-rating-track`), por isso nao parece um
grafico colado de fora.

### Corrigido: "Mais vistos" nao mostrava os mais vistos
Ordenava por **nota**, nao por reproducoes — e nao ha contagem de reproducoes em
lado nenhum, por isso o nome era mentira. Passou a "Melhores notas", e so mostra
titulos que tem nota (antes dos cinco podiam ser os cinco primeiros com 100, por
ordem da base de dados).

## 1.3.2

### Corrigido: acabando um episodio de anime, o titulo saia do "continua a ver"
Bug no servidor, em `finishProgress` (`server/src/store.js`):

```js
// antes
const hasNext = e.nextSeason != null && e.nextEpisode != null;
```

Exigia **temporada E episodio**. Mas no anime os episodios sao globais (1..N) e
**nao ha temporada** — o cliente (`nextEpisodePos` em `web/src/pages/Details.jsx`)
manda `nextSeason: null`. Logo `hasNext` era SEMPRE falso para anime: marcava
acabado ao fim de cada episodio e a entrada saia do "continua a ver" em vez de
avancar para o seguinte.

Series e filmes funcionavam sempre (a temporada vem preenchida), que e' porque
isto passou meses sem dar sinal — e porque o teste que existia em
`server/test/store.test.js` so cobria `type: "tv"` com temporada, passando com o
bug. Agora a decisao e' so pelo episodio:

```js
const hasNext = e.nextEpisode != null;
season: hasNext ? e.nextSeason ?? cur.season ?? null : e.season,
```

O `?? cur.season` preserva a temporada quando o proximo episodio vem sem ela (anime).

### Corrigido: as legendas desapareciam em alguns episodios
Consequencia do bug seguinte. Com o `load` do iframe nunca a chegar, o
auto-fallback de 15 s disparava mesmo com o video a reproduzir e trocava de
fonte — e a fonte nova vinha sem legendas. Corrigir o `load` resolveu os dois.

### Corrigido: "a carregar" ficava no ecra com o video a dar
`web/src/components/Player.jsx`. O efeito que regista o listener de `load` tinha
`[active, lista, deadIds, index]` nas dependencias, e nao `reloadKey`. Mas outro
efeito faz `setReloadKey(k + 1)` ao abrir, e o `key` do `<iframe>` obriga o React
a **deitar fora o elemento e criar outro**. O listener ficava ligado ao iframe
que ja tinha ido para o caixote, e `load` nunca chegava.

Consequencias, ambasmeasured em 2026-10-06 no VidCore:
- o aviso "MegaPlay · a carregar..." ficava 15 s no ecra com o video a dar;
- ao fim dos 15 s, o auto-fallback trocava de fonte a meio da reproducao.

Acrescentado `reloadKey` as dependencias. Aproveitei para tirar um `ref` que
estava nos dois elementos ao mesmo tempo (o `div` e o `iframe`): o iframe
ganhava por ordem da anexacao das refs, o que e' fragil.

### Corrigido: o 111Movies deixou de funcionar
`111movies.com` deixou de resolver: o DNS do proprio dominio passou a falhar
(`EAI_AGAIN`, e o PowerShell responde "falha do servidor DNS"). Isto e' pior do
que uma pagina de erro — da erro de **rede**, por isso o health-check via timeout
em vez de dizer "esta morto", e nenhuma url funcionava.

O servidor de video do proprio 111Movies continua de pe em `player.vidlove.cc` e
tem o **mesmo formato de url**. Medido a 2026-10-06 (Fight Club, Inception,
Breaking Bad S1E1):

| url | resposta |
| --- | --- |
| `/embed/movie/{tmdb}` | 200, 69-122 ms |
| `/embed/tv/{tmdb}/{s}/{e}` | 200 |

Comprovado com `readyState: 4` e duracao 2:19:08 no Fight Club (2h19 reais), e
legendas + Chromecast + picture-in-picture. **162 ms** no health-check — terceiro
mais rapido dos 10 providers. O id passou de `111movies` para `vidlove`.

Duas coisas ficaram escritas em `providers.js`: nao arranca sozinho (o `<video>`
so existe depois de carregar no play), e **o stream passa por um dominio de
anuncios** (`a2.<palavra>.cfd/api?d=...`, com a palavra a mudar de sessao), pelo
que `.cfd` nunca pode ser bloqueado por TLD.

### Corrigido: o audio (legendado/dobrado) nao se guardava
`localAudio` em `web/src/pages/Details.jsx` era `useState(null)`: so vivia
enquanto a pagina estivesse aberta. Voltar ao Inicio e clicar outra vez em
"continua a ver" trazia o `sub` das Definicoes, e a barra de audio voltava ao
estado inicial. Como ha animes que so existem dobrados, mudar a definicao global
nao resolvia (e nao devia: o dub e' so desse).

Agora e' guardado **por titulo**, em `localStorage` (`audioTituloStore` em
`web/src/api/client.js`, chave `"<tipo>:<id>"`). Sem entrada = segue as Definicoes.

Os **dois** sitios que escolhem passam pela mesma funcao, `escolherAudio`:
- a barra "Audio deste titulo" — e' a que manda `audio` na URL dos providers, por
  isso o dub nos providers tambem fica guardado;
- os chips Legendado/Dobrado/Todos da lista de torrents, que passou a ter
  `onAudioChange`.

O "Todos" dos torrents e' deliberadamente ignorado por `escolherAudio`: nao
corresponde a nenhum valor de URL de provider, e nao deve desfazer o dub guardado
so porque a pessoa foi ver a lista toda.

Nota: fica em `localStorage`, como as Definicoes, portanto **nao acompanha entre
PCs**. Passar para o servidor e' uma coluna nova na tabela do utilizador.

### Corrigido: anuncios no VidCore
Medido a 2026-10-06 em `vidcore.org/embed/movie/27205`: 171 pedidos, dos quais a
pagina traz **dois scripts no `<head>` sem relacao com video**:
`wwr.giriudog.com` (135 KB de motor de anuncios, com `popunder`, `window.open`,
`beforeunload`) e `clarity.ms` (Microsoft Clarity, que **grava a sessao** — cliques
e scroll — e envia para a Microsoft).

Mais as camadas que se desenham por cima do video (`cdn.holdbitter.com`, que e' o
"play" falso do `/in-page-push/`), e pixels de tracking e de leilao (RTB).
Bloqueados 16 dominios, em `electron/adblock.cjs`.

**A parte delicada:** `downloadhub4u.xyz`, `vidzen.fun`, `vidrack.created.app` e
`vdrk.site` parecem anuncios (`downloadhub`, `vidzen`) e **nao sao** — sao a cadeia
que resolve o stream e as legendas. Bloquea-los dava um player preto sem erro.
Estao em `NEVER_BLOCK` com o motivo escrito, e em `verificar`-land no teste.

### Novo: teste do bloqueador de anuncios
`scripts/testar-adblock.cjs`, ligado ao `npm test`. Confirma os dois sentidos
(18 anuncios bloqueados, 14 urls de video/legendas livres) e falha a build se
alguem mexer na lista. Foi verificado que falha mesmo: com o bloqueio total
forcado, apanha 15 problemas.

`eslint.config.mjs` passou a cobrir `scripts/**/*.cjs` — ate agora os scripts em
CommonJS nao tinham os globais de Node declarados.

### Novo: aba de Estatisticas no perfil
`web/src/components/ProfileStats.jsx` + `detalheStats()` em
`web/src/components/profileStats.js`. Tudo calculado no cliente a partir da
biblioteca que a API ja devolveu — sem pedidos extra.

Conteudo: media e mediana (juntas dizem coisas que uma barra sozinha nao diz),
distribuicao das notas em 5 faixas, generos mais marcados, split por tipo, e os
titulos com nota mais alta.

O que **nao** se mostra, e porquê: ano de estreia, temporada, estudio, duracao e
numero de episodios. Nada disso esta' na tabela `library` (`toApi()` em
`server/src/store.js` so' tem tipo, generos e nota), por isso esses graficos
dariam sempre zero.

A barra cresce contra o **maior** do bloco, nao contra o total: senao a barra
mais alta ocupava a largura toda e as outras sumiam.

### Redesenho do perfil
A capa (o poster esticado) saiu. Deu problema de tres maneiras seguidas: ficava
presa aos 1200px do content num ecra largo, o degradue tapava o nome (o fade
tinha `z-index: 2` e o bloco da identidade nao tinha nenhum), e o avatar a pousar
sobre a capa obrigava a margens negativas.

O que ficou e' fluxo normal, sem posicao absoluta, sem margem negativa, sem
sobreposicao — nao ha largura de ecra onde se desfaca. O `max-width: 1200px` foi
tirado para o cabecalho alinhar com a grelha de cartazes, e o nome passou a 34 px
(maior que os numeros) para o perfil ter hierarquia.

## 1.3.1

### Corrigido: o video comecava sozinho com o autoplay desligado
- `web/src/components/Player.jsx` punha **sempre** `allow="autoplay"` no iframe.
  Isso da ao player do provider permissao para arrancar sozinho, independently
  da definicao nas Definicoes. Agora essa permissao so entra quando o autoplay
  esta ligado.
- O `applyPlaybackPrefs` ja acrescentava `autoplay=false` ao URL, mas poucos
  providers respeitam o parametro quando o iframe tem a permissao — o parametro
  sozinho nao chega.

### Corrigido: o player saltava sozinho de servidor a cada 15 s
Bug com tres partes, todas em `web/src/components/Player.jsx`:

1. **`nextAlive(i)` devolvia a propria fonte que estava a falhar.** O loop
   comecava em `j = i`, logo a fonte partida era logo devolvida como "a
   seguinte". Como o timeout de 15 s usava essa funcao, o auto-fallback nunca
   saia da fonte que falhava e reiniciava a mesma. Passa a comecar em `i + 1` e
   devolve `i` quando nao ha mais nenhuma.
2. **Um provider devolvia um `data:` URL.** O caso reportado foi
   `data:application/pdf;base64,aG1t` — um PDF disfarçado de pagina. O Chromium
   aborta o carregamento, o iframe **nunca dispara `load`**, e por isso o timeout
   de 15 s expirava sempre. Agora a lista e filtrada antes de ser usada
   (`ePlayerValido`): so entram URLs `http(s)`. Um `data:` URL tambem nao pode
   receber `?autoplay=` — isso juntaria lixo a um base64.
3. **O timeout mexia mesmo nao havendo alternativa.** Agora, se a fonte que
   falhou era a ultima, para em vez de ficar a recarregar a mesma.

Acrescentado: quando a fonte muda sozinha, aparece um aviso discreto
("<fonte> nao carregou · a usar <fonte>") em vez da marca mudar sem explicacao.

### Corrigido: o aviso de "a janela ficou em branco" disparava sem ser preciso
O `did-fail-load` do Electron dispara **tanto para a janela principal como para
cada iframe**, e o handler so lia os quatro primeiros argumentos. Portanto um
iframe de provider a falhar era tratado como se a janela inteira tivesse
caido — com a app perfeitamente saudavel (que era o sintoma reportado: o aviso
 aparecia sempre que o video comecava ou se mudava de servidor, e o video
funcionava na mesma apos fechar).

- O quinto argumento (`isMainFrame`, confirmado no `electron.d.ts`) passa a ser
  lido: um iframe que falha so fica registado.
- **`-102` (ERR_CONNECTION_REFUSED) durante o arranque.** O `loadWithRetry` tenta
  ate 80 vezes, e cada tentativa falhada disparava um "a janela ficou em branco"
  a cada 500 ms. Agora o handler sabe quando ainda ha tentativas pendentes
  (`tentativasRestantes`) e so avisa se ja nao ha mais — ou seja, se o servidor
  cair mesmo a serio depois da app ter aberto. O contador e' reposto no
  `did-finish-load`, para que uma queda posterior volte a avisar.
- **O URL saiu da caixa de dialogo.** Um `data:` URL em base64 nao cabe, e o
  utilizador via so um bocado do codigo (foi o "ts" que apareceu no ecrã do
  utilizador). O URL completo fica no registo, com o caminho indicado.

### Verificado

- Regra do `did-fail-load`, com a logica reproduzida: iframe falhado sem dialogo;
  `-102` com tentativas pendentes sem dialogo; `-102` e `-105` sem tentativas
  pendentes com dialogo. Um dialogo, so no ultimo caso.
- `ePlayerValido`: aceita `http(s)`, rejeita `data:`, `javascript:`, vazio e
  `null` — incluindo o `data:application/pdf` do caso reportado.
- `nextAlive`: salta para a seguinte, roda para a anterior quando e' a ultima, e
  devolve o proprio indice quando nao ha nenhuma alternativa.
- `allow` muda conforme a definicao: com autoplay ligado leva `autoplay; ` a
  frente, desligado nao leva.
- ESLint e `npm run build` do frontend limpos.
- O `lint` do repositorio continua nos mesmos 16 erros que ja estavam.

### Notas

- O instalador e' **unico e serve as duas arquitecturas**: `builder-debug.yml`
  tem `x64:`, `arm64:` e `nsis:`, e o `latest.yml` aponta para um so ficheiro
  (`MEIDA-Setup-1.3.1.exe`). O `electron-builder` mete os dois apps no mesmo
  instalador e deixa-o extrair o certo conforme o PC. Por isso o botao
  "Procurar atualizacao" funciona igual em ARM e x86.
- A script de reparacao continua a repor os ficheiros a partir da zip porque o
  instalador do electron-builder ja demonstrou sair com codigo 0 sem extrair
  ficheiros (o bug dos arm64). Para uma atualizacao de rotina o botao chega; a
  linha e' para quando a instalacao esta estragada.

## 1.3.0

### A versao web passa a ver os mesmos dados que a app de desktop

Era a resposta a "os comentarios estao a ser partilhados em todos os
computadores". A arquitectura **ja existia**: `web/src/api/client.js` manda as
rotas de dados para um servidor remoto e so mantem local o video e o catalogo.
O que faltava era dizer ao browser qual e' esse servidor — so a app de Electron
o sabia, por `electron/default-server.txt`.

- **`web/public/runtime-config.json`** ganha
  `VITE_REMOTE_DATA_BASE: "https://meida.fadehost.app"`. O `main.jsx` ja lia
  este valor do ficheiro quando nao ha Electron, por isso e' o sitio certo.
  Antes so havia `VITE_API_BASE`, e a versao web usava a base de dados dela
  propria — contas e comentarios diferentes dos da app de desktop.
- **`server/src/index.js`**: `/runtime-config.json` passa a ser gerado. O
  servidor le o ficheiro de `web/public/` e substitui o `VITE_REMOTE_DATA_BASE`
  pelo valor de `MEIDA_REMOTE_DATA_BASE`, se existir. Assim trocar o servidor de
  dados deixa de obrigar a recompilar o frontend e a redeployar, e a config
  errada nao fica presa na cache do navegador (`Cache-Control: no-store`). A
  variavel sobrescreve **so** o `VITE_REMOTE_DATA_BASE`, nunca o resto, para nao
  se perder o `VITE_API_BASE`.
- **`web/src/main.jsx` (correccao obrigatoria)**: ao meter um
  `VITE_REMOTE_DATA_BASE` no ficheiro, a app de desktop em modo "local" passava a
  mandar contas e comentarios para a nuvem sem ninguem ter pedido — o codigo so
  sobrescrevia o valor quando o modo era "remote", e em "local" o runtime-config
  era aceite. Agora, se o Electron responder e o modo nao for "remote",
  `MEIDA_REMOTE_DATA_BASE` e' posto a `""`.

### O que passa a ser partilhado

Tudo o que `LOCAL_API_PREFIXES` (`web/src/api/client.js`) nao lista:

| Vai para o servidor partilhado | Fica local |
| --- | --- |
| contas e sessao (`/api/auth/login`) | video e legendas (`/api/stream`, `/api/play`, `/api/subtitles`, `/api/proxy`) |
| biblioteca, listas, diario (`/api/library`, `/api/export/json`) | catalogo (`/api/catalog`, `/api/search`, `/api/details`) |
| perfis e ligacoes (`/api/profile/me`, `/api/mal/link`) | torrents (`/api/torrents`, `/api/debrid`) |
| **comentarios** (`/api/comments`) | health |
| MAL / AniList / Letterboxd (`/api/letterboxd/diary`) | watch party (`/api/wp`, para ficar na mesma maquina) |
| watch party state, conquistas | |

### CORS verificado (a peca que estava em duvida)

O `cors()` so e' desligado quando `SERVE_WEB === "1"`, e o FadeHost nao serve a
interface — logo o CORS fica aberto. Medido em `https://meida.fadehost.app`:

```
GET /api/health  (Origin: https://meida.onrender.com)
  -> HTTP 200, Access-Control-Allow-Origin: *
OPTIONS /api/auth/login
  (pre-flight com POST e content-type,authorization)
  -> HTTP 204, Allow-Origin: *, Allow-Headers: content-type,authorization,
     Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
```

Ou seja: o browser consegue autenticar-se no servidor partilhado a partir da
versao web. Sem isto, a mudanca nao funcionaria.

### Testado

- compilacao: o `runtime-config` novo foi para o `web/dist`.
- servidor sem a variavel: `{"VITE_API_BASE":"","VITE_REMOTE_DATA_BASE":"https://meida.fadehost.app"}`.
- servidor com a variavel: `{"VITE_API_BASE":"","VITE_REMOTE_DATA_BASE":"https://outro-servidor.exemplo"}` (a barra final e' removida).
- `Cache-Control: no-store, no-cache, must-revalidate`.
- `/api/health` e `/` continuam a responder, `/` traz `div#root`.
- destino de cada rota reproduzindo a logica do `baseFor()` (ver tabela acima).
- lint: 16 erros antes e 16 depois — os 16 ja la estavam.

### Notas

- **Falta um redesploy no Render** para isto valer na versao web. O Render so
  redesplega depois de um push.
- Quem tinha conta **na versao web** perde o acesso a essa conta: os dados do
  Render deixam de ser lidos. E' preciso criar a conta outra vez (ou migrar com
  `POST /api/admin/seed` no FadeHost, se `ADMIN_TOKEN` estiver definido).
- A base do Render passa a guardar so catalogo e video — mais leve e mais
  previsivel. Em troca, o FadeHost hiberna quando para, e o primeiro pedido
  depois de um tempo parado demora uns segundos a acordar (ja acontecia com a
  app de desktop).
- O `node_modules` deixa de se poder envelhecer: `install:all` passou a usar
  `npm ci`. Ver a seccao da 1.2.9 e o commit `bfd3267`.

## 1.2.9

### Corrigido: o Electron desatualizado no node_modules (build sem dar erro)
- **Sintoma**: nenhuma mudanca no codigo, mas qualquer build feita nesta maquina
  sairia com o Electron errado e a app nao abria (janela preta, `Cannot GET /`).
- **Causa**: depois do pull, o `package.json` passou a pedir `electron 44.5.1`
  (exacto, sem `^`) mas o `node_modules` continuou com **33.4.11**, porque o
  `npm install` nunca tinha corrido com o pin novo. O `electron-builder` nao tem
  `electronVersion` fixo: tira a versao de `node_modules/electron`, por isso
  empacotou 33.4.11 **sem dar qualquer erro** — o log ate escreve
  `electron=33.4.11` como se estivesse tudo bem. Sem `node:sqlite` (que so
  existe no Node 22+, importado em `server/src/db/index.js`) o backend morre no
  `import` e a app mostra `Cannot GET /` em qualquer PC. E' o mesmo modo de
  falha da 1.2.4, por outra via: ali o `package.json` dizia `^44.5.1`; aqui o
  pin estava certo mas o `node_modules` e' que estava velho.
- **Correcao**:
  1. `npm install` na raiz (aumentou o electron para 44.5.1) e
     `node node_modules/electron/install.js` — o `postinstall` tinha sido
     ignorado e `node_modules/electron/dist/` nao existia. Sem isso o modo de
     desenvolvimento (`npm run app:electron`) nem arranca; o empacotamento
     nao é afectado porque o `electron-builder` descarrega o Electron do GitHub.
  2. **`scripts/verificar-electron.cjs`** — novo hook `beforePack`
     (`"beforePack"` no `build` do `package.json`) que compara a versao de
     `node_modules/electron/package.json` com a de `package.json` e **falha a
     build** se forem diferentes. Testado nos dois sentidos: passa com a versao
     certa e, a pedir `33.4.11`, a build morre antes do `packaging`
     (`failedTask=build`). E' a diferenca entre "ninguem ve o erro" e "a build
     para logo".
- **Porque nao basta o `^`:** `electron-updater` e' que instala versoes novas
  para o utilizador; o `^`/`~` nao influencia o empacotamento. O queinfluencia e'
  o que esta instalado em `node_modules` no momento da build — e esse e' agora o
  que o hook verifica.

### Corrigido: o script de verificacao perdia as mensagens que diziam a causa
- `scripts/verificar-x86.ps1` tem 9 chamadas com concatenacao **fora de
  parenteses**, em `OK "texto " + $variavel` e
  `Write-Host "porta " + $Porta + "..."`. Em PowerShell isto **nao concatena**:
  passam-se 3 argumentos ("texto ", "+", valor) e a funcao, que so via o
  primeiro, imprime a frase sem o valor.
- O que se perdia era precisamente o que interessa quando algo falha:
  - `release mais recente no GitHub: ` (sem a versao)
  - `porta  + 5175 + ` (em vez de `porta 5175`)
  - **todas as mensagens de erro**: `nao consegui abrir a zip: `,
    `o pedido de torrents falhou: `, `o catalogo nao respondeu: `,
    `nao consegui ler as releases do GitHub: ` — e `o programa principal e' ` /
    `o programa nativo e' ` sem o tipo, que e' a informacao central do script.
- **Correcao**: parenteses nas 9 chamadas, e as funcoes `OK`/`Mal`/`Duv` passam a
  juntar todas as palavras que lhes sao passadas (`JuntarMensagem`). Se sobrar
  mais de um argumento, avisa — foi o que apanhar a 9.ª ocorrencia, que a
  primeira busca por `Select-String` nao tinha mostrado.

### Corrigido: a verificacao dava falsos erros nos pacotes arm64
- O script comparava o tipo de tudo com `"x64"` fixo. Numa maquina ARM o
  instalador poe a variante ARM64 (e AI que esta certo), e a zip arm64 dava
  "[FALHA] o programa nativo e' ARM64" — a dizer que estava partido algo que
  estava bem.
- Agora ha `$EsteTipo` (o da maquina, para a app instalada) e `$Esperado` (para
  cada pacote: o nome da zip diz `-arm64-win` = ARM64, `-win` = x64), e o
  esperado e' escrito no ecra antes de comparar.
- Tambem deixou de estar a versao "1.2.8" escrita a mao na lista de zips a
  procurar: agora vem do GitHub e, se isso falhar, aceita qualquer
  `MEIDA-*-win.zip` da pasta `release/`.

### Corrigido: o AGENTS.md dizia que a maquina de build era Windows sobre ARM
- **O AGENTS.md estava certo** — falava do **laptop**, que e' Windows sobre ARM
  (`PROCESSOR_ARCHITECTURE = ARM64`, Snapdragon). E' de la que sairam as builds
  1.2.0-1.2.2 so arm64 e o Electron 33.4.11.
- **Este PC de desenvolvimento e x86**, medido em 2026-10-05:
  `PROCESSOR_ARCHITECTURE = AMD64`,
  `PROCESSOR_IDENTIFIER = AMD64 Family 23 Model 96 Stepping 1, AuthenticAMD`,
  "AMD Ryzen 5 4500", Windows 10 Pro. Sao duas maquinas de proposito, e por isso
  e' que se mantem o `--x64 --arm64` em todos os scripts de build: no dia em que
  a build for feita no laptop, sem `--x64` o `electron-builder` compila so
  arm64 e o instalador deixa de instalar em PC x86/x64. Para saber em que
  maquina se esta: `echo $env:PROCESSOR_ARCHITECTURE` (`AMD64` = este PC;
  `ARM64` = o laptop).

### Verificacao da release 1.2.8 (instalador publicado, abertos de facto)
- Descarregado o `MEIDA-Setup-1.2.8.exe` (238 714 457 bytes, igual ao asset) e
  aberto com o 7-Zip. Contem `app-64.7z` **e** `app-arm64.7z`.
- No payload x64: `MEIDA.exe` com cabecalho PE `x64`, versao 1.2.8.0, e
  `node_datachannel.node` com PE `x64` e **sha256 igual ao prebuild oficial**
  (`9C994ED1262F12313694D34F...`, de `scripts/native/`).
- Executado o payload publicado: **Electron 44.5.1, Node 24.21.0, Chrome 152**,
  e `node:sqlite` carrega (`DatabaseSync`, `StatementSync`, `Session`).
  Arranca o servidor, `/api/health` responde, o catalogo responde, e o
  `Cache-Control: no-cache, no-store, must-revalidate` da 1.2.4 esta presente.
- Build local da 1.2.8 (as duas arquitecturas): o hook trocou o nativo no
  arm64 — `node-datachannel/build/Release/node_datachannel.node: x64 -> arm64` —
  que e' o bug original a ser travado a tempo.

### Notas
- O `prune-releases.mjs` devia manter 3 releases mas ficou com 6 (1.2.3 a
  1.2.8): o script saltou provavelmente por o `gh` nao estar autenticado no
  laptop. As releases 1.2.3 e 1.2.4 estao partidas e continuavam para download
  manual.
- `scripts/verificar-x86.ps1` continua **100% ASCII e sem BOM** (verificado byte
  a byte) — o PowerShell le mal um script com BOM.

## 1.2.8

### Os binarios nativos do servidor passam a ser especificos de cada arquitectura

A 1.2.7 impediu que a app morresse quando o binario nativo nao carregava
(`torrentEngine.js` passou a fazer `await import()` com `try`/`catch`). Isso
resolveu a app a nao arrancar, mas deixou os torrents (streaming) a nao
funcionar em PCs x86. Agora o binario correcto e' colocado em cada pacote.

- **Causa de fundo**: o `@electron/rebuild` so reconstroi o modulo nativo do
  projecto principal. O `server/` e' copiado tal e qual pelo `extraResources`,
  por isso o `node_datachannel.node` que veio do `npm install` (compilado na
  maquina de desenvolvimento, um PC **ARM**) foi parar ao pacote x64 sem ser
  tocado. `npmRebuild`, `buildDependenciesFromSource` e `nodeGypRebuild` do
  `electron-builder` nao ajudam: nenhum deles olha para o `server/`.
- **Como foi resolvido** — `scripts/empacotar-nativos.cjs`, registado como
  `afterPack` no `build` do `package.json`:
  - Corre depois de cada pacote estar montado (`release\win-unpacked` e
    `release\win-arm64-unpacked` sao pastas separadas), por isso cada uma recebe
    o binario certo.
  - Copia o binario de `scripts/native/` para dentro de
    `resources/server/node_modules/node-datachannel/build/Release/`.
  - No fim **varre todos os `.node` e `.dll` do `server/node_modules`** e falha a
    build se algum ficar com a arquitectura errada. Os que vivem em
    `prebuilds/<plataforma>-<arquitectura>/` sao ignorados, porque o
    `require-addon` escolhe o certo em runtime (`fs-native-extensions` e' assim
    e' que se resolvia sozinho).
  - Se o binario certo nao estiver em `scripts/native/`, a build falha com a
    mensagem a dizer qual falta.
- **De onde vem os binarios** (`scripts/native/`): prebuilds oficiais do
  `murat-dogan/node-datachannel`, release `v0.32.3`, variante `napi-v8`
  (`node-datachannel-v0.32.3-napi-v8-win32-x64.tar.gz` e
  `...-win32-arm64.tar.gz`). Sao N-API, portanto servem para o Node e para o
  Electron em qualquer versao, e sao os mesmos ficheiros que o
  `prebuild-install` descompacta ao instalar o pacote. Ficam no repositorio
  para a build nao depender da rede. `scripts/native/README.md` explica.
- **Confirmado**: o binario ARM64 do `node_modules` local e' **byte a byte igual**
  ao prebuild oficial `win32-arm64` — ou seja, o caminho certo e' mesmo este.
  Nao ha binarios para `linux`/`darwin` no repositorio porque so publicamos
  Windows.

### Testado a arquitectura x64 (o PC do utilizador que estava avariado)

O problema: a maquina de desenvolvimento e' ARM64, por isso **nao conseguia
carregar** um `.node` x64 para o testar. Resolvido com um Node x64
(`node-v24.21.0-win-x64`), que o Windows sobre ARM corre emulando.

| | com o binario errado (ARM64) | com o binario certo (x64) |
|---|---|---|
| `require('node-datachannel')` | `nao e' uma aplicacao Win32 valida` | carrega, `PeerConnection: function` |
| `import('webtorrent')` + `new WebTorrent()` | falha | carrega, peer id gerado |
| `/api/health` | servidor morre | `{"ok":true,...}` |
| `/api/torrents` | — | HTTP 200, 26 944 bytes |
| `fs-native-extensions` | escolhe `prebuilds/win32-x64` em runtime | idem |

O pacote ARM64 continua a carregar com o Node local (ARM64), como antes.

## 1.2.7

### Corrigido: a app nao arrancava em PCs x86 (todas as versoes desde 1.2.0)
- **Sintoma**: janela preta, e a janela de erro dizia "a app nao conseguiu iniciar
  o servidor interno, codigo 1". Sem log antigo: o backend morria antes do
  primeiro `log.info`.
- **Causa** (encontrada no `logs/arranque-*.log`):
  ```
  Error: node_datachannel.node is not a valid Win32 application
    code: 'ERR_DLOPEN_FAILED'
    at .../webrtc-polyfill/dist/esm/lib/node-datachannel.mjs:9
  ```
  O `webtorrent` -> `webrtc-polyfill` -> `node-datachannel` tem um binario
  **nativo** (`.node`) especifico da arquitectura. Verificado no pacote:
  `release/win-unpacked/.../node_datachannel.node` e
  `release/win-arm64-unpacked/.../node_datachannel.node` estavam **ambos ARM64**
  (`0xAA64`) — no pacote x64 tambem. Num PC x86 normal o `dlopen` falha e o
  backend morre no arranque.
- **Porquê que o `@electron/rebuild` nao resolveu**: ele so reconstroi o modulo
  nativo do **projecto principal**. `server/` e' copiado tal e qual pelo
  `extraResources`, por isso o `.node` que veio do `npm install` (compilado para
  a maquina de desenvolvimento, um PC ARM) foi parar ao pacote x64 sem ser
  tocado.
- **Este bug explica o diagnostico anterior ficar pela metade**: sem log, so se
  sabia que o backend morria, nao porquê. A partir da 1.2.6 ha
  `logs/arranque-*.log`, e foi ai que a causa apareceu.
- **Correcao** (`server/src/services/torrentEngine.js`):
  - O `import WebTorrent from "webtorrent"` passa a `await import(...)` **lazy**,
    dentro de `carregar()`, com `try`/`catch`.
  - Se o binario nao carregar, fica registado o motivo e o servidor **arranca
    na mesma**. So as funcionalidades que dependem do WebTorrent (streaming de
    torrents) ficam indisponiveis nesse PC.
  - `findTorrent`, `listActive`, `removeTorrent` e `getStatus` passam a devolver
    valores vazios quando o cliente nao existe, em vez de rebentar.
  - Listar torrents (`/api/torrents`) continua a funcionar: so o provider e'
    preciso, nao o binario nativo.
- **Testado** com o `.node` substituido por ficheiro invalido (que e' o que o
  Windows ve quando a arquitectura nao bate certo):
  - servidor arranca: `Backend a correr em http://127.0.0.1:5175`
  - `/api/health` -> `{"ok":true,"tmdbConfigured":true}`
  - `/` -> HTTP 200 com `div#root`
  - `/api/catalog` -> HTTP 200, 39 879 bytes
  - `/api/torrents` -> HTTP 200 com a lista (o servidor sobrevive)

### Corrigido: a porta da sessao anterior
- `electron/main.cjs` passa a apagar `%APPDATA%/streamapp/porta.txt` antes de
  arrancar o servidor. Sem isso, se uma sessao anterior ficou noutra porta, a
  app ia procurar o servidor onde ele ja nao estava e falhava ao abrir com um
  erro interno. O script de reparacao tambem o apaga.

## 1.2.6

### Corrigido: a janela ficava preta (a app nao abria)
- **Sintoma**: a app instalava e abria, mas a janela ficava preta. Sem erro, sem
  aviso, sem nada no log. O script de reparacao dizia "instalada e completa" -
  e estava certo, a instalacao estava boa.
- **Causa**: `server/src/index.js` ouve sempre na porta **5175**
  (`config.port`). Se essa porta estiver ocupada, o `app.listen` emitia
  `EADDRINUSE` e o **backend morria no arranque**. Pior: o backend e lancado
  como processo separado com `stdio: "inherit"`, ou seja, a saida dele ia para
  a consola do Electron - **que numa app instalada nao existe**. O erro
  desaparecia no vazio.
- **Porquê "instalada e completa" e mesmo assim preta**: a installacao estava
  correcta; o que falhava era o servidor ao arrancar, e isso acontecia depois.
- **Agravante**: fechar e reabrir depressa. A instancia anterior nao libertava a
  porta a tempo, a nova batia em cima e morria. Sem log novo, porque o backend
  morre **antes** do primeiro `log.info`.
- **Correcao**:
  - `server/src/index.js` tenta `config.port`, e se estiver ocupada passa a
    seguinte ( ate `port + 3`), em vez de morrer. Escreve a porta escolhida em
    `%APPDATA%/streamapp/porta.txt`.
  - `electron/main.cjs` le esse ficheiro (`prodUrl()`) e abre a interface na
    porta certa, esperando por `/api/health` antes de carregar.
  - O backend passa a escrever num ficheiro em vez de `stdio: "inherit"`:
    `%APPDATA%/streamapp/logs/arranque-AAAA-MM-DD.log`.
  - Se o backend morrer, aparece uma janela com o codigo de saida e a pasta do
    log. Antes: preto e calado.
  - `did-fail-load` e `console-message` passam a mostrar/registar o erro da
    pagina. Antes: preto e calado.
  - A app limpa `Cache` + `serviceworkers`/`cachestorage` ao arrancar (nunca
    `localstorage`, `indexdb` nem `cookies`, onde estao os dados do utilizador).
- **Testado**: duas instancias em simultaneo. A segunda escolhe a 5176 e ambas
  respondem a `/api/health` e a `/` com `div#root`.

### Diagnostico que vale a pena reter
Um processo filho com `stdio: "inherit"` **nao tem onde escrever** quando e
lancado por uma app empacotada (nao ha consola). Qualquer erro dele - e
invisivel. Antes de culpar o sistema operativo, perguntar sempre: *onde vai a
saida deste processo?* E, ao mesmo tempo, dar-lhe um ficheiro de log e um
dialogo de erro, para a proxima vez ser obvious.

## 1.2.5

### Corrigido: a app nao abria de todo (1.2.4)
- **Sintoma**: a app arrancava e mostrava `Cannot GET /`. O backend morria de
  imediato ao arrancar, sem log no sitio obvio:
  ```
  Error [ERR_UNKNOWN_BUILTIN_MODULE]: No such built-in module: node:sqlite
  Node.js v20.18.3
  ```
- **Causa**: `server/src/index.js` e `server/src/store.js` usam
  `import { DatabaseSync } from "node:sqlite"`, que so existe a partir do
  **Node 22**. A release **1.2.4** foi empacotada com **Electron 33.4.11**
  (Node 20.18.3) em vez do **Electron 44.5.1** que o `package.json` declara.
  Sem `node:sqlite` o backend nao arranca, e a janela fica sem nada para
  mostrar.
- **Como escorregou**: o `package.json` pedia `^44.5.1` e o `node_modules` tinha
  44.5.1 instalado, por isso nada indicava problema — mas o binario que foi
  para a release era de uma build anterior. **Faltou a verificacao que agora e
  obrigatoria: ler a versao do Electron de dentro do binario empacotado** (ver
  "Como verificar uma build" abaixo).
- **Correcao**: `electron` passou a `"44.5.1"` exacto (`npm i -D --save-exact
  electron@44.5.1`), sem o `^`, para nunca mais saltar de versao sozinho.
  Rebuild com `electron=44.5.1` confirmado no log do empacotamento.
- **Afeta toda a gente que instale a 1.2.4** — em qualquer PC e qualquer
  arquitectura, a app nao servia nada. Quem actualizou para a 1.2.4 deve
  actualizar para esta.

### Corrigido: actualizar a app deixa de exigir conta
- O "Procurar atualizacao" so existia no menu da conta, e esse menu nao aparece
  sem sessao iniciada — quem nao tinha conta ficava sem forma de actualizar a
  app. Passou a estar tambem em **Definis > Avancado > Atualizacoes**, que nao
  pede login. `web/src/pages/Settings.jsx` ganhou a `checkUpdate` (com estado
  de espera e mensagem de resultado); o "Desinstalar" passou a um bloco proprio
  dentro da mesma seccao.

### Login: feedback enquanto espera
- `web/src/pages/Login.jsx`: o botao mostrava `"..."`, o que nao diz nada.
  Passa a mostrar o anel de `LoadingStatus` (o componente que a app ja usava
  noutros sitios) com "A entrar", e o cursor passa a `wait`. O estado `busy`
  ja existia; so faltava mostrar.

### Script de reparacao da instalacao
- `scripts/reparar-instalacao.ps1`:
  - A versao deixa de estar fixa: le a mais recente do `latest.yml`.
  - Detecta o processador por `PROCESSOR_IDENTIFIER`, **nao** por
    `PROCESSOR_ARCHITECTURE` — este diz `AMD64` mesmo num PC ARM, e era
    exactamente esse o engano que escondia o problema das 1.2.0 a 1.2.2.
  - Le o cabecalho PE do `MEIDA.exe` instalado e avisa se for do tipo errado
    para o PC (`Get-TipoExe`).
  - Espaco minimo de 500 para 1000 MB (o instalador tem ~210 MB e precisa de
    espaco tambem para descompactar).
  - Retirado o comentario que atribuia a falha a pasta do ambiente de trabalho:
    **nao era a causa** (a pasta existia). Criar a pasta ficou, e e inofensiva.

### Como verificar uma build (obrigatorio antes de publicar)
Um build pode parecer correcto e levar o Electron errado dentro. Verificar
sempre, nesta ordem:

1. `release/builder-debug.yml` — a unica chave de topo tem de ser `x64:` e
   `arm64:` (nunca so uma).
2. O log do `electron-builder` tem de dizer `electron=<versao de
   package.json>` em todas as linhas `packaging`.
3. `node -e "...readUInt16LE(pe+4)..."` sobre `release/win-unpacked/MEIDA.exe` e
   `release/win-arm64-unpacked/MEIDA.exe` — `0x8664` (x64) e `0xaa64` (ARM64).
4. O `.exe` instalado tem de responder a `-e "console.log(process.versions)"` com
   `ELECTRON_RUN_AS_NODE=1`, e `require('node:sqlite')` tem de funcionar.
5. O `latest.yml` publico tem de bater certo com o `sha512` e o `size` reais do
   instalador — **conferir sempre depois de publicar**, porque o
   `electron-builder` pode gerar o `.yml` antes da assinatura final e deixar o
   hash trocado (aconteceu na 1.2.3).

## 1.2.4

### Corrigido: app abria com o bundle web antigo em cache (changelog velha e "fail to fetch")
- **Sintoma** (PC x64 com instalação limpa da 1.2.3): a janela mostrava a
  changelog só até 1.0.0 e dava "fail to fetch", apesar de o instalador e o
  Windows registarem a 1.2.3.
- **Causa**: a app abre em `loadURL("http://localhost:5175")` e o servidor
  servia o `index.html` sem `Cache-Control`. A **cache HTTP do Chromium**
  (`%APPDATA%\streamapp\Cache`, que **sobrevive à desinstalação NSIS** — a
  desinstalação não apaga `AppData`) devolvia o `index.html` antigo, que
  apontava para o bundle JS antigo (changelog até 1.0.0); quando esse JS antigo
  já não estava na cache, o fetch da app falhava. Não é erro do instalador nem
  da release: **verificado** extraindo `MEIDA-Setup-1.2.3.exe` (7-Zip): contém
  `app-64.7z` e `app-arm64.7z`, e o `web/dist` traz `index-BBTnWU4E.js`
  (changelog até 1.2.3, "Voltar atrás", Discord) — a release está íntegra.
- **Correção** em `server/src/index.js`: o `index.html` passa a ser servido com
  `Cache-Control: no-cache, no-store, must-revalidate` (tanto no `express.static`
  como no fallback SPA). O Chromium revalida sempre, pelo que cada arranque
  obtém o `index.html` atual que referencia o bundle novo. Os assets com hash no
  nome (`index-<hash>.js`/`.css`) continuam cacheáveis — é o comportamento certo.
- **Para quem já está afetado**: fechar a app e apagar `%APPDATA%\streamapp\Cache`
  e `%APPDATA%\streamapp\Code Cache` (ou, mais simples, `Ctrl+Shift+R` dentro da
  app para recarregar ignorando a cache).
- **Nota**: o Service Worker só se regista fora do Electron
  (`web/src/main.jsx`, guard `!window.electronAPI`), portanto na app desktop não
  há interferência de SW — é cache HTTP clássica.
- Testado localmente: `SERVE_WEB=1` devolve `Cache-Control: no-cache, no-store,
  must-revalidate` em `/` e o HTML referencia o bundle novo.

## 1.2.3

### Corrigido: o instalador não instalava em nenhum PC x86/x64 (1.2.0 a 1.2.2)
- **Causa raiz**: a máquina de desenvolvimento é **Windows sobre ARM**
  (Snapdragon; `PROCESSOR_IDENTIFIER = ARMv8 (64-bit) ... Qualcomm`). O
  `electron-builder` foi corrido **sem `--x64`**, portanto empacotou **arm64** —
  confirmado em `release/builder-debug.yml`, cuja única chave de topo era
  `arm64:`. As releases **1.2.0, 1.2.1 e 1.2.2** ficaram com um instalador
  que não instala num PC normal.
- **Como falha, em silêncio** (`extractAppPackage.nsh` do electron-builder):
  `identify_package` só define `$packageArch` se `${RunningX64}` ou
  `${IsNativeARM64}`; num PC x64, `${IsNativeARM64}` é falso e `APP_64`/`APP_32`
  não estão definidos porque só foi empacotado arm64. Logo `$packageArch` fica
  vazio e `compute_files_for_current_arch` **não extrai um único ficheiro**. O
  instalador prossegue: escreve a entrada no registo, deixa o
  `Uninstall MEIDA.exe`, cria os atalhos a apontar para um `MEIDA.exe`
  inexistente (o Windows mostra *"o Windows está a procurar MEIDA.exe"*) e sai
  com **código 0**. Sem evento no CodeIntegrity, sem deteção do Defender.
- **Correção**: `--x64` em `app:pack`, `app:pack:zip` e `app:publish`.
  Verificado por três vias: `builder-debug.yml` com `x64:`, cabeçalho PE do
  `MEIDA.exe` a `0x8664` (AMD64), e tamanho do instalador diferente do
  anterior (113 395 232 bytes, contra 107 284 764 do arm64).
- **Afeta toda a gente em x64**, não só o PC onde foi reportado. Como o
  `prune-releases` mantém 3 releases, as 3 visíveis estavam partidas.
- **Corrige também o diagnóstico anterior**: a hipótese da "corrida entre o
  backend e o instalador" na 1.2.2 era errada. Não havia corrida; o que
  partiu a instalação foi o payload arm64 quando o `electron-updater` actualizou
  de 1.1.x para 1.2.0. A espera pelo backend em 1.2.2 fica (é inofensiva e
  correcta por si), mas não era a causa.

### Diagnóstico: como um instalador "bem-sucedido" não instala nada
- Sintoma: o instalador acaba com código 0, deixa o desinstalador e a entrada no
  Painel de Control, mas a pasta fica com 0,5 MB e sem `MEIDA.exe`.
- O **registo de Aplicações nunca regista ficheiros bloqueados** — quem regista
  é o `Microsoft-Windows-CodeIntegrity/Operational` e o histórico do Defender.
- A primeira coisa a verificar quando o payload não aparece é a
  **arquitectura** (`release/builder-debug.yml`, `PROCESSOR_IDENTIFIER`), antes
  do Defender, do espaço em disco ou da versão do Windows.

### Scripts de diagnóstico (gists, só de leitura, não alteram o PC)
- `scripts/diag-instalacao.ps1` — estado do Windows, build, Controlo de
  Aplicações Inteligentes, AppLocker/WDAC, MOTW.
- `scripts/verificar-instalacao.ps1` — procura a MEIDA nas 9 pastas possíveis
  (incluindo `C:\Program Files\streamapp`, que faltava), lê o Painel de
  Control, o histórico do Defender, os logs do Defender/CodeIntegrity/AppLocker
  filtrados para a MEIDA, e diz o que o Windows fez ao instalador.
- `scripts/reparar-instalacao.ps1` — limpa a instalação partida (pasta, atalhos
  **e a entrada do Painel de Control**, que deixava o instalador novo a tentar
  correr um desinstalador inexistente), descarrega o instalador com verificação
  de tamanho e sha512, e guarda o **código de saída** — que é o número que
  distingue "o instalador fez o que devia" de "desistiu a meio".

### Web
- A versão web está publicada e a funcionar em **`https://meida.onrender.com`**
  (`/api/health` → `{"ok":true,"tmdbConfigured":true}`). É a via para quem tem
  a instalação de desktop bloqueada pelo Windows.
- Retirada a via do VPS/Oracle Cloud (não disponível): apagados
  `deploy/ORACLE-CHECKLIST.md`, `deploy/README.md`, `bootstrap.sh`,
  `deploy.sh`, `meida.service`, `Caddyfile` e `duckdns-update.sh`. Fica o
  `render.yaml` como blueprint para instâncias próprias.

## 1.2.2

### Corrigido: a atualização da app ficava a meio (atalho do Menu Iniciar partido)
- **Causa**: `electron/main.cjs` lançava o backend com
  `spawn(process.execPath, [serverEntry], { env: { ELECTRON_RUN_AS_NODE: "1" } })`,
  ou seja o backend é **outro processo do próprio `MEIDA.exe`**. `stopServer()` só
  fazia `kill()` sem esperar, e `quitAndInstall()` arrancava de seguida — o
  instalador do NSIS tentava substituir `MEIDA.exe` e `resources/` com dois
  processos do mesmo ficheiro vivos. O `.exe` antigo desaparecia, o novo não
  ficava, e o atalho do Menu Iniciar passava a apontar para nada
  (*"este atalho foi alterado ou removido"*).
- **Correção**: `stopServer(waitForExit)` devolve uma Promise e, com
  `waitForExit`, espera pelo evento `exit` (com `SIGKILL` aos 5 s se Resistir).
  O handler de `update-downloaded` faz `await stopServer(true)` antes de
  `quitAndInstall(false, true)`.
- **Nota**: isto resolve a causa de ficheiros trancados. Se num PC específico o
  sintoma se repetir, a hipótese a seguir é o Windows Defender a pôr a app em
  quarentena (instaladores sem assinatura digital + WebTorrent). Para isso ficou
  `scripts/diag-instalacao.ps1`, que reporta onde a app está instalada, para onde
  apuntan os atalhos, deteções do Defender e o que ficou a meio no cache do
  updater.

### Provider de anime novo: MegaPlay (`megaplay.buzz`), agora o principal
- `server/src/services/providers.js`: `ANIME_PROVIDERS` passa a
  `megaplay-anime` → `vidnest-anime`.
  URL: `https://megaplay.buzz/stream/ani/{anilist}/{ep}/{audio}`.
- **Legendas completas e ligadas.** O `/stream/getSources?id={data-id}` devolve
  `tracks[].file` em claro (o `.vtt` do ep 1 do One Piece tem 285 blocos), ao
  contrário do MegaVid removido, cujas legendas só existiam para cópias em
  cache. O JW Player do MegaPlay traz a legenda ligada por omissão; o do VidNest
  nasce com `mode="disabled"`.
- **O mais limpo dos providers de anime medidos**: em 12 s de reprodução, e mesmo
  a clicar (que é o que dispara popunders), só pediu segmentos de vídeo. O único
  pedido de terceiros é `statlytic.net` (estatísticas).
- **Exige header `Referer`** (sem ele devolve "Error - MegaPlay"), mas não valida
  o valor — e um iframe envia sempre. A health-check passou a mandá-lo
  (`refererFor()` em `providerHealth.js`).
- **Só a rota `/ani/`** entra na app. A `/mal/` resolve quase sempre o mesmo
  episódio que a `/ani/` (embora cada uma falhe em títulos que a outra resolve —
  Dandadan só na `/mal/`, Solo Leveling só na `/ani/`), por isso listar as duas
  voltaria a mostrar o mesmo episódio duas vezes: o bug do "MegaVid 1 e 2".
- **Descartados na mesma procura**: `supaplay.fun` (passou a premium),
  `ani.megaplay.su` (página de erro), `ninjasheild.stream` (não responde),
  `myapi-psi-wheat.vercel.app` (AnimePahe, 503), `api.ani.zip` (404).

### Novo: bloqueador de anúncios local (`electron/adblock.cjs`)
- Cancela os pedidos de anúncios na sessão do Electron
  (`session.webRequest.onBeforeRequest`) **antes de saírem para a rede** — o vídeo
  continua a passar, os anúncios nunca chegam a existir. Vale para todos os
  providers, é grátis e não precisa de listas externas.
- 41 domínios: as redes de anúncios mais comuns, mais o que foi **medido** no
  megavid.buzz (Teniacites, Histats), no vidnest.fun (MintAds, bounceExchange,
  bdpcmd, click-catcher do popunder) e no megaplay.buzz (statlytic.net).
- `NEVER_BLOCK` como rede de segurança com os hosts que servem vídeo e legendas
  (CDNs do MegaPlay, `vidnest.fun`, proxy das legendas, `127.0.0.1`). Se o vídeo
  deixar de passar, é aí que se acrescenta o domínio que aparecer no log.
- `MEIDA_ADBLOCK_DEBUG=1` faz log de cada bloqueio; `MEIDA_BLOCK_ALL_ADS=1`
  bloqueia tudo (para testes). Não faz `require("electron")` — recebe a sessão
  como parâmetro, para ser carregável num script Node normal.

### Anime sem fontes quando só há o id do MyAnimeList
- `server/src/routes/sources.js`: a rota `/sources` passou a `async` e resolve o
  id do AniList via `malToAnilist()` quando o catálogo só traz o do MAL. Sem isto,
  um anime com `anilistId: null` ficava **sem fonte nenhuma** (e o novo MegaPlay,
  tal como o VidNest, só aceita id do AniList).

### Melhorado: Definições em abas
- `web/src/pages/Settings.jsx`: as 21 secções deixaram de ser um scroll só. Cada
  `<section>` declara `data-tab="..."` e o CSS esconde as das outras abas
  (`.settings-page[data-active-tab]` em `web/src/styles.css`) — não foi preciso
  mexer no envelope nem na ordem dos blocos. Aba guardada em `localStorage`
  (`meida:settings-tab`), com `aria-selected`/`role="tablist"`.

### Melhorado: marca de "visto" nos cartazes
- `web/src/components/icons.jsx`: novo `CheckIcon` (SVG preenchido, como os
  outros ícones). Substitui o carácter `✓`, que o Windows desenhava com o Segoe
  UI Symbol como um traço fino e torto, e o "olhinho" desenhado à mão no botão
  de acção rápida de `MediaCard.jsx` (agora um tick).

### Housekeeping
- `AGENTS.md` / `IDEIAS.md`: registo do que foi medido nos providers de anime
  (incluindo por que um provider removido em Julho voltou em Outubro, e o que
  ainda não compensa fazer).

## 1.2.1

### Novo: Discord Rich Presence (grátis, local)
- **`electron/discord-presence.cjs`** (novo): escreve directamente no servidor RPC
  local do Discord (`\\?\pipe\discord-ipc-0..9` no Windows, sockets Unix nos
  restantes) para mostrar o que está a ver, como o Stremio e o Crunchyroll.
  **Zero dependências** — implementa o protocolo RPC do Discord à mão (frames
  `[opcode LE32][len LE32][JSON]`, opcodes HANDSHAKE/FRAME/CLOSE/PING/PONG)
  em vez de usar o `discord-rpc` do npm, abandonado desde 2021, ou as
  alternativas recentes, que exigem Node >= 24.13.
  Faz handshake com o `client_id`, responde aos `PING` do Discord (sem isso
  corta a ligação), reenvia a atividade no `READY`, e ao fechar o socket
  (Discord restarted) volta a tentar de minuto a minuto **em silêncio**.
  `MIN_UPDATE_MS = 15000` porque o Discord penaliza updates a mais.
  `clear()` mantém o socket (como o Stremio) para não reconectar a cada episódio;
  só `shutdown()` fecha. `electron/main.cjs` chama-o em `before-quit` para a
  presença não ficar "A ver ..." para sempre.
- **Activity**: `type: 3` (Watching), `details` = título, `state` =
  `S1E2 · 12:34 / 45:00`, `large_image` = URL do cartaz (TMDB/Jikan/MAL),
  `timestamps.start` só reinicia quando muda de título.
- **`electron/main.cjs`**: handlers `set-presence` / `clear-presence`, ambos
  com `isTrustedSender` (o preload também fica exposto à página servida pelo
  servidor remoto, por isso a validação de origem é necessária).
- **`electron/preload.cjs`**: expõe `setPresence` / `clearPresence`.
- **`web/src/discord.js`** (novo): formata a linha `S1E2 · 12:34 / 45:00`,
  resolve o URL do cartaz, e é **no-op silencioso** sem Electron (PWA/web) ou
  com a definição desligada — a presença nunca pode partir a app.
- **`web/src/pages/Details.jsx`: presence quando escolhes uma fonte
  (`active`), progresso ligado ao `reportPos` que já existia (os players
  próprios reportam de 5 em 5 s; os providers com iframe não dizem se estão a
  tocar — o Stremio também não sabe), e `clearPresence()` ao sair da ficha.
- **`web/src/pages/Settings.jsx`**: secção "Discord" com o interruptor
  (definição local em `localStorage`, `discordPresence`, default ligado) e nota
  de que só funciona na app de computador.
- **Custo zero**: sem servidor, sem bot, sem API paga. A app escreve só no
  Named Pipe local do Discord; nada sai do computador. A única coisa que foi
  preciso registar foi a aplicação no Discord Developers (grátis), cujo
  `client_id` ficou em `electron/discord-presence.cjs` (overridable por
  `MEIDA_DISCORD_CLIENT_ID`).

### Corrigido
- **Botões das Definições sem estilo**: "Exportar JSON", "Exportar CSV",
  "Importar" e "Rever agora" usavam `className="btn"`, e **não existe nenhuma
  regra `.btn` no CSS** (a única está dentro de `.error-boundary`) — saíam com o
  aspecto por defeito do browser, contra o resto das Definições. Passam a
  `set-choice`, o mesmo estilo pill usado nas outras acções da página.
- **Cabeçalho dos comentários mostrava "T?E6"**: em `Comments.jsx` a etiqueta era
  `· T${season ?? "?"}E${episode ?? "?"}`, e nos animes (ou antes de a temporada
  estar definida) `season`/`episode` chegam `null` → `T?E6`. O cabeçalho passou
  a ser só "Comentários".
- **Changelog da 1.2.0 reescrito**: tinha texto de developer (SQLite, nota sobre
  o servidor local) em vez de novidades para quem usa a app.

## 1.2.0

Release grande: a app passa a suportar **dados partilhados na nuvem** (vídeo
continua local), sobre a base SQLite e as camadas sociais do commit `5cb3e7f`
(aquele ainda não tinha versão nem changelog — entra agora como 1.2.0).

### Modo "dados na nuvem" (híbrido)
- **Cliente com duas bases** (`web/src/api/client.js`): `LOCAL_API_PREFIXES`
  (catálogo, detalhes, fontes, stream/play, torrents, proxy, Real-Debrid,
  watch-party) fica sempre no servidor **local**; **todas** as outras `/api/*`
  (auth, biblioteca, progresso, listas, social, comentários, MAL/AniList,
  Letterboxd, export, conquistas) vão para o servidor **remoto**. Default
  seguro = remoto (o lado que tem os dados), para uma rota nova não falhar em
  silêncio. `fullUrl()` lê `window.MEIDA_REMOTE_DATA_BASE`/`MEIDA_API_BASE` **em
  tempo de chamada** (o `main.jsx` só os define depois do runtime-config/IPC — a
  leitura no import era um bug latente).
- **`web/src/main.jsx`**: `loadRuntimeConfig()` passou a definir também
  `MEIDA_REMOTE_DATA_BASE` (de `VITE_REMOTE_DATA_BASE` no `runtime-config.json`
  e, no Electron, com prioridade sobre o IPC `get-server-config`).
- **`server/src/config.js`**: novos `host` (`HOST`, default `0.0.0.0`) e
  `remoteDataUrl` (`MEIDA_REMOTE_DATA_URL`).
- **`server/src/index.js`**: o CORS só liga quando `SERVE_WEB !== "1"` (o
  servidor local do Electron fica same-origin e não expõe rotas); `listen` passa
  a usar `config.host`.
- **`server/src/store.js`**: `ensureUserStub(id)` cria a linha mínima em `users`
  (FK de `user_tokens`).
- **`server/src/services/auth.js`**: `localUserFromToken()` + fallback em
  `requireAuth` — o servidor local tem outro `JWT_SECRET`, por isso descodifica
  (sem verificar) o token emitido pelo remoto para as rotas locais
  (Real-Debrid) saberem quem é o utilizador. Só fica ativo com
  `MEIDA_REMOTE_DATA_URL` definido; superfície reduzida por o CORS desligado e o
  `HOST=127.0.0.1` do servidor local.
- **`electron/main.cjs`**: o servidor local **arranca sempre** (é ele que serve o
  UI e o vídeo); em modo nuvem só ganha `MEIDA_REMOTE_DATA_URL`. A janela carrega
  sempre o URL local. `DEFAULT_REMOTE_URL` passa a ler
  `electron/default-server.txt` (embutido no build), com `MEIDA_DEFAULT_SERVER`
  como override para dev — assim uma release nova aponta os amigos para a nuvem
  sem configurarem nada.
- **Limitação conhecida:** o watch-party entre PCs diferentes deixa de funcionar
  (é uma rota local por desenho; as fontes são locais a cada servidor).

### Migrar os dados para o servidor partilhado
- **`POST /api/admin/seed`** (`server/src/routes/admin.js`): semeia a base a
  partir de um `data.json`. Protegido por `ADMIN_TOKEN` (header `x-admin-token`);
  sem token definido **ou** token errado responde `404` (não revela a rota).
  `?force=1` para reimportar por cima (upsert = *merge*).
- **`server/src/db/seed.js`**: a lógica de importação saiu do CLI e passou a uma
  função reutilizável (`seedFromJson`). Passou a importar também
  `follows`/`comments`/`comment_likes` (que só existem em exports recentes), a
  subir os comentários por `id` para respeitar a FK pai→resposta.
- **`server/src/db/export-json.js`** + `npm --prefix server run export:json`:
  exporta a base atual para o formato do `data.json` (inclui tokens, seguir e
  comentários), para enviar ao servidor partilhado sem se registar de novo.
- **`server/src/db/import-json.js`**: ficou um wrapper fino do CLI em torno do
  `seed.js`.

### Deploy
- **`deploy/SERVIDOR-PARTILHADO.md`** (novo): guia do servidor de dados grátis e
  **sem cartão** (FadeHost: `/data` persistente, Node 24, hiberna e acorda).
  Inclui variáveis de ambiente, seed e como publicar com o endereço embutido.
- `deploy/README.md`: aviso de que o guia Oracle pede cartão só para
  verificação; Passo 9 actualizado para o `default-server.txt`.
- `package.json` (raiz e `server/`): `"engines": { "node": ">=24" }` — o
  servidor usa o `node:sqlite`, que precisa de Node 24.
- `server/.env.example`: secções para `HOST`, `ADMIN_TOKEN` e
  `MEIDA_REMOTE_DATA_URL`.

### SQLite + social (vinha do commit `5cb3e7f`, sem versão até agora)
- Base de dados SQLite com migrações numeradas (`server/src/db/schema.js`),
  store reescrito sobre `node:sqlite`, importação do `data.json` antigo.
- **Perfis** (`/u/:username`): avatar, bio, visibilidade, biblioteca/listas
  públicas; **seguir** e listar seguidores/seguindo; página de utilizadores.
- **Comentários** por título **e por episódio**: escrever, responder, apagar
  (thread sobrevive), gosto, e marcação do minuto do vídeo (`at_seconds`).
- **Definições → Servidor**: escolher entre "Este computador" e um servidor
  MEIDA remoto (grava em `userData/desktop-config.json`).

## 1.1.3

### Ecrã de erro mais útil
- **`web/src/components/ErrorBoundary.jsx`**: além do "Recarregar", o ecrã "Algo correu mal" ganhou **"‹ Voltar atrás"** — usa `window.history.back()` quando há histórico, senão `location.assign("/")`.
- **`web/src/styles.css`**: `.error-boundary-actions` (flex, wrap), botão "Voltar" com fundo subtil para se distinguir do "Recarregar" (accent).

### Nota (não é código novo)
- O crash "Algo correu mal" ao abrir títulos (incl. a nova temporada do Slime) era o `ReferenceError: Cannot access 'embeds' before initialization` da v1.1.1, já corrigido na v1.1.2. A 1.1.2 só precisa de reiniciar a app para aplicar.

## 1.1.2

### Corrigido: crash ao abrir a ficha de qualquer título
- **Causa:** `ReferenceError: Cannot access 'embeds' before initialization` ao montar o `Details`. Na v1.1.1, o `useEffect` que restaura o provider do "Continua a ver" ficou **antes** das declarações `const [embeds, ...]` e `wantedSourceRef` — como o corpo e a lista de deps do efeito referenciam essas variáveis, o primeiro render lançava "temporal dead zone" e o `ErrorBoundary` mostrava "Algo correu mal" em **todas** as fichas (série, filme e anime).
- **Fix** (`web/src/pages/Details.jsx`): o `useEffect` de `progressItem`/restauro do provider mudou para depois de `embeds`/`wantedSourceRef`/`activeProviderRef` estarem declarados. Comportamento inalterado (restaura a fonte na 1ª entrada do título, guardado por `restoreProviderDone`).
- **Verificação:** reproduzido em headless (ErrorBoundary atingido para anime 223, 813, 30694, movie 603, tv 1399) → após o fix, `h2: "Se gostaste disto"` (conteúdo real) com build OK.

## 1.1.1

### Anime: sub/dub por título
- **Seletor local "Legendado"/"Dobrado"** (`web/src/pages/Details.jsx`): na ficha de anime, por cima das fontes. Estado local (`localAudio`) que faz override do `settings.animeAudio` **só para esse título** — as Definições ficam intactas. Aplica-se às Fontes em iframe (`audio=dub` na API), ao Torrents (`defaultAudio`) e ao "Sem anúncios" (`AnimeExtract.jsx` agora aceita prop `audio`). O `useEffect` de fontes depende de `animeAudio` para recarregar ao trocar.

### "Continua a ver" restaura a fonte
- **O provider é guardado no progresso** (`server/src/store.js` + `server/src/routes/progress.js`): `startProgress` e `setProgressPosition` aceitam `provider`, exposto em `toApiProgress` como `provider` (entradas antigas devolvem `null` — retrocompatível).
- **Restauro na abertura** (`web/src/pages/Details.jsx`): ao entrar no título, `progressItem` devolve o provider guardado; `wantedSourceRef` + `setActive`/`setPlayerIndex` restauram a fonte (senão `pickDefault` caía no 1º provider vivo). Guardado só na 1ª entrada do título (`restoreProviderDone`) — não volta a impor ao mudar de episódio/áudio a meio da sessão.
- `reportPos`/`progressStart` enviam `activeProviderRef.current` (ref do último provider escolhido, sem reiniciar o timer dos 5 min).

### UI mobile
- **`web/src/styles.css`**: no `@media (max-width:700px)`, `.anime-audio-bar` faz `flex-wrap` e os `.mode-tabs` (áudio + Fontes/Sem anúncios/Torrents) quebram linha com botões esticados a `flex: 1 1 auto` — deixam de ficar todos juntos.

## 1.1.0

### Real-Debrid (streaming instantâneo de torrents)
- **Real-Debrid integrado**: o utilizador cola o token de `real-debrid.com/apitoken` nas Definições (`server/src/routes/debrid.js` + `server/src/services/debrid.js`). O servidor (nunca o browser) chama a API RD: `checkToken`, `instantAvailability` (torrents em cache → streaming imediato ✓), `addMagnet`/`selectFiles`/`torrentInfo`, `createDownload`/`streamingLink` (link m3u8 servido por proxy — o token não sai do server).
- **UI de torrents RD** (`web/src/components/Torrents.jsx`, `web/src/pages/Settings.jsx`): selo de hastag quando já está na cache RD, ligar/desligar a conta nas Definições, torrents instant RD ordenados ao topo da lista.
- **Multi-provider de torrents** (`server/src/services/providers/`, novo: `index.js` + `torrentio.js` + `yts.js`): torrentEngine agrega resultados de várias fontes (Torrentio, YTS, …) numa lista única.
- **Atalhos para sites externos** (`web/src/components/SourceSelector.jsx`): lista `EXTERNAL_SITES` configurável; abre o título no site original sem sair da app.

### Performance
- **Code-splitting** (`web/src/App.jsx`): páginas (Home, Details, Library, Diary, Achievements, Login, Settings, PickForMe, Compare, Search, Category) passam a `React.lazy` + `<Suspense>` — o entry caiu de ~430 kB para ~218 kB (gzip ~72 kB); o Details mantém-se num chunk gordo (HLS+WebTorrent), aceite.

### Segurança e robustez
- **Guarda JWT fail-fast** (`server/src/config.js`): em produção, arranque falha com instruções se `JWT_SECRET` estiver vazio ou for o default de dev (evita deploy sem chave). Gerar com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- **Escrita atómica dos dados** (`server/src/store.js`): grava em `data.json.tmp` + `renameSync` → `data.json`, e depois copia para `data.json.bak` (backup sempre presente). O load tenta o ficheiro principal e, se estiver corrompido, recupera do `.bak`; o snapshot de boot só copia se o JSON validar.

### UI
- **Swipe no slideshow** (`web/src/components/Hero.jsx`): gesto táctil (touchstart/touchend, threshold 50px, mais horizontal do que vertical) avança/recua o banner. `styles.css`: `touch-action: pan-y` no `.hero`.
- **Responsividade** (`web/src/styles.css`): 3 breakpoints — `max-width:1024px` (nav só ícones, poster 240×360, hero menor), `max-width:700px` (fiche no topo em coluna, poster `min(240px,72vw)` com `aspect-ratio:2/3`, nav compacta) e `min-width:1600px` (conteúdo centrado com max-width em rows/catálogo/episódios/ficha).

### Watch Party sem Supabase
- O projeto Supabase foi **encerrado pela Supabase** — o Watch Party passa a correr **no próprio servidor Express** (`server/src/routes/watchparty.js`), sem dependências novas:
  - Salas em memória num `Map`; `GET /api/wp/stream` (SSE) — a própria ligação é a presença (fechar = sair) e o heartbeat de 20s mantém a ligação viva (sobrevive a proxies).
  - `POST /api/wp/send` faz broadcast de eventos (`{type:"event", kind, data, from}`) aos outros membros da sala.
  - **Público** (como era no Supabase) — montado no `index.js` **antes** dos routers com `use(requireAuth)` global (library/debrid/progress/export/achievements/letterboxd), que bloqueavam `/api/wp/*` com 401.
  - `web/src/watchparty/WatchPartyContext.jsx` reescrito: `EventSource` + `POST /api/wp/send`; `enabled: true` sempre (sem `VITE_SUPABASE_*`); reconnect automático do EventSource.
  - Removidos `web/src/watchparty/supabase.js` e a dependência `@supabase/supabase-js` (também fora do `package-lock.json`).

## 1.0.0

### Exportar / Importar dados
- **Exportar a tua biblioteca e diário** (Definições → "Os teus dados"): novo botão "Exportar JSON" e "Exportar CSV". `GET /api/export` devolve tudo como JSON (client-side gera o CSV, sem dependências). CSV combina biblioteca + diário num ficheiro (`# biblioteca` / `# diario`). Útil para backup, análise no Excel/Sheets ou sair da app.
- **Importar dados exportados** (Definições → "Importar dados"): carrega o ficheiro JSON ou CSV e faz merge conservador na tua conta (`POST /api/export/import` + `parseCsv` no backend). Não apaga notas/visto que o ficheiro não traga (`upsertLibrarySafe`/`importProgress`).

### Gamificação
- **Conquistas/badges + racha**: nova página `/achievements` (link no menu do perfil). 14 badges calculados a partir da library/diário (Primeiro passo, Matiné, Cinéfilo, Maratonista, Otaku, Crítico, Curador, Biblioteca, Centenário, Implacável, Lenda…) e o racha diário (dias consecutivos com atividade) com racha atual + melhor racha. Ícones SVG (sem emojis).

### Quick-add + UI de cartões
- **Quick-add nos cartões** (home/search/category): botão `+` no canto do cartão adiciona à watchlist ou marca como visto sem abrir a ficha (optimistic update). Usa um novo `LibraryProvider` (cache leve, carregado uma vez) que também faz aparecer as badges de visto/watchlist em todos os cartões do catálogo.
- **Nota no cartão**: se já deste uma nota, ela aparece (0-100, com SVG de estrela) no canto inferior-direito do cartão.

### Comparar com a comunidade
- **Barra de comparação na ficha**: em `LibraryControls`, mostra a tua nota (0-100) vs a média da comunidade (Letterboxd/MAL/TMDB, escala 0-100 equivalente) como uma barra comparativa — vais vendo onde a tua nota fica em relação à média.

### Infra / deploy
- `render.yaml`: corrigir o `buildCommand` para instalar também `web/` (e `server/`), senão o `vite` não existe e a build falha com `vite: not found`. Usar `npm install && npm --prefix web install && npm --postfix server install && npm run build` (ou `npm run install:all && npm run build`), e `startCommand: npm run start:pwa`.

## 0.9.9

### Notas pessoais 1-10 → 0-100
- As notas pessoais passam de escala 1-10 para **0-100** (mais precisa). As importações MAL (`score*10`), AniList (0-100 nativo) e Letterboxd (`score*10`) convertem automaticamente, e a base de dados existente é migrada uma única vez na arrancada (guarda `meta.scoreScale=100`).

### Comparação de notas
- **Jogo "Compara as tuas notas"** (`/compare`, menu do perfil): mostra dois títulos que já viste lado a lado com as notas da comunidade e as tuas; no meio ajustas a tua nota de cada um (escrever na caixa ou ↑/↓ de 1 em 1) e avanças para o próximo par.
- **Botão "Comparar avaliação" nas fichas** (`CompareRating.jsx`): modal com o título atual de um lado e um título já visto (aleatório) do outro como referência — ↑/↓ ajustam a nota do título atual de 1 em 1 (guardada logo) e "Trocar referência ↻" muda o lado direito.

### Players / providers
- **Auto-fallback entre providers:** o leitor de iframe (providers externos) passa automaticamente para a próxima fonte quando a que está seleccionada não responde em 15s — acaba o "a carregar indefinidamente" quando um provider cai/bloqueia. Mostra o nome do provider activo a ser testado.
- **Reordenação de providers (filmes/séries):** ordem passa a refletir velocidade/fiabilidade medida por probe (vidapi 128ms, moviesapi 123ms, 111movies 171ms, vidlink 203ms, vidcore 145-420ms, 2embed 210ms, superembed 229ms, smashystream 290ms). **Removidos:** MegaEmbed (mgeb.top — ~2280ms no filme, ~10x mais lento, e serve áudio PT-BR via Superflix sempre) e VidFast (SPA que resolve o vídeo só no browser; a health-check passa mas o stream falha). O default passa a ser o VidAPI.
- **Novo provider VidCore** (`vidcore.org`): API de embed dedicada a developers — player HLS multi-servidor com failover e subtítulos, URLs por TMDB, sem Turnstile/XFO/COEP, ~145-420ms. Nota: o stream resolve-se via JS client-side (SPA), pelo que o health-check valida só a página; falhas de stream são cobertas pelo auto-fallback de 15s.
- **Providers lentos marcados como mortos:** health-check agora sinaliza também quem demora >2.5s a responder (`SLOW_MS`), além dos que falham — entram na lista de "em baixo" (riscados) e são saltados na escolha automática.
- **Torrents compatíveis com o browser:** cada torrent é etiquetado no servidor com o container/codec (`.mkv`/`x265`/`AV1`/`mp4`) — a lista mostra um selo "✓ browser" para os reproduzíveis nativamente (mp4/webm) e um aviso ⚠ para os `.mkv x265` que o Chrome/Safari não tocam. Novo filtro "✓ Reproduz no browser" e a mensagem de erro do player aponta para ele. (`torrentio.js` extrai `behaviorHints.filename`, `Torrents.jsx`+`styles.css`).
- **Gerir torrents:** botão "✕ Parar torrent" no player para de descarregar e remove o torrent (libera disco e ligações — `DELETE /api/stream/:infoHash`, nova rota `GET /api/stream/active`).
- **Filtros/ordenação de torrents:** filtros x264/x265 e opções novas de ordenação (Qualidade, Menor tamanho — útil para downloads mais rápidos).
- **Legendas mais robustas:** cache + retry nos downloads do OpenSubtitles reduzem os erros 500 quando o player pede várias legendas de seguida (rate-limit).
- **Health check de providers:** TTL de 24h→6h (reflete melhor o estado real ao longo do dia) e UA de browser real no probe (menos falsos positivos de "em baixo").
- **UI de carregamento de providers:** o selector mostra estado `checking`/stale e o `useProviderHealth` aguenta refresh em background (6×3s) antes de usar a cache.
- **Definições a ficarem em branco (fix):** crash de render quando `provHealth` ainda era `null` (acesso sem guarda) derrubava a app inteira por não haver error boundary. Corrigido com optional chaining + novo `ErrorBoundary` (`web/src/components/ErrorBoundary.jsx`) que mostra uma mensagem com "Recarregar" em vez de ecrã vazio.

## 0.9.8

### PWA / Deploy web
- **`start:pwa`**: script raiz que builda o web (`npm run build`) e corre o server MEIDA com `SERVE_WEB=1` (serve `web/dist` + `/api` no mesmo origin) — caminho oficial para a PWA/web+api.
- `render.yaml`: serviço Render pre-configurado para a PWA (build `npm install && npm run build`; start `npm run start:pwa`, env `SERVE_WEB=1`). Evita correr `node electron/main.cjs` por engano.
- `electron/main.cjs`: guarda de boot — se corrido fora do runtime Electron (ex.: hosting erroneamente a apontar para o processo Electron), falha com mensagem explicativa ("usa `npm run start:pwa`") em vez do stack-trace opaco do `electron-updater`.

## 0.9.7

### PWA (instalar no iPhone — 100% grátis)
- A app MEIDA passa a ser **instalável como webapp progressiva (PWA)** no iPhone e Android (menu Safari/Chrome → "Adicionar à Tela de Início").
  - `manifest.json` (ícones 192/512, modo `standalone`).
  - Service worker (`workbox`) com cache de assets + `/api` (NetworkFirst) e imagens (CacheFirst) — funciona **offline parcial** (listas, cartazes, notas já carregadas).
  - Registo do SW em `main.jsx` (só na web, não no Electron).
  - `public/runtime-config.json`: define `VITE_API_BASE` (vazio = same-origin; aponta para o teu backend se a PWA ficar noutro host).
- GitHub Actions workflow `.github/workflows/pages.yml`: build + deploy contínuo do `web/dist` para GitHub Pages.
- Novo script `npm run build:pwa` (alias a `vite build`, já com PWA embutida).
- **Como instalar no iPhone (grátis):** hospeda o `web/dist` juntamente com o backend (o server MEIDA com `SERVE_WEB=1` serve web+api no mesmo URL) num hosting free (Render/Railway/Fly/Cloudflare) → abre no Safari → Share → "Adicionar à Tela de Início". Ou usa GitHub Pages e edita `runtime-config.json` para apontar para o teu backend.

### Notas técnicas
- `web/src/api/client.js`: chamadas `/api` agora usam `window.MEIDA_API_BASE` (fallback a `window.location.origin`) — same-origin no Electron e nos hostings onde o server serve web+api.

## 0.9.6

### AniList (ligado ao MyAnimeList)
- **Sync bidireccional MAL ↔ AniList**. Liga a tua conta AniList em Definições e,
  quando ambas as contas estão ligadas, a app reconcilia o maior progresso de eps
  vistos entre as duas — nunca regride. Empurra o "máximo" para a conta atrasada.
  - OAuth2 Authorization Code (`ANILIST_CLIENT_ID` / `ANILIST_CLIENT_SECRET` /
    `ANILIST_REDIRECT_URI`).
  - Importar lista completa (estado visto/ver, watchlist, nota pessoal 0-100→0-10,
    progresso, diário) via `POST /api/anilist/import`.
  - Scrobble de episódios no Details (marca MAL **e** AniList).
  - `POST /api/anilist/sync` manual + sync automático na Library (máx. 6h,
    cooldown independente, retry na falha) quando MAL + AniList estão ambos ligados.
  - AniList também funciona como **fonte de verdade da lista** quando o MAL não
    está ligado (sync automático na Library, max. 6h).

### Outros destaques desde 0.9.5
- **MAL API v2 de verdade**: OAuth2 PKCE, ligação/desligamento, `importMalList`
  (estado preciso: visto/ver, nota pessoal, progresso, diário) e `getMeanScores`
  (nota da comunidade) via API oficial — não mais scraping do Jikan. Sync
  automático na Library (max. 6h, retry na falha). AniList/Jikan ficam como
  reserva para quem não liga o MAL.
- **Fallback resiliente TMDB → TVMaze**: cache em disco (30 dias) + requests
  paginados do TVMaze para detalhes/episódios de series quando o TMDB falha.
- **Modo offline Library**: deteção de rede (`netFetch`, 3 falhas → offline 60s),
  rota `/library` serve a lista do cache sem rede e mostra banner no frontend.
- **Acessibilidade**: `aria-label`s em botões de ícone, `aria-hidden` em SVGs
  decorativos, foco visível (`:focus-visible`) global e contraste das setas do hero.
- **Temporadas de anime**: `getAnimeEpisodes` agrupa episódios reais por
  temporada (1 cour / 2 cours / split-cour) com picker no Details.
- **Recomendações**: secção "Se gostaste disto" entre o player e o fim do
  Details (TMDB similar + MAL recommendations).
- **Logs estruturados**: JSONL em `<dataDir>/logs` + console colorido; página de
  Estado dos providers em Definições.
- **Jikan → Tenrai (invertido, 1-out-2026)**: Tenrai passa a ser primário
  (`PRIMARY_URL`), Jikan backup; cooldown do primário. Escrow do MAL não é
  afetado (scrobble/sync usam a API oficial do MAL, não o `jikanFetch`).
- ESLint v10 (flat config), 0 erros.

## 0.9.5
- Modo offline da Library: deteção de rede, cache em disco (30 dias),
  rota `/library` offline + banner no frontend.
- IDEIAS: modo offline marcado como feito.

## 0.9.4
- Acessibilidade: `aria-label`s, `aria-hidden` em SVGs, `:focus-visible`,
  contraste de setas do hero.

## 0.9.3
- Cache em disco (Letterboxd/TMDB) + backfill em background na `/library`.
- Corrige tela preta ao abrir detalhes (TDZ nos states de série).
