# IDEIAS — MEIDA

Lista viva de ideias para a app.

**Como se organiza:**
- As secções com `[ ]` são o que **ainda não está feito**.
- **Decidido não fazer** fecha o que não avança, com o motivo, para não voltar à mesa.
- **Feitas** guarda o *como* e o *porquê* que não se lê no código — comprimido ao que interessa.
- **Social / comunidade** e **O CSS e as estatísticas** são análises ao projeto antigo; o que lá está `[ ]` é trabalho por fazer.

## Antes de escolher uma ideia: o servidor adormece

O servidor partilhado (FadeHost) e o Render **hibernam**. Acordam ao primeiro pedido, em ~50 s — na prática, o processo está a dormir fora do horário em que alguém o usa.

- **Nada acontece a uma hora marcada sem alguém a usar a app.** Não há cron nem scheduler nas dependências do servidor.
- **"Notifica quando sai o próximo episódio" e "aviso do Watch Party agendado" são um problema de arquitectura, não de código.**
- O ecrã de arranque (1.4.9+) tapou o sintoma do primeiro pedido lento. Tapar não é resolver.

| Modelo | Custa |
| --- | --- |
| **Polling no cliente** (recomendado) — a app pergunta "houve estreia?" enquanto está aberta; ao abrir, acorda o servidor. | Nada. Não avisa com a app fechada — mas com a app fechada o servidor também está adormecido. |
| Serviço que não dorme — worker pago, ou trigger externo (o cron do GitHub Actions). | Dinheiro, ou uma dependência nova. |
| Web Push (Service Worker + VAPID) — o browser entrega com a app fechada. | Chaves VAPID **e** alguém acordado para enviar. Não resolve sozinho. |

**Regra:** nenhuma ideia de notificação começa antes desta tabela estar decidida. O calendário de estreias (a **vista**, não o aviso) não tem este bloqueio.

## Língua / tradução

- [ ] **Traduzir comentários, um a um, com um botão** (como o Instagram e o TikTok). Decidido a 2026-10-13: **só comentários**, e **sob procura**, nunca automático.
  - **Não** se traduz o que o utilizador escreve (títulos de listas, notas pessoais): é dele, e traduzi-lo sem pedir seria pior do que não traduzir. Traduz-se o que **os outros** escreveram noutra língua.
  - **MyMemory** (`api.mymemory.translated.net`) funciona **sem chave** (~800 ms) e devolve um `match` de confiança que serve para decidir se a tradução se mostra. O endpoint do Google sem chave dá 429 — não contar com ele.
  - Um botão por comentário, nunca automático; dizer **"Traduzido de inglês"** com o original acessível; cache no servidor (`cache.js`) para não gastar a cota em cliques repetidos; o alvo é `t.idioma` (não precisa de seletor novo); a cota é por IP/dia e partilhada — avisar quando está a acabar em vez de falhar em silêncio.
  - **Privacidade:** o texto do comentário vai para um serviço terceiro, mas só quando alguém carrega no botão. Aceite a 2026-10-13.

## Estatísticas / perfil

- [ ] **Mapa de países** — a única das três vistas do perfil que falta (décadas e hora do dia já estão feitas).
  - **Não há dados, e por isso é outra coisa.** Nem a `library` tem coluna de país, nem o `normalizeMedia` do TMDB traz `origin_country` (escolhe os campos um a um e esse não está). É uma migração do esquema **mais** o campo no catálogo — não é o mesmo trabalho que os outros dois, que saíram sem tocar no servidor.
- [x] **Metas a usarem a `watched_at`** — **feito em 2026-12-28**: conta a `watched_at` e cai no `updated_at` só nos títulos antigos sem essa data (`anoDeMarcado`); a `watched_at` NULL não se enche na base. Ver «Feitas» e D-35.

## Library / notas

- [x] **Barra de nota visual** nos cartões (gradiente colorido por nota) — **feito em 2026-12-28**. Ver «Feitas».
- [x] **Marcar como visto ao dar nota** (uma ação única) — **feito em 2026-12-28**, no servidor (`guardarItem`). Ver «Feitas» e D-34.
## Recomendações / descoberta

- [ ] **Plano de maratona** — dizes "acabar até dia X" e a app calcula episódios por dia a partir da duração média **real** dessa série (que se sabe do progresso), não de uma média genérica. É isso que o ajusta ao teu ritmo.
- [ ] **Notifica quando sai o próximo episódio** dos teus em seguimento. **Bloqueado pelo "servidor adormece"**: sem trigger externo, o aviso só sai com a app aberta.
- [ ] **Top semanal** — ranking da tua lista por trending ou nota.
- [x] **"Podias gostar"** — recomendações a partir das notas altas (géneros dos títulos com nota ≥ 80) — **feito em 2026-12-28**. Ver «Feitas» e D-38.

## Multi-utilizador / social

- [ ] **Escolher para os dois** — junta o `/pick` com o `/compare` e a interseção das duas watchlists, e guarda o resultado numa lista partilhada. O `/pick` e o `/compare` já existem; falta a interseção e a lista de dois.
- [ ] **Compatibilidade de gosto** — percentagem e as maiores divergências em `/u/:username` e no `/users`. Sai de comparar as notas sobre os títulos que **os dois** viram (com guarda: sem isso a percentagem mede títulos que um deles nem viu).
- [ ] **Watch Party agendada** — dia e hora, link de convite e aviso quando começa. **O aviso depende do "servidor adormece"**: sem trigger externo só avisa com a app aberta.
- [ ] **Comentários no minuto certo** (estilo Bilibili) — o minuto já está guardado no comentário; falta mostrá-los quando o vídeo lá chega e **esconder os que estejam à frente do progresso**, que é o que resolve o spoiler. O `useVideoSync` já tem a posição sincronizada.
- [ ] **Estatísticas comparadas com a média dos utilizadores** (rating global por título).

## Player / visual

- [ ] **Dark mode unificado** + tema custom por utilizador (a app já é maioritariamente escura; falta terminar).
- [ ] **Bookmarks/timestamps por episódio** (notas de episódio, não só da série).
- [ ] **Outros serviços de debrid além do Real-Debrid** (AllDebrid, TorBox, Debrid-Link). O `debrid.js` está escrito contra a API do RD: é preciso uma camada comum (`checkToken` / `instantInfo` / `addMagnet` / `createDownload`) e um selector de serviço no campo do token em Definições. O TorBox é o único com plano grátis permanente, mas limitado a 1 download/dia.
- [ ] **Estatísticas do modo grátis** — quanto do episódio veio de P2P e quanto da net, por fonte. É o que diz se o `critical` e o `priorizarPecas` estão a servir para alguma coisa; hoje não há forma de ver.

## Providers de anime / player nativo

> Marcar visto, dar nota e adicionar à biblioteca dentro do player nativo foi feito em 2026-12-15 (menu de biblioteca no canto do player).

## UX / fluxos rápidos

- [x] **Keyboard shortcut "o"** para marcar visto/nota na Library (como no `/compare`) — **feito em 2026-12-28**: `o` no cartão em foco abre o painel de visto + nota. Ver «Feitas».
- [x] **Paleta de comandos (Ctrl/Cmd+K)** — **feito em 2026-12-28**: navegar e pesquisar títulos (o «Ver todos os resultados» leva à pesquisa completa). Marcar visto/nota e mudar a cor ficam para depois. Ver «Feitas».
- [ ] **Convite a instalar no ecrã principal** — não há nenhum `beforeinstallprompt` na app. A barra de baixo foi feita com essa altura em mente e é o sítio onde ele entraria.

## Importação / dados

- [x] **Filtrar a Library por faixa de nota** — **feito em 2026-12-28**: `?nota=60|70|80|90` na URL e select «Nota mínima»; filtra pela **tua** nota (`score`) e um título sem nota fica de fora de um «80+». Ver «Feitas».

## Social / comunidade — o que o projeto antigo (ProdSound) já resolveu

Análise a `C:\Users\white\Documents\RAI PAP` (PHP + MySQL, 29 tabelas). **Só leitura** — a pasta não é um repo e uma alteração acidental não se recupera. Cada item foi verificado dos dois lados; o que a MEIDA já tem não está listado.

### Desfazer desfaz o aviso — a mais barata e a mais justa

> **Feito na 1.9.1.** `unfollowUser` e `unlikeComment` apagam o aviso que criaram; `server/test/store.test.js` prova-o nos dois sentidos.

> `server/src/store.js` — `unlikeComment()` e `unfollowUser()` **não** apagam a notificação que criaram. Se gostaste de um comentário e o autor recebeu o aviso, e depois tiras o gosto, **o aviso fica lá para sempre**.

O ProdSound tem isto em **6 sítios espelhados** (`toggle_repost.php:31`, `perfil.php:34,66,88,110`, `explorar.php:57`): cada `unfollow` / `unlike` / `desbloquear` faz o `DELETE FROM Notificacoes` correspondente. São duas linhas por função, mais um teste que verifica que tirar o gosto limpa o aviso. **A primeira coisa a fazer desta lista.**

### Bloquear utilizador (e o que tem de acontecer junto)

> **Feito na 1.9.1.** Tabela `blocks` (migração 11), rotas de bloqueio e lista em Definições → Perfil. O bloqueio corta follows e avisos nos dois sentidos e fecha perfil, comentários, respostas, gostos e menções.

A MEIDA **não tem tabela de bloqueio nenhuma**. E não é um extra: há comentários abertos, `@menções` e `follow`. Bloquear tem de:

1. esconder o perfil e os comentários um do outro;
2. recusar as `@menções` (hoje as menções notificam sem filtro nenhum);
3. **apagar o follow nos dois sentidos** e **todas as notificações trocadas**.

O ponto 3 é o que o ProdSound faz num único `INSERT` de bloqueio (`perfil.php:83-92`) e é o que faz "desbloquear" ser de facto uma saída, e não só esconder um botão.

### "Deixar de me seguir" (remover um seguidor)

`follows` já está cá. Falta só a ação: quem é alvo de spam tira o seguidor sem ir ao perfil dele. No ProdSound é o `remove_follower` (`perfil.php:74-80`), seguro porque o `WHERE` leva `CodUtilizadorSeguido = <o meu id>` — só afeta quem me segue a mim.

### Preferências de notificação, por tipo — com uma condição

> **Feito em 2026-12-18.** Definições → Perfil → Notificações: quatro interruptores (`reply`, `like`, `follow`, `mention`), guardados em `users.meta.notificacoes` via `GET/PATCH /api/notifications/preferences`. `criarNotificacao` consulta a preferência antes do `INSERT`; `scripts/testar-notificacoes.mjs` prova os quatro tipos desligados e ligados.

A MEIDA tem notificações (`reply`, `like`, `follow`, `mention`) e **nenhum botão** para as desligar: as Definições têm media, aspeto e integrações, mas nada sobre o sino.

**O aviso importante vem do próprio ProdSound:** ele tem um ecrã inteiro destas preferências e **nenhum dos treze `INSERT INTO Notificacoes` as consulta**. São quatro interruptores que não fazem nada — piores do que não existirem, porque dão a ilusão de controlo.

Se se fizer: cada opção tem de ter um `if` que a consome **no caminho da escrita**, no mesmo sítio onde a notificação é criada. E convém ficar escrito num teste.

### Notificações em tempo real (a infra já existe)

Hoje o sino faz `setInterval` de **60 s** (`NotificationBell.jsx`). Mas a watch party **já tem SSE** (`watchparty/WatchPartyContext.jsx` usa `EventSource`). Reaproveitar o mesmo canal troca um pedido por minuto por cliente por um evento push, sem dependências novas.

O ProdSound faz o contrário (poll de 10 s, depois 30 s) e tem lá o comentário certo: um endpoint que só lê tem de largar o lock da sessão antes de ir à base de dados, ou trava os outros pedidos da mesma sessão.

### Reações com emoji nos comentários

A MEIDA não tem reações em lado nenhum. O ProdSound tem-nas nas mensagens (`MensagensReacoes`) e a forma está bem escolhida: **uma por utilizador**, com toggle — carregar no mesmo emoji desliga, carregar noutro troca (`ON DUPLICATE KEY UPDATE Emoji = VALUES(Emoji)`). Não é o "contador de reações" do Facebook; é o que a pessoa quer mesmo.

### Denúncias e registo de auditoria

A rota `admin.js` da MEIDA é **só** a migração de dados (`/api/admin/seed`). Não há moderação nenhuma, e o servidor partilhado já tem utilizadores reais.

O que o ProdSound ensina:

- **A denúncia é uma caixa de entrada, não um canal.** Resolver uma lá é um `UPDATE` de 14 linhas: não apaga nada, não bane ninguém, não notifica ninguém e não fica registado. É a maior fraqueza estrutural do sistema dele.
- **O registo de auditoria faz duplo papel.** A tabela `LogAdmin` é `(quem, ação, alvo, codAlvo, ip, quando)`, e a **justificação do banimento é guardada dentro do próprio log** em vez de criar colunas novas (`banuti.php:29-33`). Depois é lida no login falhado para explicar ao utilizador *porque* está suspenso (`proclogin.php:66-73`). Uma tabela resolve auditoria **e** "porque é que estou suspenso".

Para a MEIDA basta o essencial: `reports` (com estado), um caminho para o admin resolver **com uma ação real** (remover comentário, avisar, bloquear) e `audit_log`. **Não precisa** de hierarquia de três níveis — o `podeModerar()` do ProdSound (Master > Admin > Comum) só faz sentido quando há mais do que um tipo de staff, e hoje não há.

### Eliminar a conta

A MEIDA **já tem** rota para isto (1.9.1), e tem uma vantagem que o ProdSound não tem: o avatar é um `data:` URL ou `emoji:` guardado **na base de dados** (`Avatar.jsx`), não um ficheiro em disco. Não há ficheiros para limpar. A conta não é apagada a sério: fica um túmulo com `deleted_at` e os comentários vazios, para as respostas dos outros não caírem por `ON DELETE CASCADE`.

Duas coisas que valem copiar:

- **Escrever `DELETE` para confirmar** (literalmente a palavra), com o botão desativado até bater certo.
- **Apagar na base primeiro, ficheiros só depois.** Nele é obrigatório (áudio e fotos), mas o hábito de separar as duas coisas evita apagar ficheiros de alguém e depois a escrita falhar.

O que **não** copiar: ele faz *hard delete* e deixa umas dez tabelas com linhas órfãs. A MEIDA decidiu anonimizar (1.9.1): o texto e os dados pessoais saem, a linha mínima fica para a integridade referencial.

### Recuperar a senha — sem email, se não houver

A MEIDA **não tem campo de email nenhum**. Não há verificação de conta nem recuperação de senha. **Desde a 1.9.1**, o admin repõe a password com `scripts/admin-conta.mjs`; a reposição incrementa `token_version` e fecha as sessões antigas dessa conta.

O ProdSound tem as duas coisas (código de 6 dígitos, expira em 15 min, 5 tentativas), mas isso exige SMTP — e a regra da MEIDA é não usar nada pago. O caminho grátis é o admin repor a password a quem perdeu o acesso (feito na 1.9.1; sem registo de auditoria por agora). O que **não** se faz é inventar um email falso no registo só para ter o campo.

### Elenco e realizadores de anime

> **Feito em 2026-12-18.** As duas consultas AniList (`getAnilistMeta` e o fallback `getAnimeDetailsFromAnilist`) pedem `staff` e `studios`; `normalizarCreditosAnilist` separa elenco (pessoa + ocupação), realizadores (papéis com `Director`) e estúdios principais. A ficha de anime mostra `CreditosAnime` com Realizadores, Estúdios e Elenco. A cache passou a `anilistmeta:v2:` para não ler a resposta antiga sem estes campos. `scripts/testar-creditos-anime.mjs` cobre a normalização e a ligação à ficha.

### "Partilha" / recomendar a quem segues

O ProdSound tem três ações separadas, e separá-las é a ideia:

| ação | quem vê | avisa? |
| --- | --- | --- |
| like | público | sim |
| favorito | **privado** | não |
| partilha / repost | **público**, entra no feed de quem segues | sim |

Para a MEIDA: *gostar* de um título (público) é distinto de o pôr na watchlist (privado) e de o **recomendar aos meus seguidores** (público, aparece no feed deles).

### Feed dos seguidos

> **Feito em 2026-12-09.** Página `/feed` (`web/src/pages/Feed.jsx`) e `/api/feed/social`, com um `UNION ALL` de `activity` (visto), `library.rated_at` (nota) e comentários de topo. A migração 13 acrescenta `rated_at` e o retrato (`title`/`poster`) do comentário. Só entram perfis públicos que se seguem; a própria atividade e os bloqueios ficam de fora nos dois sentidos. A nota só ganha data quando a pessoa a muda (`setLibraryRatedAt`); importações e sincronizações não enchem o feed. Os comentários ligam a `#comentario-<id>` e a ficha faz scroll depois de carregar. 7 testes novos no servidor e verificação no browser com dois utilizadores. O feed da Home continua só com visionamentos.

Com `follows` já populado, falta a página: o que as pessoas que sigo viram, avaliaram ou comentaram ultimamente. O ProdSound faz isto com um `UNION ALL` entre o original de quem segues e as partilhas (`explorar.php:145-180`), que é o mesmo mecanismo.

**Atenção ao aspeto feio:** um feed destes é um convite a seguir bots. Vira-se contra eles com o bloqueio e com o `remove_follower` acima.

### Ver o perfil como os outros veem

O ProdSound tem um link "ver perfil público" nas preferências (`preferencias.php:43-44`). Na MEIDA o `is_public` já existe e já é respeitado. **Feito em 2026-12-28:** link «Ver o meu perfil» em Definições → Perfil, que abre `/u/:username` (o mesmo ecrã dos outros).

## O CSS e as estatísticas — o que o ProdSound faz melhor

O utilizador gostou do aspeto do projeto antigo. Analisei o `style.css` (749 linhas) e a forma como as estatísticas são mostradas no perfil e no dashboard.

### O problema: o CSS da MEIDA não tem sistema

Medido, não estimado:

| | ProdSound | MEIDA |
| --- | --- | --- |
| ficheiro de estilos | 749 linhas | **7.562 linhas** |
| tokens com nome | ~30 | **16** |
| brancos `rgba(255,255,255,…)` à mão | poucos | **193** |

Os brancos aparecem repetidos com alfa `0.08`, `0.1`, `0.14` e **nenhum passa por um token**. A MEIDA não tem `--line`, `--surface-3`, `--radius-sm`, nem `--danger` / `--success` / `--warning`. Mudar a cor de uma borda é procurar 193 sítios.

### O que lá está bem pensado, e vale trazer

**1. Um sistema com intenção escrita.** O `style.css` abre com a frase que decide tudo o resto: *dark-first, monochrome + one signal accent. Flat surfaces, hairline borders, no gradients, no glow, no scale/translate hovers.* É o que a MEIDA não tem: tokens sem uma regra que diga porque existem (e ainda tem gradientes e glows, `--shadow-nav` e `--shadow-card-hover`).

**2. `--ps-fill`, um fundo que aguenta texto nos dois temas.** Substituiu uns roxos que só se liam bem num dos temas; o novo valor é **igual em claro e em escuro**, por isso o texto claro carrega sempre.

**3. Aliases velhos que apontam para os novos.** `--primary-color`, `--shadow-light`, `--transition-smooth` são reapontados para os tokens do sistema, e os estilos inline antigos herdam o aspeto novo **sem editar página por página** — essencial durante uma remodelação.

**4. O gráfico do perfil é CSS puro, sem biblioteca.** Seis meses em colunas flex, barra com `height: X%`, topo arredondado, número em cima, mês em baixo. O detalhe que faz funcionar: `min-height: 4px` — um mês a zero mostra risca, não desaparece. (A MEIDA já pensa assim no `ProfileStats.jsx`, com o comentário do "Series 12 que virava um risco de 1px".)

**5. A faixa de números do perfil.** Cinco números grandes na cor de destaque, rótulo em maiúsculas de 11px por baixo, separados por **linhas verticais de 1px**, e os dois interativos (seguidores / a seguir) são links que abrem modal. Lê-se de relance.

**6. As métricas privadas só aparecem no perfil de quem é dono.** O gráfico está dentro de `if ($idPerfil == $meuID)`. Separar "o que os outros veem" de "o que eu vejo" é o que impede a MEIDA de mostrar um número de biblioteca a quem não deve.

### O que a MEIDA já faz e não há que trazer

- **`prefers-reduced-motion`** — já tem, em três sítios.
- **Barras em vez de gráficos circulares**, com o motivo escrito (`ProfileStats.jsx`): cinco a oito categorias com contagens muito diferentes comparam-se melhor em barra.
- **A barra cresce contra o maior do bloco, não contra o total** — feito e documentado.

Ou seja: o **raciocínio** já é o mesmo. O que falta é o **sistema visual**.

### O trabalho, por ordem

- [ ] **Tokens de superfície e de traço**: `--line`, `--line-soft`, `--bg-surface3`, `--radius-sm`, e `--danger` / `--success` / `--warning`. Substituir os 193 valores crus por referências. **Não muda o aspeto** — é o que torna o próximo passo possível.
- [ ] **Escrever a regra do aspeto** num sítio único (um comentário em cima do `:root`), para as decisões deixarem de ser implícitas.
- [ ] **Faixa de números no perfil** com os tokens acima — número grande na cor de destaque, rótulo em maiúsculas, linha vertical de 1px, e seguidores / a seguir a abrir a lista em vez de só mostrarem um número.
- [ ] **Separar o público do privado** nas estatísticas do perfil: números de biblioteca e seguidores são públicos; o gráfico de meses e a distribuição por estado são só de quem é dono.

### Nota sobre os gráficos: sem biblioteca, e não por princípio

Cheguei a escrever que o Chart.js do dashboard do ProdSound não valia a pena por ser dependência nova — **estava a responder ao ecrã errado** (um ecrã de administração que ninguém vê). Nas estatísticas do perfil, que todos veem, um gráfico é o sítio certo.

Feito com SVG à mão na mesma, mas por uma razão prática: uma coluna é um `<rect>`, o ficheiro inteiro tem menos de 4 KB contra +70 a +200 KB, e o que a biblioteca traria (pan, zoom, animações) não se usa num gráfico de 12 barras. Se algum dia o gráfico passar a 3 ou 4 séries com cursor e *tooltip* detalhado, a conta muda e a biblioteca passa a compensar.

## Ferramentas para melhorar a app (agente)

- [x] **Erros reais do cliente visíveis** — **feito em 2026-12-29**: exceções não tratadas, rejeições, falhas de chunk e erros de render enviados para `POST /api/client-errors` (30/min por IP), no log do servidor sem texto do utilizador. Ver «Feitas» e D-43.
- [x] **Skills locais do projeto** — **feito em 2026-12-29**: três skills em `skills/` (`abrir-app-local`, `triagem-provider-player`, `revisao-antes-commit`), todas passadas pelo SkillSpector (3 skills, 0 findings, análise completa). Ver «Feitas» e D-44.
- [x] **MCPs: só dois têm valor claro** — **decidido em 2026-12-29**: GitHub MCP só em modo leitura quando o cliente o configurar (sem credenciais no repo); Chrome DevTools MCP só para agentes sem browser próprio (no Freebuff já há painel de browser); sem MCP de SQLite, ficheiros ou git. Terceiros passam pelo SkillSpector (runbook 11). Ver «Decidido não fazer» e D-45.
- [x] **Ganchos baratos** — **feito em 2026-12-29**: hook de pré-commit opcional (`.githooks/pre-commit`, `npm run hooks:instalar`) com `git diff --cached --check`, CJK e ESLint só nos ficheiros em stage; e teste de regressão da PWA (`scripts/testar-pwa-atualizacao.mjs`) que confirmou e corrigiu o auto-update. Ver «Feitas» e D-46.

## Dívida técnica

- [ ] **react-router 7.18+** — o `npm audit` marca **duas** vulnerabilidades (GHSA-wrjc-x8rr-h8h6 e GHSA-337j-9hxr-rhxg) e nenhuma se corrige dentro da major 6. A subida toca 29 ficheiros de `web/src`. A mitigação atual (validar o caminho antes do `navigate`, no servidor e no cliente) fecha o caminho de exploração; falta decidir se a subida de major compensa.
- [ ] **`Settings.jsx` ainda tem 823 linhas** — a lógica já saiu (ganchos em `settings/`, secções de contas em `settings/contas/`), mas o JSX das abas continua todo no mesmo ficheiro. O passo natural é `settings/abas/<nome>.jsx`, um por aba (`abas.js` já diz quais são). **Porquê ficou:** partir o JSX só pelo tamanho mexe no layout e obriga a nova ronda de fumo no browser sem ganho de comportamento; mediu-se e não compensa já.
- [x] **`testar-proxy.mjs` acaba com `process.exit()`** — **feito em 2026-12-29**: o teste principal e o sub-teste de mutação fecham o `CIMA` (`closeAllConnections?.()` + `close()`) e saem com `process.exitCode` (o `CIMA.unref()` mantém-se). Ver «Feitas».

## Decidido não fazer

Ideias fechadas por medição ou por decisão. Ficam com o motivo, para não voltarem à mesa.

- **MCPs de SQLite, ficheiros ou git (e Chrome DevTools MCP como dependência do repo)** — o `node:sqlite` e as ferramentas base (ler/editar/glob/grep) já chegam para o trabalho local; o Chrome DevTools MCP não faz falta no Freebuff, que tem painel de browser próprio (só se avalia para agentes sem browser). O GitHub MCP em modo leitura (runs de CI, issues, assets das releases) fica aprovado só em princípio, configurado no cliente e sem credenciais no repo; qualquer MCP de terceiros passa pelo SkillSpector (2026-12-29; D-45).

- **"Onde ver" (watch/providers do TMDB)** — o utilizador só abre a app para ver algo; não quer saber onde comprar ou alugar. As fontes da MEIDA são o próprio conteúdo, e o TMDB diz onde comprar/alugar, que não interessa neste fluxo (2026-12-28).
- **Modo cinema** (fullscreen com UI limpa e auto-hide) — o fullscreen/auto-hide nativo do `<video>` chega; um modo próprio duplicaria o que o browser já faz.
- **Sagas e ordem de visionamento via `relations` do AniList** — as relations são ruidosas e inconsistentes; "por onde começar" derivado delas dá recomendações erradas com mais confiança do que a informação merece. Se se quiser, fazer com uma lista curada à mão.
- **"Window Color" / "Window Opacity" das legendas** (como nos players de TV) — é o `::cue-region`, que o Chromium não implementa: a regra aceitaria os valores e não pintava nada. O Chromium pinta **uma caixa por linha** e é isso que o `background` do `::cue` alcança; as opções que existem (cor e opacidade do fundo) são as que se veem. Não voltar a tentar sem um browser que suporte `::cue-region`.
- **Menu de qualidade no player nativo** — medido em 5 episódios a 2026-10-12: o `master.m3u8` do MegaPlay traz **uma só variante jogável** (1080p) mais um `#EXT-X-I-FRAME-STREAM-INF` (360p, que é para saltar no vídeo). O `hls.js` reporta `levels.length === 1` e o menu esconde-se — o que está certo. Só passa a fazer sentido se a fonte der mais variantes; aí o menu aparece sozinho (`niveis.length > 1`).

## O que **não** há que ir buscar lá (anotado para não voltar)

Regra geral: **copiar a decisão, nunca o código.** O ProdSound é PHP com SQL dentro do código, passwords em `md5` sem sal, e há código morto espalhado.

| Não portar | Porquê |
| --- | --- |
| **"Explorar" como recomendação** | Não existe lá para portar: é `ORDER BY DataP DESC`. E para uma biblioteca pessoal seria **errado** recomendar o que a pessoa já curou. A descoberta na MEIDA vem do catálogo (AniList/MAL), não dos dados próprios. |
| **"Tendências"** | O ranking dele filtra pela data de **publicação** e nunca pela data da **interação** (`tendencias.php:13`), apesar de a coluna `DataLike` existir e não ser usada. Se fizermos "top semanal", tem de ser pela data da interação — senão ganha sempre o título mais antigo. |
| **Streak / racha diária** | **A MEIDA está à frente** — no ProdSound não há racha nenhuma, nem níveis, nem XP, nem raridade. |
| **i18n** | 626 chaves × 2 idiomas, com cerca de 20% realmente traduzidas e o backoffice inteiro em português duro. Para uma app pt-PT o ganho é zero. |
| **Níveis / progresso dos badges** | Lá o badge é binário ("tens 50 seguidores, já cá está"). Falta mostrar "faltam 2" — que é o que dá vontade de continuar. |
| **Comentários aninhados** | Já cá está (`.comment-cita`). |
| **Notificações com `ENUM`** | Já cá está, em `kind` + `refId`. |
| **Upload de ficheiros** | Os validadores são bons (extensão **e** MIME, `random_bytes`), mas uma app de filmes não tem porque guardar o filme. |
| **Tipos de publicação como interruptor de formulário** | Lá são 2 tipos com números mágicos escritos em 4 ficheiros. Na MEIDA `anime`/`filme`/`manga` é uma faceta de filtro, não uma regra de validade. |
| **`md5()` sem sal** | A MEIDA usa bcrypt. Nunca voltar atrás. |
| **Ações destrutivas em `?action=` de GET sem CSRF** | Um `<img src="perfil?action=bloquear">` num site terceiro bloqueia outra pessoa. Em React o CSRF está resolvido por defeito, mas o padrão de origem importa. |
| **Preferências que não fazem nada** | Ver a secção de cima. É o contra-exemplo mais útil de lá. |
| **Enumeração de emails** | ("esse email não está registado") — a MEIDA tem servidor público. |
| **Hard delete sem anonimizar** | A MEIDA anonimiza: o texto e os dados pessoais saem, mas a linha do utilizador e os comentários vazios ficam para não quebrar as conversas dos outros (1.9.1). |

## Feitas

O que já está na app, com a decisão que não se reconstrói a ler o código.

### Ferramentas / diagnóstico

- **Resumo dos erros de cliente no log** (2026-12-29) — `npm run logs:cliente` (`scripts/resumir-erros-cliente.mjs`) lê o último `.log` de `server/data/logs` (ou `<DB_DIR>/logs`, um ficheiro/pasta, `--todos` ou `--json`), filtra `tag: "cliente"` e agrupa por tipo → rota → mensagem, com contagem, última hora, nome do erro e origem. Linhas inválidas e outras tags são ignoradas. `scripts/testar-resumir-erros-cliente.mjs` (20 verificações). Decisão D-46.
- **Skills locais do projeto** (2026-12-29) — três skills pequenas em `skills/<nome>/SKILL.md`: `abrir-app-local` (runbook 14, `npm run abrir:local`), `triagem-provider-player` (fonte/health/nativo/player, logs e testes focados) e `revisao-antes-commit` (diff, CJK, lint e testes focados). Passadas pelo SkillSpector v2.14.0 em modo estático (`scan ./skills --recursive --max-skills 100 --no-llm --fail-on-findings --fail-on-incomplete`): 3 skills, score 0, `SAFE`, 100% completo, exit 0. A primeira passagem deu 1 finding RP1 (falso positivo de MCP por `npx eslint` sem versão); a skill passou a usar o ESLint local (`node node_modules/eslint/bin/eslint.js`) e a segunda passagem ficou limpa. O scanner não é dependência nem entra na CI. Decisão D-44.
- **MCPs** (2026-12-29) — decisão registada em D-45: só GitHub MCP em modo leitura tem valor claro (quando o cliente o configurar; credenciais nunca no repo) e Chrome DevTools MCP só para agentes sem browser próprio. SQLite, ficheiros e git ficam fora; qualquer MCP de terceiros passa pelo SkillSpector (runbook 11). Nenhum servidor MCP foi instalado ou configurado no repo.
- **Ganchos baratos** (2026-12-29) — hook de pré-commit opcional em `.githooks/pre-commit` (instalar com `npm run hooks:instalar`, remover com `node scripts/instalar-ganchos.mjs --remover`; não corre no `npm install`). `scripts/verificar-antes-commit.mjs` corre `git diff --cached --check`, CJK nos ficheiros de texto em stage (ignora binários) e ESLint local só nos `.js/.mjs/.cjs/.jsx` em stage; lê o índice mas o CJK/ESLint leem o ficheiro atual do disco. `scripts/testar-gancho-commit.mjs` (15 verificações em repos git temporários). O teste de regressão da PWA (`scripts/testar-pwa-atualizacao.mjs`, 9 verificações, camada lenta) usa Edge/Chrome headless por CDP e um servidor estático local (sem FadeHost): build A ativa o SW e enche o precache, build B troca `sw.js`/`index.html`, o SW novo ativa, a página recarrega sozinha em `controlling` e o precache perde a revisão antiga, o ficheiro removido e o cache `workbox-precache-v1-*`. Apanhou um bug real: com `injectRegister: false` o VitePWA não aplicava os defaults do `autoUpdate`, por isso o SW novo ativava mas não reclamava a página aberta; corrigido com `clientsClaim: true` em `web/vite.config.js` e o listener `controlling` fora do `waiting` em `web/src/components/useRegistarServiceWorker.js` (só recarrega se `isUpdate`). Decisão D-46.
- **Erros reais do cliente visíveis** (2026-12-29) — exceções não tratadas do browser/Electron, rejeições sem tratamento, falhas ao carregar chunks e erros de render deixam de existir só no ecrã: vão para o log JSONL do servidor com tag `cliente`. O cliente (`web/src/clientErros.js`, ligado no topo de `main.jsx`) ouve `error`, `unhandledrejection` e `vite:preloadError`; `ErrorBoundary` e `LimiteAdiado` (chunks do onboarding, player, sino, perfil) reportam no `componentDidCatch`, e uma falha de chunk é classificada como `chunk`. O envio (`reportClientError` em `web/src/api/client.js`) é `POST /api/client-errors` com `keepalive`, `credentials: "omit"` e sem `Authorization`; dedup por sessão e o relator nunca lança. O endpoint é público (uma exceção pode acontecer antes do login), tem rate limit de 30 pedidos/min por IP e grava com `log.error("cliente", ...)`. **Texto do utilizador não entra no log**, nos dois lados: o normalizador (`server/src/services/errosCliente.js`) e o relator puro (`web/src/lib/errosCliente.js`) fecham o tipo em `erro`/`promessa`/`chunk`/`react`, guardam só o primeiro segmento conhecido da rota (`/search` sim; `/u/nome`, ids e query não), tiram query/fragmento das URLs, redigem segmentos de rota e tokens JWT e limitam mensagem (300), stack (1000, 8 linhas), nome (60) e origem (160); campos extra são ignorados. Testes: `scripts/testar-erros-cliente.mjs` (50 verificações) e `server/test/client-errors.test.js` (5 testes com servidor real, log em `DB_DIR` temporário, sanitização e 429 no 31.º pedido). Decisão D-43.

### Língua / tradução

- **Interface inteira em português e inglês** — escolha nas Definições (Detalhe → Conteúdo), detetada do browser na primeira vez e memorizada. Tradução só do lado do cliente: o servidor não sabe o idioma do pedido e a chave é o próprio texto em português. Uma função pura (`web/src/i18n/traduzir.js`) é usada pelo contexto e pelo `api/client.js`, para as mensagens de erro do servidor também saírem traduzidas.
- **Auditor que garante que nada fica por traduzir** — `scripts/auditar-pt-por-traduzir.cjs`, no `npm test`. Apanha texto em JSX, atributos, strings e templates. **Já teve seis buracos**, e o pior foi **o `//` de um URL lido como comentário**, que apagava o resto da linha *com a aspa de fecho* e deixava o scanner a ler até ao fim do ficheiro: em `Settings.jsx` isso escondia **1207 linhas (73%)** e **477 linhas em todo o `web/src`**. A lição: "não há nada por traduzir" nunca é resposta suficiente — mutar, e desconfiar de um auditor que diz que está tudo limpo sobre um ficheiro que não conseguiu ler.

### Library / notas

- **Histórico por episódio** (2026-12-09, migração 14, `episode_history`) — o `progress` tem uma linha por título: acabar o episódio 12 avança a linha para o 13 e a data do 12 desaparece. A tabela nova guarda **uma linha por episódio** com `watched_at` e `duration` (segundos do episódio), e não se mistura com o `activity`, que é o feed social.
  - **A data é a do fim.** No player, o episódio entra pelo mesmo evento que já alimenta o feed (`recordActivity`); no diário, guardar uma entrada como terminada grava o `finishedAt` que a pessoa escolheu no formulário. O episódio 12 fica com a data dele quando o progresso passa ao 13. Rever o mesmo episódio atualiza a data, em vez de duplicar.
  - **Gravar o diário no mesmo dia não toca no histórico.** O formulário só tem o dia e envia-o ao meio-dia; se a pessoa já marcou a entrada como terminada e o dia não mudou, a hora exata que o player gravou fica. Só se cria ou move a linha quando o estado passa a terminado ou o dia de fim muda.
  - **A duração vem do progresso**, mas só quando a linha ainda aponta para o episódio que acabou. Avançar limpa `position` e `duration`; sem isto, o 13 herdava a duração do 12.
  - **O backfill vem do `activity`** (migração 14): quem já tinha episódios no feed não começa vazio. A duração antiga fica NULL — não foi medida. O export/import JSON leva a tabela, e apagar a conta limpa-a.
  - É a base para "episódios por mês", "a que horas vejo séries" e o plano de maratona. A **página `/history`** (2026-12-11) já os mostra: agrupados pelo mês **local** (o `tz` do cliente, não o de UTC), com data e duração por episódio, e barras dos últimos 12 meses. O resumo soma todas as linhas e o tempo por título. As barras por mês usam o tempo visto, não o número de episódios; o número de episódios fica no tooltip de cada mês. A página mostra uma barra por título, com o número de episódios e o tempo total. A lista mostra as 1000 mais recentes. A duração em falta fica "—" e o resumo diz em quantos episódios foi medida. Separador na Library (aba ao lado de «A minha lista»); o menu do perfil também tem um atalho. A aba mostra o histórico e o tempo visto no mesmo sítio. O `/stats` também lê estes dados no gráfico «Tempo por mês», ao lado dos gráficos da biblioteca; a nota diz em quantos episódios a duração foi medida.
- **Retoma por episódio** (2026-12-11, migração 15, `episode_progress`) — o `progress` tem **uma** posição por título: largar o 12 a meio e passar ao 13 perdia a do 12. A tabela nova guarda uma linha por episódio, escrita no mesmo `/api/progress/position` que o player já chamava. O `/api/progress/episode` devolve-a e o Details retoma nela; a posição do título fica como segundo recurso (e para quem já tinha lá uma posição antiga). Acabar o episódio, marcar como terminado no diário, apagar o título ou apagar a conta limpam a linha. Vai no export/import JSON e o seed de testes também a leva.
- **Nota rápida no cartão** — a tua nota (0-100) num badge no canto inferior-direito, com SVG de estrela, a partir do cache da library (sem pedidos extra).
- **Barra de nota visual nos cartões** (2026-12-28) — uma barra fina no topo do cartaz (`NotaBarra.jsx` + `notaVisual.js`): a largura é a nota em % e a cor vai do vermelho (1) ao verde (100), passando pelo amarelo (50). A escala é a mesma na Library, nos cartões do catálogo (`MediaCard`) e no perfil público; o número continua no badge do canto. Na Library e no perfil esse badge (`.card-rating`) passou a ter o estilo do `.card-score` (antes não tinha regra nenhuma). A barra é decorativa (`aria-hidden`), não apanha cliques e não anima com movimento reduzido.
- **Dar nota marca como visto** (2026-12-28) — a regra vive no servidor (`guardarItem` em `server/src/handlers/library.js`), para valer em todas as portas: um `score` numérico (1–100) grava `watched`, tira da watchlist e limpa «em pausa»/«abandonado»; `score: null` não marca nada e um `watched: false` explícito continua a desmarcar. A data de visionamento antiga não é reescrita quando o título já estava visto. `server/test/library-nota.test.js` cobre os seis casos; decisão D-34.
- **Atalho «o» na Library** (2026-12-28) — foca (Tab) ou passa o rato num cartão da grelha e carrega em `o`: abre um painel (`role="dialog"`) com a nota 1–100 (vazia = só marcar visto) que grava visto + nota; Escape fecha e Enter guarda. Há uma dica por baixo das listas. O atalho fica calado com um modal aberto, fora da grelha e quando se escreve num campo (`teclaNotaRapida`); Ctrl/Cmd/Alt são ignorados. `notaRapida.js` (puro) + `useAtalhoNotaRapida.js` (o `keydown` na window, porque a página `.jsx` não pode). `scripts/testar-notas.mjs` (102 verificações, 8 mutações).
  - **Bug apanhado ao ver o ecrã:** os cartões da Library desenhavam `{t}` (a função de tradução) em vez de `{titulo}` no `<h3>`, no `alt` e no cartaz sem imagem — os cartões ficavam **sem título**. Corrigido e coberto pelo `testar-notas`.
- **Filtros e ordenação da Library na URL** (2026-12-18) — `?filtro=vistos&tipo=filme&ordem=nota&direcao=asc&genero=Ação&vista=timeline`; os valores por omissão saem da URL. O estado vive em `web/src/library/urlLibrary.js` (ler/escrever puros, preservando parâmetros que não são da Library) e `useLibraryUrl.js` (muda com `replace`, para o "voltar" sair da Library em vez de desfazer filtro a filtro). Voltar de uma ficha repõe a vista filtrada. `scripts/testar-library-url.mjs` cobre leitura, escrita, valores inválidos e ligação à página.
- **Vista timeline** (2026-10-14, botão "Ver por data") — não havia histórico nenhum: a `library` só tinha `updated_at` e o `progress` tem uma linha por título.
  - **Migração 9: `watched_at`**, gravada quando `watched` passa a 1. **Não se preenche com `updated_at`** — seria dar a data do último toque a tudo o que já estava visto. NULL significa "não se sabe" e a interface diz isso.
  - **A regra de escrita tem três casos:** marcar como não visto apaga a data; marcar como visto pela **primeira** vez grava a de agora; **já estar visto mantém a data antiga mesmo que venha NULL**. O terceiro é o erro fácil — um `COALESCE` simples apagaria a data ao dar nota a um filme já visto.
  - A timeline **nunca** usa o `updatedAt` como data de visionamento; quem não tem `watchedAt` vai para um grupo "sem data" no fim, sem ponto na linha. O import/export leva a data (JSON `watchedAt`, CSV `visto_em`) e o import **não fabrica datas**.
  - Testes: `testar-timeline.mjs` (75 verificações) e `testar-timeline-fim.mjs` (com servidor a sério — os três casos só existem quando o SQL corre).

### Recomendações / descoberta

- **"Podias gostar" na Home** (2026-12-28) — uma row de sugestões a partir dos **géneros dos títulos com nota alta** (pessoal, 1–100), fora do catálogo genérico. O perfil (`server/src/services/gostos.js`, puro) pega nos títulos com `score >= 80` (mínimo 2; tipos que não sejam filme/série/anime ficam de fora) e soma o peso de cada género por tipo: `score - 79` (80 → 1, 100 → 21), para os títulos de que a pessoa gostou mais pesarem mais. O serviço (`server/src/services/recomendacoes.js`) converte os nomes guardados na biblioteca (traduzidos) em ids — `getGenreIds` no TMDB (EN + PT-PT + idioma pedido) e `mapaDeGenerosAnime` (lista do Jikan + `ANIME_GENRES_PT`) — e cruza os **dois** géneros mais fortes (E) no `/discover` do TMDB (`sort=rating`, votos mínimos do próprio `discover`) e no `/anime` do Jikan; se o par não der nada, tenta só o primeiro. Exclui tudo o que já está na biblioteca (visto, watchlist, em pausa…), alterna filmes, séries e anime e corta em 18 itens (`intercalar`). Rota `GET /api/library/suggestions` no `libraryRouter` (atrás do `requireAuth`; lê a biblioteca no momento do pedido); a Home carrega `PodiasGostar.jsx` em chunk adiado só com sessão (`usePodiasGostar`), e o título que entra na watchlist pelo `+` sai logo da linha (`useLibrary().getEntry`). Falha em silêncio (linha escondida) e uma fonte em baixo não tira as outras. Testes: `server/test/recomendacoes-gostos.test.js` (7 testes: pesos, ids, intercalar, TMDB + Jikan com fetch mockado, recurso ao 1.º género, exclusão, sem pedidos sem notas) e `scripts/testar-podias-gostar.mjs` (22 verificações, incluindo rota→handler→serviço e Home→gancho→API). Decisão D-38.
- **Calendário de estreias** (2026-12-09, `/calendar`) — o ecrã semanal com o próximo episódio das séries e animes que a pessoa vê ou tem na lista. Vem do `next_episode_to_air` do TMDB (só data, sem hora) e do `nextAiringEpisode` do AniList (com hora); por isso o TMDB fica marcado `dateOnly` e o AniList leva o instante. A lista monta-se no pedido, sem tabela nem cron: o servidor adormecido não perde nada.
  - **Cache de 6 h nos dois lados** — por título no servidor (para não repetir o TMDB/AniList a cada abertura) e por pessoa/idioma no cliente, que mostra a lista antiga antes de o backend acordar. Um pedido falhado mantém a lista guardada, em vez de deixar o ecrã vazio.
  - **Só entra quem importa:** títulos com progresso "a ver" e a watchlist; um título abandonado fica de fora mesmo que o progresso ainda diga "watching". O progresso ganha à watchlist e há um teto de 40 candidatos para a primeira abertura não fazer centenas de pedidos ao TMDB.
  - **As setas andam até 8 semanas.** A contagem decrescente é o cabeçalho do dia ("Hoje", "Amanhã", "Em N dias"); a hora só aparece no AniList, porque o TMDB não a dá. `scripts/testar-calendario.mjs` prova as contas de dias locais — a data sem hora não pode mudar de dia por causa do fuso.

### Visual / interface

- **Elenco de vozes e equipa técnica de anime na ficha** (2026-12-18) — as consultas AniList pedem `staff`, `studios`, `characters` e `voiceActors`. O servidor separa `cast` (elenco de vozes real: personagem + voice actor principal, japonês quando existe) de `crew` (equipa técnica/staff), além de `directors` e `studios`. A ficha mostra `CreditosAnime` em dois blocos: Elenco de vozes (foto e nome do personagem, nome e foto do voice actor) e Equipa técnica (Realizadores, Estúdios e Outros créditos). A cache `anilistmeta:v3:` evita ler a v2, onde `cast` era staff; se a AniList falhar, a v2 ainda serve para a equipa técnica e o id/banner antigos continuam a servir. `scripts/testar-creditos-anime.mjs` cobre a normalização e a ligação à ficha.
- **Página de pessoa e créditos clicáveis** (2026-12-18) — `/person/:source/:id` (`tmdb` para filmes/séries, `anilist` para anime) com foto, funções, nascimento, local, biografia e filmografia. O servidor tem `GET /api/person?source=...&id=...`; o TMDB usa `/person/{id}` com `combined_credits` (junta ator e equipa técnica no mesmo título, ordena por popularidade e traz a filmografia completa, sem limite de 40) e o AniList usa `Staff(id)` com `characterMedia` e `staffMedia` (só anime com id do MAL, filmografia sem limite de 40), paginando as duas ligações em lotes de 4 páginas de 25 cada (até ~200 títulos únicos por lote): o lote inicial traz a ficha e as 4 primeiras páginas, e quando o "Ver mais" esgota a lista carregada o cliente pede o lote seguinte (`/api/person?...&page=5`, `9`, ...) e junta-o sem duplicar títulos (`useFilmografiaPessoa` + `juntarFilmografia`), até a AniList deixar de ter páginas. Cada entrada leva `creditTypes` (`cast`/`crew`) e a página tem filtros por tipo (filmes/séries, com `isMovie` no anime) e por papel (elenco/equipa técnica) e um botão "Ver mais" (24 cartões de cada vez, reposto ao mudar de filtro). Os filtros vivem no URL em português (`?tipo=filme|serie&papel=elenco|equipa`, omissão fora da URL) através de `useFiltrosFilmografia`/`urlFilmografia.js`, para voltar atrás sem os perder e partilhar a página já filtrada. Ao abrir uma pessoa a partir de uma ficha, os links dos créditos guardam no `state` do react-router o caminho e o título de origem (`LinkPessoa` + `useOrigemFicha`); a página de pessoa valida esse estado (`lerOrigemPessoa`) e mostra "Voltar a [título]" para regressar à ficha. Os realizadores de anime excluem `Art Director`, `Director of Photography` e `Animation Director` (mantêm `Assistant Director` e restantes cargos de direção); a cache `anilistmeta:v5:` invalida a v4 e filtra os realizadores antigos ao ler como recurso. Os créditos de anime ligam ao voice actor/staff no AniList; os créditos de filmes/séries (`CreditosFilme`, novo na ficha) ligam ao TMDB: elenco, realizadores (`credits.crew` com `Director`/`Co-Director`), criadores (`created_by`), argumentistas (departamento `Writing`), produtoras/estúdios (`production_companies`) e equipa técnica. Os dois lados têm um bloco de Argumentistas e um botão "Ver toda a equipa" (10 nomes visíveis; a equipa do TMDB vem completa e a da AniList traz os 25 primeiros nomes por relevância). `scripts/testar-pessoa.mjs` e `scripts/testar-creditos-anime.mjs` cobrem as normalizações, os limites, os IDs dos créditos e as ligações da interface.
- **Acento sempre legível** — o problema era real: dois presets de oito não passam para texto normal (`#c90303` dava 3,30:1 e `#e50914` 4,20:1).
  - A solução é **uma variável**, `--accent-text`, calculada em `SettingsContext.jsx` com o `shade()` que já existia. `styles.css` fica com `#dc5b5b` fixo — exatamente o que `shade('#c90303', 0.35)` dá — para o ecrã de arranque ter a cor certa antes de o React montar.
  - `#dc5b5b` dá **5,36:1** sobre o fundo da página e **4,84:1** sobre a superfície de um cartão (AA para texto normal é 4,5:1). O acento inteiro continua nos 3,30:1.
  - **Texto sobre o acento inteiro tem de ser escuro, e é:** os botões com acento no fundo põem `#fff` ou `--bg-main`. **Nenhum usa `--accent-text` sobre `--accent`** (daria 1,3:1). Bordas e fundos ficam com a cor cheia.

### Estatísticas / perfil

- **Saúde das fontes** (2026-12-11, migração 16, `play_sessions` + `POST /api/stats/session`) — uma linha por sessão do player **nativo**, não por evento: `start_ms` até ao primeiro `playing`, `stalls` (esperas > 1,5 s, sem contar a primeira), `watched_s`, `episode_duration_s` e `finished`. A tabela em `/stats` mostra a mediana do arranque, as travagens por sessão e a taxa de conclusão dos últimos **90 dias**, com no máximo 2000 linhas. **As fontes em iframe não entram**: não há eventos para medir, e uma linha sem dados seria pior do que nenhuma. Não sai no export e é apagada com a conta.
- **Mapa de calor de atividade por dia** (o `heatmap` do GitHub) — as datas já existiam na `library` e na `progress`. SVG à mão, abaixo de 4 KB. Feito em 2026-10-13.
- **Décadas** — a API já devolvia `decadas` desde sempre e nada o desenhava (só o número da "década favorita").
- **Hora do dia** — sai do `updated_at`, mas o servidor pode estar em UTC. Por isso devolve `horasUtc` (24 baldes) e **o cliente roda o histograma**: um histograma rodado é exato e custa 24 números em vez de milhares de datas.
- **Metas e desafios** (2026-10-14, `/achievements`) — "50 filmes este ano" com anel de progresso, e desafios como "um filme de uma década que ainda não viste".
  - **A meta conta o que MARCASTE COMO VISTO neste ano, não o que viste** — e os textos dizem "marcaste". Desde 2026-12-28 conta pela `watched_at` (a data em que marcaste como visto; migração 9, 1.5.3), com recurso ao `updated_at` nos títulos antigos sem `watched_at` (`anoDeMarcado`): dar nota hoje a um filme marcado como visto em 1998 conta em 1998. O top do ano do cartão de partilha (`melhoresDoAno`) usa a mesma regra e a nota do ecrã diz isso. Filmes na watchlist não contam (`watched = 0`). `scripts/testar-metas.mjs` cobre o caso e o recurso; decisão D-35.
  - **O alvo é escolha da pessoa** (10/25/50/100/200/365), na coluna `meta` (migração 8). A lista de valores é do servidor e a interface lê-a da resposta — escrever os números no JSX mostrava um botão que o servidor recusa com 400.
  - **O ano é do cliente:** o servidor manda três anos em UTC e o cliente escolhe o dele com o relógio de casa, senão as 00:30 de 1 de janeiro reiniciavam a meta na hora errada.
  - O desafio das décadas é **só contar** (1930 até à década corrente), sem ir ao TMDB: não sugere filmes, que era a opção mais cara e podia falhar. `AnelMeta.jsx` em SVG; geometria em `metas.js`; `testar-metas.mjs` (86 verificações).
- **Cartão de partilha em imagem** (2026-10-14, fim do `/stats`) — um cartão do teu ano, por link de download (`meida-<ano>.png`), sem IPC: funciona no site e no desktop.
  - **As fontes são web fonts** (Manrope e Archivo). No `document.fonts` havia pesos `unloaded` e o canvas **cai para a fonte do sistema em silêncio**; `carregaFontes()` pede cada peso pelo nome, porque `fonts.ready` não espera por pesos que ninguém desenhou.
  - **`escalaRetina()`** cria o canvas grande e o `ctx.scale()` reduz as coordenadas (dpr limitado a 3 — a 4 dava 23 megapíxeis).
  - **O que rebenta tudo:** um `drawImage` de um host sem CORS deixa o canvas "tainted" e o `toBlob()` lança `SecurityError`. O CDN do TMDB e o do MAL mandam `access-control-allow-origin: *`, mas só se pedir a imagem com `crossOrigin="anonymous"`, posto **antes** do `src`.
  - O canvas vive em `display: none` — com `width: 0` o PNG saía de 0 bytes. Os números são **todos deste ano** e os cartazes são **só filmes**, para não contar uma coisa e mostrar outra.
  - **`statsFor` passa as linhas CRUAS do SQLite** (`media_type`, `updated_at`) mas as funções de `metas.js` esperam a forma de `listLibrary` (`type`, `updatedAt`). Sem o `toApi` contava **zero, sem erro nenhum**, com o build e 86 testes a passar — nenhum executa SQL. Daí `testar-cartao-fim.mjs` arrancar o servidor a sério.

### Multi-utilizador / social

- **Preferências de notificação por tipo** (2026-12-18) — quatro interruptores em Definições → Perfil → Notificações: respostas, gostos, novos seguidores e menções. Ficam em `users.meta.notificacoes` (o mesmo JSON das metas, sem migração) e são lidas por `criarNotificacao` **antes do `INSERT`**, para valerem em todos os caminhos de escrita. Desligar um tipo não apaga avisos antigos; só impede avisos novos. `GET/PATCH /api/notifications/preferences`; `scripts/testar-notificacoes.mjs` cobre os quatro tipos e confirma que um tipo desligado não cala os outros.
- **Discord Rich Presence** — título, `S1E2`, `12:34 / 45:00` e cartaz no perfil do Discord. Protocolo RPC à mão em `electron/discord-presence.cjs`, zero dependências, sem servidor nem API paga. Interruptor em Definições → Discord. Só no desktop; nos iframes só se sabe que a fonte foi escolhida.
- **Perfis e listas públicas** — `/u/:username` com biblioteca e listas, privacidade à escolha, seguir utilizadores e pesquisa de pessoas (`/users`).
- **Comentários por episódio** — respostas a respostas, gostos e minuto no vídeo.
- **Compara as tuas notas** (`/compare`) e **Comparar avaliação** (`CompareRating`).
- **Watch Party: o host manda na reprodução (2026-12-28)** — o servidor aceitava `nav`, `hello` e `event`, mas o cliente envia `playback`, `session` e `sync-request`; esses davam **400 «Evento nao permitido.»** (engolido no `.catch(() => {})`), por isso o play/pausa/seek e a sessão nunca saíam do host. Além disso o `hello`/`sync-request` iniciais saíam antes de o stream abrir (403), o `hello` não era entregue ao `useWatchPartySync` (a sessão nunca era respondida) e o campo de entrada do código tinha `maxLength={5}` para um código de 8 caracteres. Agora: `KIND_ALLOWED` com os `kind` reais e validação de `playback`/`session`; `hello`/`sync-request` depois de o stream abrir e em cada reconexão; `useVideoSync`, `useEmbedSync` e `useWatchPartySync` com **o host como referência** (só ele emite `playback`/`session` e responde a `sync-request`/`hello`; o convidado aplica e, se o player dele mexer sozinho, pede o estado para voltar ao ponto do host); `maxLength={12}`; texto do painel atualizado (PT/EN). Ver D-36. `testar-watchparty-seguranca.mjs` 60 OK (inclui guarda estática dos `kind` e eco real de `playback`/`session`/`sync-request` com payloads inválidos recusados), `testar-embed-sync.mjs` 106 OK; verificado no browser com dois clientes (normal + incógnito) contra o servidor local: entrar com o código de 8 caracteres, lista de membros, navegação do host a seguir no convidado e, com os ganchos reais + `<video>` simulado, play=0,4 → pausa do host=1,25 (convidado parou em 1,25) → play=1,3 (convidado retomou) → pausa do convidado volta ao ponto do host → seek do host=3,4 no convidado.
- **Watch Party: o papel de host passa ao membro mais antigo (2026-12-28)** — a sala passou a guardar `host` no servidor (o `clientId` de quem a criou) e cada `members` leva `host` em cada membro e `youAreHost` só para o próprio (os ids de cliente não saem na lista). Quando o stream do host fecha e ficam membros, o primeiro na ordem de entrada do `Map` (um reconnect com o mesmo `client` não muda a posição) herda o papel e todos recebem a lista nova; o antigo host que volta já não é host. O `WatchPartyContext` aceita o papel que o servidor manda, quem perde o papel pede `hello` + `sync-request`, o novo host publica logo o estado atual (`useVideoSync` com o vídeo carregado, `useEmbedSync` no VidRift e a sessão no `useWatchPartySync`) e o painel marca quem é o host com a etiqueta `host`. Ver D-37. `testar-watchparty-seguranca.mjs` 77 OK (inclui a herança real com três membros: Ana sai → Bruno; Bruno sai → Carla; a Ana que voltou depois não passa a host), `testar-wp-ip.mjs` 13 OK, `testar-embed-sync.mjs` 106 OK, `npm --prefix server test` 152 OK, `npm run build` OK.

### Player / visual

- **"Ainda estás a ver?" na maratona (2026-12-15)** — depois de 3 episódios abertos sozinhos em autoplay, o fim do episódio pergunta **Ainda estás a ver?** com **Continuar a ver** e **Parar**, em vez da contagem de 5 s. A conta vive no `Details` (`autoplaySeguidos`, limite `LIMITE_AUTOPLAY = 3`, prop `pedirConfirmacao`); escolher outro episódio/título, **Ver agora** ou **Continuar a ver** recomeçam a contagem. O `HlsPlayer` só mostra o aviso (`.player-maratona`, reutiliza o overlay `.player-proximo`), e `onProximo(true)` distingue o avanço automático do manual. Verificado no browser local (anime 16498): 1→2→3→4 automáticos, aviso no fim do 4.º; **Parar** fica no episódio 4; **Continuar a ver** passa ao 5 e o fim seguinte volta a mostrar a contagem de 5 s.
- **Player ao nível do cinejoy** — saltar 10 s para trás/frente na barra (conta pura em `tempoPlayer.js`), engrenagem com um painel único de definições: **velocidade** de 0.25x a 2x em passos de 0.25 (o botão da barra continua a ciclar 0.5/1/1.5/2), **encaixe** (original/preencher/esticar), **brilho** 50–150% e **temporizador de sono** (15/30/45/60 min; pausa o vídeo no fim e conta o tempo de relógio, não o do vídeo). **Fontes** tem botão próprio na barra (`SourceMenu.jsx`, o "Servers" do cinejoy): lista os providers e troca sem sair do player; esconde-se com menos de 2 fontes e no telemóvel (o seletor fora do player fica). Com o temporizador ligado fica um chip com o tempo que falta ao lado do tempo do vídeo. A velocidade, o encaixe e o brilho ficam lembrados no browser (`meida:velocidade`, `meida:aspeto`, `meida:brilho`); o temporizador não persiste. Os ganchos (`useVelocidade`, `useAspeto`, `useTemporizadorSono`) guardam o `localStorage` e os efeitos; o `PlayerSettings.jsx` só desenha. `testar-player-melhorias.mjs` cobre a conta, o painel, o CSS e as traduções — e as regressões da ronda de 2026-12-15.
- **Player: fontes, mini-player, próximo episódio, biblioteca e gestos (2026-12-15)** — cinco melhorias feitas na mesma ronda:
  - **Trocar de fonte sem perder o minuto:** o `HlsPlayer` guarda o segundo atual num `tempoVivoRef` (`timeupdate`/`seeked`); o clique no menu Fontes ou no seletor externo passa a posição ao `Details` (`posicaoTroca`/`startAtEfetivo`). O iframe continua sem controlo de tempo (cross-origin), mas a posição fica para quando se volta a uma fonte nativa. Verificado no anime 16498: 42,1 s → MegaPlay iframe → voltar ao nativo → 42,3 s. No mesmo passo, o `useProgresso` deixou de consumir o `?t=` antes de os detalhes chegarem e o `HlsPlayer` aplica um `startAt` que chega depois dos metadados (a retoma vinda do mini-player perdia-se).
  - **Mini-player global:** `MiniPlayerProvider`/`MiniPlayer` no topo da app, com o mesmo `HlsPlayer` em modo `mini` (mesmo motor HLS, legendas e recuperação de erros) e uma barra compacta (`MiniBarra`). Ao sair de uma ficha com vídeo nativo recente (>3 s e progresso há menos de 15 s), o player passa para um canto; continua a guardar o progresso e "Abrir na ficha" volta a `/details/:tipo/:id?s=&e=&t=` no mesmo segundo. Só abre em fontes nativas (num iframe não há acesso ao tempo). Verificado: 77,7 s → mini retomou em 78,4 s a tocar em 1920×1080; fechar funciona; abrir a ficha retoma no tempo.
  - **Próximo episódio:** no evento `ended`, o player nativo mostra "Próximo episódio em 5 s" com **Ver agora** e **Cancelar**; usa o `nextEpisodePos()` (inclui mudar de temporada em séries e o episódio global dos animes) e não aparece em filmes nem no último episódio. Verificado no anime 16498: 5 s → 4 s e o episódio 2→3 sozinho; "Ver agora" passou do 1 para o 2.
  - **Biblioteca dentro do player nativo:** `PlayerLibraryMenu` (canto superior direito do player) lê e grava o mesmo `libraryItem`/`saveLibrary` da ficha: watchlist, visto, nota 1–100 e "Terminei o episódio {n}" no meio do vídeo. Verificado com conta de teste local: watchlist, nota 85 e diário guardados; o popup cabe no ecrã quando o player está à vista.
  - **Gestos no telemóvel:** `usePlayerGestos` (duplo toque esquerda/direita = −10 s/+10 s; deslizar vertical na metade esquerda = brilho por véu preto; na direita = volume) com o toque simples adiado 280 ms para não pausar antes de se saber se é duplo toque; o `onClick` ignora o clique sintético. Verificado com eventos de toque sintéticos: 100,3→110,3 s (+10 s), volume 0,2→0,57, brilho 77% e véu; toque simples alterna play/pausa uma vez; duplo toque à esquerda 100,6→90,6 s.
  - `testar-player-melhorias.mjs` passou a 188 OK (inclui as cinco melhorias, higiene e mutações); `testar-hls-attach` 21 OK, `testar-ganchos-deps` 2, `testar-solid` 2, `testar-i18n` 38, `auditar-pt-por-traduzir` limpo e build OK.
- **Ronda de qualidade do player (2026-12-15)** — três defeitos reais medidos no filme 598:
  - **O 429 que calava o vídeo:** `adminRouter` é montado em `/api` e `adminRouter.use(rateLimiter(30, 15 min))` sem caminho limitava **todas** as rotas `/api/*` (e a chave `ip + req.path` fazia o contador subir por URL, não por utilizador). O vídeo faz >30 pedidos `/api/proxy` (vídeo + áudio + playlists) e ao 31.º recebia 429. Passou a `adminRouter.use("/admin", ...)`; `scripts/testar-rate-limit.mjs` secção 3 cobre (40 pedidos a `/proxy` passam, `/admin/seed` continua limitado por IP).
  - **O filme abria em 360p:** o `hls.js` com `startLevel=-1` testa a largura de banda no primeiro fragmento em 360p e só subia a 1080p aos ~6 s. Em `useHlsEngine.js`: `testBandwidth: false` + `abrEwmaDefaultEstimate: 10_000_000` (o 1080p do fornecedor pede 8,13 Mbps); medido: 1080p aos 0 ms, sem pedir segmentos 360p/720p. O ABR continua a descer sozinho se a rede não aguentar.
  - **Barra e painel:** em ecrãs até 900 px a barra compacta (esconde PiP e velocidade, sem slider de volume, botões 32 px, gap 0); até 560 px saem o mudo, o tempo total, as fontes e o gap; até 420 px botões de 30 px e chip do sono só ícone; até 340 px saem os ±10 s. Medido a 320/360/390/480/560/561/700/768/902/1024/1440 (com e sem chip do sono): 0 px de transbordo. O painel de definições cabe no player (`max-height: min(62vh, 480px, calc(47.5vw - 100px))`; a 902 px cortava 13 px no topo) e até 700 px abre `fixed` centrado no ecrã (o bloco do `@media` tem de vir **depois** das regras base, senão perde a largura e a altura). O indicador de buffering passou de glifo `⟳` a anel CSS e limpa também no evento `playing`.
  - **A tranca manual cobre todos os caminhos:** o timeout já respeitava a escolha manual, mas o health-check (`usePlayerFallback`) e o erro fatal do HLS (`Player.onErroNativo`) ainda trocavam de fonte sozinhos; agora ficam na fonte escolhida. No player nativo, uma falha fatal passa a mostrar «{fonte} falhou» e **Tentar de novo** dentro do player (antes o aviso só existia no ramo iframe e, no nativo, não aparecia nada; o `HlsPlayer` remonta com `reloadKey` na `key`).
  - **Manifesto fatal preso em 0:00:** quando o manifesto HLS falhava (ex.: proxy 404/403), o `useHlsEngine` chamava `startLoad()`, que não volta a pedir o manifesto; o vídeo ficava preso sem erro nem troca de fonte. Agora erros de manifesto vão direto para `onErro` (o hls.js já fez as repetições do `loadPolicy`). Verificado a forçar um 404 no proxy: aviso em 203 ms, sem trocar de fonte (manual), e **Tentar de novo** voltou a tocar em 1920×1080 em 621 ms. `testar-hls-attach.mjs` ganhou o cenário G e uma mutação; `testar-player-melhorias.mjs` cobre a tranca manual e o aviso nativo (158 OK).
- **Legendas do utilizador e presets** (2026-12-11) — o menu das legendas aceita **SRT, VTT e ASS até 2 MB**, até **4 por episódio**. A conversão para VTT é pura (`web/src/lib/legendasProprias.js`; o SRT é reescrito com a linha do tempo, o ASS tira o estilo do `Dialogue` e converte cores BGR). O ficheiro fica no **IndexedDB do browser**, não no servidor: o PT-PT não está no OpenSubtitles e o servidor não tem por onde o adivinhar. O atraso do servidor não se aplica a uma legenda local (o URL é um `blob:`; pôr-lhe `?atraso=` dava um URL inválido). O balde do IndexedDB tem 2 MB e o `useLegendasProprias` revoga os URLs ao mudar de episódio.
- **Presets de legendas** (2026-12-11) — "Filme", "Anime", "Fundo claro" e o que a pessoa guardar ("Guardar como", nome até 24 caracteres, até 8 presets). Um preset guarda os seis valores de uma vez (`subPresetGuardado`), em vez de um patch por campo; aplicar é um `update` só. Ficam nas definições locais.
- **Sub/dub por episódio** (2026-12-11) — o catálogo do Anikoto **já guarda `{ sub, dub }` por episódio** no `embed_ids` (uma chamada por série, depois cache no SQLite). O `/api/anime/audios` lê-o e a lista de episódios mostra uma etiqueta SUB/DUB. Não se sonda episódio a episódio: seriam 24 pedidos por temporada contra um limite de 60 por 2 minutos. Se o título não estiver no catálogo, não aparece etiqueta — "não se sabe" não é "não tem".
- **Lembrar a fonte escolhida** — `settings.lastSource` por tipo (filme / série / anime). Ao mudar de episódio, o `Player` arranca nessa fonte se ainda existir e não estiver morta; senão cai na primeira viva.
- **Mostrar o estado das fontes** — as mortas ficam riscadas com a etiqueta "em baixo" e o `Player` salta-as na escolha automática.
- **Avisar no Watch Party quando a fonte não sincroniza** — nas fontes em iframe aparece um aviso na barra da sala e na página do título: o `postMessage` não atravessa o cross-origin. O aviso diz que Torrents e "Sem anúncios" sincronizam, em vez de parecer que a app está partida.
- **Picture-in-Picture** — botão no player (`requestPictureInPicture`), com saída por `exitPictureInPicture`. Onde o browser não suporta, o erro é ignorado em silêncio. Feito na 1.6.2.
- **Aparência das legendas** (`SubtitleMenu`) — tamanho, fonte, contorno (nenhum/sombra/contorno/realçado), cor do texto, cor e **opacidade do fundo**. A opacidade é a da **caixa**, não a do texto: a meia opacidade alivia o fundo em vez de apagar a legenda. Quem tinha uma definição antiga ganha a conversão uma vez (1 → 0,6, o aspeto de antes); a chave `subCorFundo` é a marca de "já migrou". Tudo em variáveis CSS (`--sub-*`) postas no `<video>`.
- **Acabamento do player e do menu das legendas** (1.8.0) — o popup passou a ancorar à **barra** e não ao botão (`right: 10px`, `.sub-cc`/`.pc-qual` `static`): com os 268 px novos, ancorado ao botão saía pela esquerda do ecrã num player estreito. Opção escolhida com pill do acento e ✓, `<select>` com setão SVG, opacidade e atraso em linha própria (o nome "Opacidade do fundo" era cortado pelo slider de 96 px). Na barra: seek com transição de altura, bolinha de 13 px com anel escuro, botões com `:active` e volume escondido abaixo de 560 px. Ver `web/laboratorio/` (só em dev).
- **Real-Debrid** — token em Definições; torrents em cache no RD reproduzem logo. Sem cache, cai para o WebTorrent local. Badge "⚡ Debrid", filtro só cache e os instant no topo. Rotas `/api/debrid/*`.
- **Multi-provider de torrents** — agregador no backend (`server/src/services/providers/`) que junta Torrentio + YTS. Adicionar um provider = criar um ficheiro na pasta `providers/` e registá-lo no `index.js`. Badge da fonte em cada torrent.
- **Links para sites externos** — abrir no RidoMovies (slug exato por série/época/episódio ou filme) e pesquisa no Google quando os providers internos falham ou a pedido.
- **P2P que começa logo** — em vez de esperar pelo ficheiro inteiro (`ready`), resolve nos `metadata` e vai buscar as peças de que precisa. Peças priorizadas com `torrent.critical`, janela de 8 MB a partir da posição de leitura. Torrent sem seeds dá erro em vez de esperar para sempre (`torrentEngine.js`, `stream.js`).
- **Anikoto como fonte extra de anime** (`anikotoapi.site`) — apanha episódios que o MegaPlay não resolve na rota `/ani/`. O `embed_url` é o próprio **MegaPlay por `/stream/s-2/{id}`**: o mesmo site por um caminho que resolve títulos diferentes. Aparece **depois** das providers normais e nunca as substitui.
  - Endpoints `/recent-anime?page=N` e `/series/{id}`; a chave é o `embed_url.sub/dub` de cada episódio, não `ani_id`; `mal_id`/`ani_id` vêm como texto, com `""` nos que não têm.
  - Catálogo em SQLite (`anikoto_series`, migração 7) com rasteio incremental: 2 páginas ao arrancar, mais 3 por título desconhecido, com 1,4 s de pausa. Separar "catálogo conhecido" de "embeds buscados" guarda ~100 títulos por página com 1 pedido, em vez de pedir `/series/{id}` a todos.
- **MegaPlay nativo, sem iframe** — o `getSources` dá as legendas em `.vtt` e o vídeo num campo `enc` cifrado (AES-CBC, chave e IV em texto simples no `newclient.min.js`); descifra-se e reproduz-se com o nosso player. Ganha legendas escolhíveis, play/pausa que sincroniza no Watch Party e posição no "Continua a ver".
  - Entra como **entrada separada** ("MegaPlay (nativo)"), ao lado do iframe. Se não conseguir desencriptar, devolve `native: false` e o `Player` cai no iframe da mesma fonte — a falha é invisível.
  - `getSources` exige `Referer`, o `data-id` está na página (não no URL), e `/ani/` e `/mal/` resolvem títulos diferentes — só `/ani/` entra, para não duplicar.
- **Saltar a abertura e o fim** — o `getSources` devolve `intro` e `outro`, e **`{start: 0, end: 0}` quando o episódio não tem fim**. Sem o filtro, o botão aparecia aos 0 segundos de qualquer episódio. Também vem `undefined` quando `native` é `false`.
  - A decisão está em **`pularIntro.js`**, toda pura: uma janela só vale se `Number.isFinite` nos dois lados e `end - start >= 1`, e o salto é limitado ao fim do vídeo. Com o Autoskip ligado salta sozinho uma vez, sem botão.

### Providers de anime

- **Embeds: fontes novas, ordem viva/morta e fonte ativa certa** (2026-12-18) — o **VidRift** e o **VixSrc** entram como fontes de filmes/séries (e o VidRift também em anime, na rota AniList com `sub=pt` e `dub=1` no dub). Medidos no Edge headless: Fight Club a 720p, Game of Thrones S1E1 a 720p e One Piece ep 1 a 1080p, com a duração certa (8348 s, 3696 s, 1478 s); o VidRift tem qualidades, servidores, legendas PT e troca de fonte dentro do jogador, e o VixSrc usa o acento da app (`primaryColor`/`secondaryColor`). O `VidLove`, o `VidAPI` e o `MoviesAPI` continuam no fim (podem voltar), mas o health-check passa a testar o `MoviesAPI`, aceita o 403 `Embed this page in an iframe.` do VidRift como player vivo (só no domínio exato `embed.vidrift.net`; outro 403 continua morto) e usa a cache `provider-health-3` para não mostrar a lista velha. O `SourceSelector` põe as fontes vivas primeiro e as mortas no fim (`ordenarFontes`), marca a fonte que o `Player` está mesmo a usar (`active`, sincronizada por `onFonteAtiva` também no auto-fallback) e a fonte inicial ignora uma fonte guardada que tenha morrido (`fonteAtivaInicial`); com o autoplay desligado o VidRift recebe `autoplay=0` (o `false` era ignorado). `scripts/testar-embeds.mjs` cobre tudo.
- **Embeds: progresso e Watch Party por postMessage (VidRift/VixSrc)** (2026-12-18) — os players em iframe passam a usar os eventos `postMessage` para gravar o progresso (`Continua a ver`) e sincronizar o play/pausa/seek no Watch Party. Novo `web/src/lib/embedSync.js` (puro): valida o domínio exato (`embed.vidrift.net`/`vixsrc.to`, só `https`), normaliza as mensagens do VidRift (`vidrift:progress`, `paused`, `unpaused`, `ended`, `state`) e do VixSrc (`PLAYER_EVENT` no formato do invólucro e no direto), decide os comandos e tem o registador de progresso (a cada ~5 s, forçado ao pausar/saltar/fim, sem repetir o mesmo par) e o `startAt` do VixSrc no URL. Novo gancho `useEmbedSync.js` só aceita mensagens cujo `source` é o iframe ativo e o `origin` é exatamente o do URL, envia sempre com esse `origin` (nunca `*`), pede `vidrift:get-state`/`resume` ao carregar e quando chega o `startAt`, responde a `sync-request` (repetido em 0/600/1500/3000 ms) e aplica `playback` remoto no VidRift; o VixSrc **só emite eventos** (o embed não tem ouvinte de mensagens), por isso não obedece a comandos remotos. O `Player` liga o gancho (`iframeRef`, `active`, `startAt`, `onProgress`, `reloadKey`, `montado: arrancado && !isNativoPronto`), a ficha esconde o aviso do Watch Party nas fontes VidRift e o painel passa a mencionar o VidRift. `scripts/testar-embed-sync.mjs` cobre tudo. Confirmado no browser: o VidRift recebe `pause`/`resume`+`play` e responde com `paused`/`unpaused`/`progress`; o VixSrc emite `PLAYER_EVENT` com o `origin` e o `source` certos; trocar VidRift→VixSrc leva `startAt` da posição reportada pelo iframe e voltar ao VidRift retoma nesse ponto. Ao trocar de fonte, o `tempoVivoRef` antigo do nativo é limpo para a retoma não usar um tempo desatualizado. Com o autoplay desligado, a app mostra o botão "Carregar vídeo" e só monta o iframe depois do clique; no VidRift o URL leva `autoplay=0` e o player fica em `paused: true`. No VixSrc o URL leva `autoplay=false`, mas o player interno dele chama `seek`/`play` no `ready` e começa a tocar mesmo assim quando o iframe é montado — não há parâmetro de URL que o segure; o botão "Carregar vídeo" é o que evita o arranque automático nessa fonte.
- **Adblock dos novos embeds (VidRift/VixSrc)** (2026-12-18) — medido no iframe do Player com o Edge headless (pedidos de rede reais; o clique no centro do iframe do VidRift abria `s8ey.com/afu.php`): entraram para `AD_HOSTS` do `electron/adblock.cjs` o script de anúncios do VidRift (`ew.kappascurrane.rest`, fallback `oe.sebundydis.com`), os popunders/tracking que ele carrega (`eryngosseamrog.cyou`, `eideticappealsoreodon.cfd`, `intellipopup.com`, `usrpubtrck.com`, `yamaexchange.com`, `s8ey.com`) e os do VixSrc (`spbgc.com/tag.min.js`, `my.rtmark.net`, `bef77.com`, `analytics.vixcloud.cc`). Os CDNs de vídeo/legendas (`hscow.com`, `darkbright6.top`, `grey58.top`, `vix-content.net`, `vixsrc.to`) ficaram em `NEVER_BLOCK`; `scripts/testar-adblock.cjs` cobre os dois lados. Verificado no Electron (janela escondida, `installAdBlock` real, Player dentro da app, com clique real no centro do iframe): o VidRift bloqueou `kappascurrane.rest` e `sebundydis.com`, não abriu popup e o vídeo continuou (7,3 s → 11,3 s → 16,3 s); o VixSrc bloqueou `analytics.vixcloud.cc` (2 pedidos) e `spbgc.com`, não abriu popup e o vídeo continuou (5,4 s → 9,4 s → 14,4 s), com os segmentos de `vix-content.net` a passar.
- **Legendas de anime em português** (1.9.1) — o URL do MegaPlay (`/stream/ani/{anilist}/{ep}` ou `/stream/mal/{mal}/{ep}`) dá o id e o episódio; a AniList dá `idMal`, título, ano e formato; o TMDB/IMDb e o OpenSubtitles dão as faixas PT-PT (o `pt` sozinho devolve zero; o PT-BR não é usado). Sem IMDb, procura por título+ano (o `year` evita o live-action homónimo). Cache de 30 dias nos metadados; prazo de 6 s no OpenSubtitles. A temporada vem do nome da temporada no TMDB (AoT S2, Demon Slayer Entertainment District) ou do título (`Season 2`/`2nd Season`/`Second Season`); sem match, 1 (One Piece/longas, com episódio absoluto). **Partes 2+** são saltadas para não dar a legenda da parte 1.
- **Health-check do nativo separado do iframe** — o `probeNativo()` segue o mesmo caminho do player (página → `data-id` → `getSources` → desencriptar o `enc` e confirmar que sai JSON). As duas entradas do MegaPlay têm estado próprio, apesar de partilharem o URL; sem isto, a página responder 200 dava "ok" às duas.

### UX / fluxos rápidos

- **Barra de navegação em baixo no telemóvel** (2026-10-15) — Início, Pesquisa, Biblioteca, Perfil e "mais".
  - **O problema estava medido:** a pílula de cima tem **395 px** e o telefone mais comum tem **365 px** úteis — "Início" começava em x = −8. Pior: os quatro botões fixos (`z-index: 70`) estavam **em cima** dela (`z-index: 60`), e ao tocar no sino respondia o botão de ecrã inteiro. Depois da barra, a pílula ficou com 149 px e os quatro botões `display: none`.
  - **Os dois limites são o mesmo número, de propósito (720).** Esconder os botões a 700 e mostrar a barra a 720 deixaria uma faixa de 20 px com os dois. O teste lê os dois números **do CSS** e compara-os.
  - **Só por CSS**, não por `useState` com `window.innerWidth` — um listener de resize acende e apaga o separador enquanto o dedo arrasta.
  - A folha do "mais" é `role="dialog"` com `aria-modal`; fecha pelo fundo, pelo X, pelo Escape, e navegar também fecha. O separador aceso pinta o ícone com `--accent-text` e deixa o texto branco (3,3:1 seria o acento inteiro). `padding-bottom: env(safe-area-inset-bottom)` e `.app { padding-bottom: 56px }`.
  - **Os rótulos vivem no JSX**, não no ficheiro puro: `navBaixo.js` tem os `id` e os `para`, os textos estão em `t("...")`, que é o único sítio que o auditor sabe ler. O teste confere que cada `id` tem o seu `t("...")`.
- **Onboarding nos primeiros 60 segundos** (2026-10-15) — importar de MAL, Letterboxd ou CSV, escolher géneros e cor, para o perfil nascer cheio.
  - **Mostra-se a quem está VAZIO, não a quem se registou há pouco.** A condição é `count === 0` do `LibraryContext`, e `null` significa *ainda a carregar* — que **não** é zero. Mostrar o wizard a quem tem 300 títulos porque o pedido não voltou era o estrago mais caro.
  - **Uma porta só é oferecida se for capaz de importar.** O único CSV aceite é o exportado pela MEIDA (`toLibraryEntry()` lê `o.tmdbId`); um CSV do Letterboxd importava **zero, sem erro**. Daí o MAL/AniList só aparecerem com as **duas** metades (servidor configurado *e* conta ligada) — sem `MAL_CLIENT_ID`, o link dá 500.
  - **A porta em primeiro é a mais barata, não a mais popular:** o Letterboxd é um username; MAL e AniList são dois cliques com o browser a sair da app.
  - **Folha de lado, não modal** (`aria-modal="false"`): em `/library` o contexto importa. Monta-se **fora do `ErrorBoundary`**, com `z-index: 75` (acima da barra, abaixo do Changelog).
  - **A cor aplica-se AO CLICAR**, não no fim — senão fechar pelo X perdia-a sem uma palavra. **Os géneros guardam `{ id, name }` e mandam só o id:** o `/api/discover` mete o valor direto no `with_genres` do TMDB, e `?genres=Terror` devolve 0 itens **sem erro**.
  - O campo que diz "isto está ligado" é diferente em rotas que fazem o mesmo: `/api/letterboxd/status` responde `{ username }` e o MAL/AniList `{ linked }`. O `catch` de cada pedido devolve a **mesma forma** que o sucesso.
  - Máximo 4 géneros, e o quinto **não** substitui o primeiro. Os nomes mudam com um contador, não com `Date.now()` (duas chamadas no mesmo segundo davam a mesma lista).
  - **Um bug que só o browser apanhou:** o `useState` estava declarado 60 linhas abaixo de quem o lê durante o desenho — `ReferenceError` no bundle minificado, **ecrã em branco**. Nem ESLint, nem `node --check`, nem build, nem testes puros. Há uma secção que verifica a **ordem das declarações** como texto.
  - Fica o atalho "Assistente de importação" nas Definições (`window.abrirOnboarding`) para quem já tem títulos.
- **Botão "Descarregar a app"** — no cabeçalho, só na versão web e fora de `localhost`. Aponta para a página da release no GitHub, que é um URL estável (o do `.exe` leva a versão no nome e desatualizava). Regra em `web/src/lib/web.js`.
- **Quick add à library** — ícone `+` nos cartões do catálogo (home/search/category): adiciona à watchlist ou marca como visto sem abrir a ficha, com atualização otimista. Mostra também os badges de visto/watchlist.
- **Paleta de comandos (Ctrl/Cmd+K)** (2026-12-28; só atalho desde 2026-12-29) — um campo só para ir a qualquer página ou abrir um título sem tirar as mãos do teclado. **Abre só com Ctrl/Cmd+K**: o botão `Ctrl K` do cabeçalho e a entrada «Comandos» da folha «Mais» foram removidos (era um atalho, não um item de menu).
  - `paleta.js` (puro): `PAGINAS` (15 destinos), filtro sem acentos nem caixa (quem começa pela consulta vem primeiro), setas com volta (`proximoIndice`), `rotaPesquisa` e `resultadosParaOpcoes` — só entram resultados com tipo (`movie`/`tv`/`anime`) e id, sem repetidos, até 6. `codificarUrl` troca substitutos isolados (metades de par órfãs) por U+FFFD antes de `encodeURIComponent`: um `"\ud800x"` no campo já não lança `URIError` no render (era a causa do ecrã só com o wallpaper, fora de qualquer ErrorBoundary).
  - `paletaStore.js`: aberta/fechada fora do React (`useSyncExternalStore`), para cada tecla escrita não voltar a desenhar o Header e as rotas; o atalho global chama `alternarPaleta()` / `abrirPaleta()`.
  - `usePaletaComandos.js`: atalho global com `preventDefault`, pesquisa em `/api/search` com atraso de 250 ms, respostas fora de ordem ignoradas (`pedidoRef`), limpa a consulta ao fechar e devolve o foco a quem abriu.
  - `PaletaComandos.jsx`: `role="dialog"`/`aria-modal`, combobox + listbox com `aria-activedescendant`; setas/Enter/Esc; clicar fora fecha; sem resultados mostra «Sem resultados para …» e o «Ver todos os resultados» abre `/search?q=…`.
  - O App monta a paleta dentro de um `<ErrorBoundary fallback={null}>` próprio (fora do boundary das páginas): um erro na paleta não desmonta a app inteira; o `Header` usa `rotaPesquisa` também na pesquisa da barra (`onChange`/`submitSearch`).
  - Verificado no browser local (2026-12-28): Ctrl+K abre/fecha (com `preventDefault`), «matrix» dá 6 títulos com cartaz e ano·tipo + «Ver todos os resultados», seta+Enter abre `/details/movie/604` e fecha. `scripts/testar-paleta.mjs` (102 verificações, 6 mutações) e `scripts/testar-pesquisa.mjs` (44 verificações).
- **Filtro por nota mínima na Library** (2026-12-28) — `?nota=60|70|80|90` junto aos outros filtros na URL (`urlLibrary.js` lê/escreve; valores fora da lista voltam a 0); select «Nota mínima» no toolbar (`Library.jsx`); filtra pela **tua** nota (`score`), e um título sem nota fica de fora. `scripts/testar-library-url.mjs` passou a 61 verificações.
- **«Ver o meu perfil» nas Definições** (2026-12-28) — link em Definições → Perfil para `/u/:username`, o mesmo ecrã que os outros veem.

### Importação / dados

- **Exportar a biblioteca/diário (CSV/JSON)** — Definições → "Os teus dados". JSON para backup, CSV para Excel/Sheets; o servidor entrega o JSON em `GET /api/export` e o CSV é gerado no browser.
- **Importar o ficheiro exportado** — merge conservador (`upsertLibrarySafe` + `importProgress`): não apaga notas/visto que o ficheiro não traga; CSV parseado no backend (`parseCsv` com aspas/escapes).

### Gráficos e estatísticas

- **Gráfico de "ao longo do tempo" no perfil** — 12 meses de barras em **SVG puro** (`GraficoMensal.jsx`), alimentado por `serieMensal()`. Mede **atividade** (última vez que mexeste num título), não visionamento, e a legenda diz-o. Escala contra o **maior** mês; mês vazio fica a **4 px** (o zero é informação); o ano só aparece no eixo X quando muda; só com 3+ meses.
- **Página `/stats`** — histograma de notas (10 faixas), tempo visto (`progress.seconds_watched`), género mais visto, nota mais alta/baixa/média/mediana e década favorita.

### Gamificação

- **Conquistas/badges** — `/achievements` + link no menu: Primeiro passo, Matiné, Cinéfilo, Maratonista, Otaku, Crítico, Biblioteca, Centenário, com ícones SVG. Os 14 `label`/`desc` do servidor passam por `t()` e têm tradução EN (28 chaves; `Otaku` fica igual), e o Rich Presence do Discord escolhe «Paused»/«Pausado» pelo idioma da interface (`2026-12-29`).
- **Streak/racha diária** — dias consecutivos com atividade, atual e melhor.

### Ferramentas de processo

- **Fecho limpo do `testar-proxy.mjs`** (2026-12-29) — o teste principal e o sub-teste de mutação deixam de usar `process.exit()`: fecham o servidor de teste (`CIMA.closeAllConnections?.()` + `CIMA.close()`) e saem com `process.exitCode = falhou ? 1 : 0`; o `CIMA.unref()` mantém-se para o servidor não segurar o event loop. Evita o aborto aleatório do Windows (`UV_HANDLE_CLOSING`) ao sair com handles a fechar; verificado com `node scripts/testar-proxy.mjs` (inclui as 3 mutações internas).
- **Mutações automáticas no código crítico** (2026-12-29) — `scripts/mutar-critico.mjs` (`npm run test:mutacoes`) percorre 8 ficheiros-chave (gostos/recomendações, metas, Watch Party e proxy: handler, redirecionamentos, assinatura e SSRF), gera mutações automáticas a partir de tokens (sinal `+`/`-`; limite ±1 em constantes de limite e números em comparações; condição `>=`/`>`, `===`/`!==`, `&&`/`||`), corre primeiro os testes de base de cada alvo (se falharem, não muta nada) e depois aplica cada mutação ao ficheiro real, corre os testes mapeados e restaura sempre o `Buffer` original (`finally`, `SIGINT`/`SIGTERM`/`SIGBREAK`/`SIGHUP`, `exit` e comparação byte a byte no fim). Comentários, strings, templates e regex ficam fora; a amostra é equilibrada por tipo (até 3 por alvo; 2 nos alvos lentos). Sai com 1 se houver mutações sobreviventes e 2 se o restauro falhar; não entra no `npm test` (mexe nos ficheiros e leva ~2 min). Opções `--alvos`, `--max-por-alvo`, `--timeout` e `--lista`. Primeira passagem completa: 19 mutações, 14 apanhadas e 5 buracos — `PAGINAS_MAX` (recomendações), `MAX_ROOMS_GLOBAL` (Watch Party), `atraso !== 0` (handler do proxy), `salto < MAX_SALTOS_REDIRECT` (redirecionamentos) e a soma do TTL do cache em `ssrf.js`. **Buracos fechados (2026-12-29):** a segunda passagem apanha as 19 (0 sobreviventes) com testes que matam cada mutação: `server/test/recomendacoes-gostos.test.js` (página 3 nunca pedida com `total_pages: 3`), `scripts/testar-wp-ip.mjs` (500 salas com IPs distintos, a 501.ª dá 429 e o limite volta a abrir depois de fechar), `scripts/testar-proxy.mjs` (`atraso=1` desloca o VTT +1 s no handler), `scripts/testar-proxy-redirect.mjs` (cadeia de 6 saltos dá 502 e o 6.º destino não é buscado; 5 saltos chegam a 200) e `scripts/testar-filtro-alvos.mjs` (2 chamadas ao mesmo host = 1 resolução DNS; aos 60 s volta a resolver, com `Date.now`/`dns.lookup` controlados). Decisão D-41 em `DECISIONS.md`.
- **Fixtures das APIs externas e sonda agendada** (2026-12-28) — respostas reais de TMDB (filme 550 e série 1399), Jikan/Tenrai e AniList (anime 21), OpenSubtitles (`tt0137523` em PT-PT), MegaPlay (página + `getSources`), Anikoto (`recent-anime` + `series`) e 16 players (vivos e mortos) ficam em `fixtures/externos/` no formato `{meta, corpo}`, gravadas por `node scripts/sondar-externos.mjs --gravar` (HTML dos players truncado a 200 000 caracteres quando é maior, sem chaves nos ficheiros). O teste offline `scripts/testar-fixtures-externas.mjs` (camada `rapido`, agora 71 passos e 98 no total) substitui o `fetch` por um roteador de fixtures e cobre TMDB, Jikan/Tenrai + AniList, OpenSubtitles, MegaPlay (decifra o `enc`), Anikoto e a classificação vivo/morto de todos os players; `DB_DIR` e cache em pasta temporária. Para a sonda correr sem dependências do servidor, as regras puras de saúde do player saíram para `server/src/services/providerRegras.js` (sem imports; `providerHealth.js` reexporta `motivoDePaginaMorta`/`resultadoDeErroHttp`). `scripts/sondar-externos.mjs` compara o contrato semântico de cada resposta real com a fixture (ignora popularidade/contagens/HTML integral; players comparam vivo/morto), aceita `--relatorio`/`--markdown`, salta TMDB/OpenSubtitles sem chave e sai 1 quando há problemas; `jikan` tenta Tenrai e usa Jikan como backup. `.github/workflows/sonda-externos.yml` corre todos os dias às 06:17 UTC (e à mão) em `ubuntu-latest` com Node 24, sem `npm ci`, sem servidor e sem FadeHost; usa os secrets `TMDB_API_KEY`/`TMDB_ACCESS_TOKEN`/`OPENSUBTITLES_API_KEY`, e quando há problemas comenta ou abre a issue «Sonda de APIs externas: provider mudou ou morreu». Documentação em `fixtures/externos/README.md` e decisão D-39 em `DECISIONS.md`.
- **`app:publish` que se cura no `422`** — o `fix-latest.cjs` repara a release pela metade e é idempotente. Falhou cinco vezes (1.2.0, 1.2.1, 1.2.2, 1.3.2 e 1.5.3), sempre com um asset diferente em falta — daí a verificação contar assets em vez de ler o log.
- **`verificar-release.mjs` ligado ao `app:publish`** — conta os 3 assets, compara o `sha512` do `.exe` público com o do `latest.yml`, confirma que a tag aponta para o `main` e que o `MEIDA.exe` é x64.
- **Teste de contraste do `--accent-text`** — `scripts/testar-contraste-acento.mjs` cobre a função pura de `acento.js`.
- **Runner de testes em camadas (`scripts/testar.mjs`)** (2026-12-28) — o `npm test` deixou de ser uma linha de 3806 caracteres: agora corre `node scripts/testar.mjs completo` nas camadas `rapido` (70 verificações locais puras/estáticas, sem servidor/browser/rede/build), `servidor` (23 passos: `node --test` do servidor + integração local com SQLite/HTTP temporários) e `lento` (4: MegaPlay, Anikoto, fontes de anime e fumo no browser). O runner corre os passos por ordem, mostra o tempo de cada um e o resumo por camada, esconde a saída dos que passam e lista só as falhas com a cauda da saída; por omissão para na primeira falha (`--continuar` corre tudo; `--lista`, `--ajuda`). Novos aliases: `test:rapido`, `test:servidor`, `test:lento`, `test:completo`; `test` e `test:completo` são o mesmo. A CI (`.github/workflows/testes.yml`) passou a chamar `npm run test:completo` explicitamente, para continuar a correr os 97 passos. Três testes que liam `scripts.test` no `package.json` (`testar-destaques`, `testar-proximo-episodio`, `testar-progresso-fim`) passaram a verificar o manifesto do runner. Verificado: `test:rapido` 70 OK em 33,3 s; `test:servidor` 23 OK em 1 min 31 s; `test:lento` 4 OK em 31,6 s; `npm test` completo 97 OK em 4 min 19 s (máquina carregada); mutação que força `testar-tempo.mjs` a falhar dá exit 1, para na primeira falha (18 OK, 51 não corridos) e com `--continuar` corre os 70 e lista 1 falha; camada inválida exit 2; contagem e nomes dos 97 passos conferidos contra a lista antiga (0 em falta, 0 repetidos). Na primeira corrida completa, `testar-subtitles-seguranca.mjs` caiu uma vez com o assert do libuv no Windows depois de todas as verificações passarem; ele e o gémeo `testar-proxy-seguranca.mjs` passaram a sair com `process.exitCode`, destruir os pipes do filho e fazer `unref` (6/6 corridas limpas cada, 0 temporários).
- **Abrir a app local para teste manual (`scripts/abrir-app-local.mjs`)** (2026-12-28) — `npm run abrir:local` (ou `node scripts/abrir-app-local.mjs`) constrói a web, copia o `web/dist` para `%TEMP%/meida-teste-manual-*` com `runtime-config.json` vazio (nunca fala com o FadeHost), arranca o servidor com `DB_DIR` temporário, `SERVE_WEB=1` e uma porta livre nova (origem nova, sem service worker antigo), semeia a conta com `semear-conta-teste.mjs` e abre `/login` no browser. Imprime URL, utilizador e password; Ctrl+C/SIGTERM para o servidor e apaga a pasta (saída 0); se o servidor morrer sozinho, mostra as últimas linhas de erro e limpa na mesma. Opções `--sem-build`, `--sem-abrir`, `--username`, `--password`. Runbook na skill 14 do `SKILLS.md`. Verificado: `/api/health` ok, `runtime-config.json` vazio e sem `fadehost` no HTML inline, login API com 7 itens na biblioteca (4 com nota ≥ 80 + 3 na watchlist) e 2 no progresso; Ctrl+C e `npm run abrir:local -- --sem-build --sem-abrir` fecharam a porta e apagaram a pasta temporária.
- **Teste de fumo num browser a sério e conta semeada** (2026-12-28) — `scripts/testar-fumo-browser.mjs` constrói a web, copia o `web/dist` para uma pasta temporária com `runtime-config.json` vazio (nunca fala com o FadeHost), arranca o servidor com `DB_DIR` temporário e porta livre, semeia a conta (`semear-conta-teste.mjs`) e abre o Edge/Chrome headless por CDP com o WebSocket nativo do Node (sem Playwright/Puppeteer, D-22). Faz login pela interface e visita a Home (exige a linha «Continua a ver» com os 2 títulos semeados e pelo menos uma linha do catálogo), a ficha `/details/movie/550` e o player (stub de `/api/sources` e `/api/providers/health`; cartazes externos respondidos com um PNG 1×1) e o Watch Party (painel do cabeçalho, criar sala, código de 8 caracteres, membro `host` e SSE `/api/wp/stream` com 200). Falha com erro de consola, pedido falhado (HTTP ≥ 400 ou erro de rede) ou elemento em falta, imprime diagnóstico e limpa browser, servidor e pastas. O service worker é contornado (`Network.setBypassServiceWorker`) para a intercepção de rede apanhar também os `fetch`; sem TMDB configurado salta com aviso. Entrou no `npm test` (97 passos, todos distintos; o duplicado do Watch Party já não existia) e tem alias `npm run test:fumo`. `scripts/semear-conta-teste.mjs` cria em segundos uma conta com 4 títulos com nota ≥ 80 (filme, série e anime), 3 na watchlist, 2 no «Continua a ver» e avatar; serve de CLI (`--base`, `--username`, `--password`, `--json`) e de módulo. Mutações confirmadas: classe `cw-card` trocada (elemento em falta), `console.error` no login e rota `/api/library/suggestions` com 404 — as três dão exit 1. Verificado localmente: 19 OK em ~11 s com build; CLI 4/3/2 títulos; sem pastas ou processos deixados.

### Segurança

- **Apagar a conta e repor a password (1.9.1)** — o utilizador apaga a própria conta em Definições → Contas, com a password atual e a palavra `DELETE`; o admin repõe a password ou apaga a conta com `scripts/admin-conta.mjs` (`x-admin-token`). A conta é anonimizada (nome `apagado:<id>`, sem password, avatar, bio, metas, biblioteca, listas, progresso, follows, avisos, bloqueios, atividade e tokens); os comentários ficam com o corpo vazio para as respostas dos outros sobreviverem. Repor a password incrementa `users.token_version` e fecha as sessões antigas. Sem email, a reposição é manual.
- **`/api/proxy` e `/api/subtitles/vtt` fechados** — URLs assinadas com HMAC-SHA256 válidas **6 h** (2026-12-11: eram 12 h; 6 h ainda cobrem um filme de 3 h com pausa e uma URL copiada deixa de valer em meio dia), bloqueio de IPs privados/loopback/link-local com resolução DNS, e redirects seguidos um a um com validação do destino em cada salto. O `.vtt` corta acima de 2 MB.
- **Códigos de erro estáveis e cabeçalhos** (2026-12-11) — as rotas novas (progresso, histórico, sessões, fontes) e as fontes de vídeo respondem `{ error, code }`; o cliente guarda `err.code` para reagir sem comparar texto (`sem-fontes`, `fonte-em-baixo`, `parametros-em-falta`, etc.). A mensagem em português mantém-se para não partir os testes que a leem. O Express passa a mandar `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin`; o CSP fica para depois por causa dos iframes de terceiros. As rotas antigas ainda respondem só `{ error }` — migram quando forem tocadas.
- **Testes desta ronda:** `server/test/anime-audios.test.js` (sub/dub da cache), `scripts/testar-legendas-proprias.mjs` (13 verificações, sem servidor), e o e2e manual de 15 passos (cabeçalhos, posição do 12→13, fim limpa a retoma, histórico, sessão, mediana e código de erro).
- **Autenticação** — bcrypt assíncrono, password 8-72, username `^[A-Za-z0-9_]{3,20}$`, rate limit no login/registo, `TRUST_PROXY` por ambiente (0 por omissão) e limite de falhas por (IP, utilizador).
- **Watch Party** — código `^[A-Z0-9]{6,12}$` gerado com `crypto`, limites de salas/membros, payload medido em bytes, `kind` fechado, login obrigatório, verificação de membro em `/wp/send` e caminho validado nos dois lados.
- **Avatares** — limite de ~200 KB, rota própria `/api/users/:id/avatar` com ETag (SHA-1) e `must-revalidate`, nunca inline nas listas.
- **Electron** — `will-navigate`/`will-redirect` só deixam passar a origem da app, permissões limitadas a `fullscreen` e `clipboard-sanitized-write` (com `callback(ok)`, não `return`), e todos os `ipcMain.handle` validam `isTrustedSender`.
- Testes: `testar-proxy-seguranca.mjs`, `testar-subtitles-seguranca.mjs`, `testar-proxy-redirect.mjs`, `testar-filtro-alvos.mjs`, `testar-validade-assinatura.mjs`, `testar-auth-seguranca.mjs`, `testar-rate-limit.mjs`, `testar-trust-proxy.mjs`, `testar-timing-login.mjs`, `testar-watchparty-seguranca.mjs`, `testar-wp-ip.mjs`, `testar-avatar-listas.mjs`, `testar-avatar-etag.mjs`, `testar-ecra-inteiro.mjs`.

### Importação / dados

- **Importação com diferença (MAL, AniList, Letterboxd)** — cada entrada é comparada campo a campo com a biblioteca: `camposMudados` (função pura em `server/src/store/importacao.js`) devolve só o que mudou. Um valor vazio da fonte (`null`, `""`, `[]`, nota 0) nunca apaga o valor local, e `updated_at`, `watched_at` e `rated_at` não são tocados. Item novo entra pelo `upsertLibrary` normal; quem grava é `importLibraryItem` (`store/library.js`). A resposta traz `added`, `updated` e `unchanged`. Testes em `server/test/importacao.test.js` (inclui MAL e AniList com `fetch` falso).

### Dados e base

- **SQLite** (`node:sqlite`, zero dependências) com migrações, e servidor remoto no desktop (Electron 44, `node:sqlite` no Node 24).
- **Notas 0-100** em vez de 5 estrelas.

## Ferramentas de verificação (para não voltar a cair nos mesmos buracos)

- **Testes com mutação por omissão** — cada ficheiro novo em `scripts/` parte o código de propósito e confirma que o teste o apanha. Um teste que passa porque o código está certo não prova nada; um que continua a passar com o código partido prova que não está a testar nada.
- **Ao dividir um ficheiro, varrer `scripts/` pelo nome antigo** — um teste que procura código **por texto** passa a ler o barrel (vazio) e fica verde sem provar nada: foi o que aconteceu com `tmdb.js`, `jikan.js` e `proxy.js` (o `proxy` foi o pior — o sub-teste carregava os ficheiros originais e o harness dizia "mutação apanhada" sem ter apanhado nada). A varredura é `grep` pelo nome do ficheiro em `scripts/` **mais** confirmar que o alvo de cada mutação vive no módulo novo.
- **Um teste que arranca o servidor de verdade** — na altura em que apareceu o bug do `aquecerCatalogo()` sem `return`, **nenhum** teste arrancava o `index.js`, e o servidor morreu ao arrancar sem nenhum teste dar por isso. Hoje vários arrancam, mas a lição mantém-se: **uma função pública chamada no arranque tem de ter um teste que arranque o processo**. O `npm test` tem **102 passos, todos distintos** (o último é `testar-pwa-atualizacao.mjs`, na camada lenta).
- **Testes que batem em APIs de terceiros** (Anikoto, MegaPlay) usam uma base de dados temporária e saltam com aviso quando a rede falha, em vez de falhar — um teste que rebenta porque o outro mudou o site não diz nada sobre o código.
- **`verificar-release.mjs`** — prova uma release a sério, sem acreditar no `exit code`: conta os três assets, descarrega o `.exe` público e compara o `sha512` com o do `latest.yml`, confirma que a tag aponta para o HEAD e lê o cabeçalho PE do `MEIDA.exe`. Corre sozinho no fim do `app:publish` e pode repetir-se à mão (`node scripts/verificar-release.mjs`; a versão vem do `package.json`).
