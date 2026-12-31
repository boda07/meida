// Schema da base de dados, como migracoes numeradas.
//
// ── NOTA IMPORTANTE SOBRE OS IDs ────────────────────────────────────────────
// A coluna chama-se `external_id` e NAO `tmdb_id` de proposito. A app trata
// "anime" pelo id do MyAnimeList, nao pelo do TMDB (ver services/mal.js:
// `tmdbId: node.id, // id do MAL`). Ou seja, `external_id` vale:
//
//     media_type='movie' | 'tv'  ->  id do TMDB
//     media_type='anime'         ->  id do MAL
//
// A API continua a expor isto ao frontend como `tmdbId` (nome historico que
// ja esta em todo o lado) — so o nome interno da coluna e' honesto. Misturar
// os dois sistemas num unico campo sem documentar era a forma facil de meter
// um id do MAL a colidir com um id do TMDB.
export const MIGRATIONS = [
  {
    version: 1,
    name: "base",
    up(db) {
      db.exec(`
        CREATE TABLE users (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT    NOT NULL,
          avatar        TEXT,
          created_at    TEXT    NOT NULL
        );

        -- Tokens de servicos externos (MAL, AniList, Letterboxd, Real-Debrid).
        -- Antes viviam como campos dentro do utilizador no JSON; agora ficam
        -- normalizados numa linha por (utilizador, servico).
        CREATE TABLE user_tokens (
          user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          provider   TEXT    NOT NULL,   -- mal | anilist | letterboxd | debrid
          payload    TEXT,               -- JSON (tokens, username, etc.)
          updated_at TEXT    NOT NULL,
          PRIMARY KEY (user_id, provider)
        );

        CREATE TABLE library (
          user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type   TEXT    NOT NULL,   -- movie | tv | anime
          external_id  INTEGER NOT NULL,   -- TMDB, ou MAL se media_type='anime'
          title        TEXT,
          title_en     TEXT,
          title_romaji TEXT,
          poster       TEXT,
          genres       TEXT,               -- JSON array de strings
          watched      INTEGER NOT NULL DEFAULT 0,
          watchlist    INTEGER NOT NULL DEFAULT 0,
          score        INTEGER,            -- nota pessoal 0-100
          rating       REAL,               -- media da comunidade (TMDB/MAL)
          updated_at   TEXT    NOT NULL,
          PRIMARY KEY (user_id, media_type, external_id)
        );
        CREATE INDEX idx_library_user ON library(user_id, updated_at DESC);

        CREATE TABLE progress (
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          title       TEXT,
          poster      TEXT,
          season      INTEGER,
          episode     INTEGER,
          position    INTEGER,             -- segundos a meio (retomar)
          duration    INTEGER,
          provider    TEXT,
          started_at  TEXT,
          finished_at TEXT,
          status      TEXT    NOT NULL DEFAULT 'watching',
          updated_at  TEXT    NOT NULL,
          PRIMARY KEY (user_id, media_type, external_id)
        );
        CREATE INDEX idx_progress_user ON progress(user_id, updated_at DESC);

        CREATE TABLE lists (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name       TEXT    NOT NULL,
          created_at TEXT    NOT NULL
        );
        CREATE INDEX idx_lists_user ON lists(user_id);

        CREATE TABLE list_items (
          list_id     INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          title       TEXT,
          poster      TEXT,
          added_at    TEXT,
          PRIMARY KEY (list_id, media_type, external_id)
        );
      `);
    },
  },

  {
    version: 2,
    name: "social-seguir",
    up(db) {
      db.exec(`
        -- Quem segue quem. Uma linha por ligacao (nao duplica: PRIMARY KEY
        -- composta). O CHECK impede seguir-se a si proprio.
        CREATE TABLE follows (
          follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at  TEXT    NOT NULL,
          PRIMARY KEY (follower_id, followee_id),
          CHECK (follower_id <> followee_id)
        );
        -- Consultas mais usadas: "quem sigo" (por follower) e "quem me segue"
        -- (por followee).
        CREATE INDEX idx_follows_followee ON follows(followee_id);

        -- Perfis publicos/privados e bio. NULL/0 = privado: so o proprio ve a
        -- biblioteca. Ver store.js (canViewProfile).
        ALTER TABLE users ADD COLUMN bio TEXT;
        ALTER TABLE users ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1;
      `);
    },
  },

  {
    version: 3,
    name: "comentarios",
    up(db) {
      db.exec(`
        -- Comentarios por episodio. A chave e' (media_type, external_id, season,
        -- episode). Para filmes e para comentarios do titulo inteiro,
        -- season/episode ficam NULL.
        --
        -- A coluna parent_id permite respostas a outros comentarios, com
        -- aninhamento de profundidade livre: a resposta a uma resposta fica
        -- pendurada NESSA resposta, como o CodCP_Pai do projeto antigo. A UI
        -- limita a indentacao e cita quem se responde, que e' o que torna o fio
        -- legivel quando ja vai fundo (ver web/src/components/Comments.jsx).
        CREATE TABLE comments (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          season      INTEGER,
          episode     INTEGER,
          parent_id   INTEGER REFERENCES comments(id) ON DELETE CASCADE,
          body        TEXT    NOT NULL,
          at_seconds  INTEGER,          -- timestamp no video (opcional)
          created_at  TEXT    NOT NULL,
          updated_at  TEXT,
          deleted_at  TEXT              -- apagado logicamente (conta preservada)
        );

        -- Indice da tela principal: comentarios de um episodio, mais antigos
        -- primeiro.
        CREATE INDEX idx_comments_episode
          ON comments(media_type, external_id, season, episode, created_at);
        CREATE INDEX idx_comments_parent ON comments(parent_id);

        CREATE TABLE comment_likes (
          comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
          user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT    NOT NULL,
          PRIMARY KEY (comment_id, user_id)
        );
      `);
    },
  },

  {
    version: 4,
    name: "estados-da-biblioteca",
    up(db) {
      // "Em pausa" e "abandonado". A biblioteca so tinha `watched` e `watchlist`,
      // que dao tres estados (visto / para ver / sem nada). Faltavam os dois
      // estados que o MyAnimeList e o AniList tm e que as pessoas usam para
      // dizer "comecei mas parei" e "nao vou acabar" — sem eles, os estatisticos
      // do perfil contavam tudo o que estava na watchlist como "para ver", que
      // e' a intencao e nao o presente.
      //
      // Porquê uma coluna `status` e nao mais duas flags (`paused`, `dropped`):
      // os estados sao mutuamente exclusivos. Com flags teriamos de adivinhar o
      // vencedor em cada leitura e podia aparecer "visto E abandonado ao mesmo
      // tempo". Uma coluna com um valor so nao tem como ficar contraditoria.
      //
      // NULL = usa as flags (comportamento de sempre). 'paused' / 'dropped' =
      // sobrepoem-se a elas. Ver `estadoDe()` em server/src/store.js, que e' a
      // unica funcao que decide o estado final.
      db.exec(`
        ALTER TABLE library ADD COLUMN status TEXT;
        CREATE INDEX IF NOT EXISTS idx_library_status ON library(user_id, status);
      `);
    },
  },

  {
    version: 5,
    name: "notificacoes",
    up(db) {
      // Uma notificacao por evento que aconteceu a alguem.
      //
      // O indice unico (user_id, kind, ref_id, actor_id) e' o que impede o
      // silencio: se a mesma pessoa curtir o mesmo comentario cinco vezes, so'
      // ha uma notificacao. Sem esta restricao, Bastava carregar no like varias
      // vezes para encher o sino de ruido.
      //
      // `lida` e' uma coluna e nao um registo separado de leitura: nao interessa
      // QUANDO se leu, so' que ja se leu.
      //
      // `preview` e' um bocado do texto do comentario, para se ler a notificacao
      // sem abrir a pagina. Cortado pelo store, nao pela base de dados.
      db.exec(`
        CREATE TABLE notifications (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          kind        TEXT    NOT NULL,   -- reply | like | follow | mention
          actor_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
          ref_id      INTEGER,            -- comentario (reply/like) ou pessoa (follow)
          media_type  TEXT,               -- contexto: onde ir quando se clica
          external_id INTEGER,
          season      INTEGER,
          episode     INTEGER,
          preview     TEXT,               -- um bocado do texto, para se ler sem abrir
          read        INTEGER NOT NULL DEFAULT 0,  -- o sino so conta as que estao a 0
          created_at  TEXT    NOT NULL
        );

        CREATE INDEX idx_notifications_user
          ON notifications(user_id, created_at DESC);
        CREATE UNIQUE INDEX idx_notifications_unica
          ON notifications(user_id, kind, ref_id, COALESCE(actor_id, 0));
      `);
    },
  },

  {
    version: 6,
    name: "estatisticas",
    up(db) {
      // Duas colunas para a pagina /stats (2026-10-09). As duas nascem de coisas
      // que o catalogo ja sabia e que nao se guardavam.
      //
      // `library.year` — o ano do titulo. O catalogo sempre o devolveu
      // (`tmdb.js`: `year: release_date.slice(0,4)`) mas a biblioteca so' guardava
      // o titulo e o cartaz. Sem isto a "decada favorita" nao tinha de onde sair,
      // porque para 700 titulos nao se vai pedir o ano ao TMDB um a um.
      //
      // NOTA HONESTA: esta coluna so' fica preenchida a partir de agora. Os titulos
      // que ja la estavam ficam a NULL, e por isso a decada favorites so' conta os
      // que a pessoa voltar a mexer. Um backfill pela API seria 700 pedidos.
      //
      // `progress.seconds_watched` — quantos segundos a pessoa realmente viu.
      // A app NUNCA mediu tempo: guardava so' `position` (aonde parou) e `duration`
      // (o comprimento), e da' nao se sabe quanto tempo passou a ver. Soma-se o
      // avanco a cada gravacao de posicao (ver `setProgressPosition`).
      //
      // E' uma ESTIMATIVA e vale a pena dizer o que nao conta:
      //   - advancing no video (saltar a frente) conta como se tivesse visto;
      //   - recuar e ver de novo nao conta (o delta negativo e' ignorado);
      //   - mudar de episodio conta so' o avanco dentro do episodio anterior.
      // A alternativa — um evento por tick do player — dava o mesmo numero com
      // muito mais escrita na base, e nao resolvia o salto para a frente.
      //
      // 0 e' o mesmo que "nao medido": a pagina /stats esconde a figura quando o
      // total e' 0, em vez de mostrar "0 horas" a quem so' importou tres titulos.
      db.exec(`
        ALTER TABLE library ADD COLUMN year INTEGER;
        ALTER TABLE progress ADD COLUMN seconds_watched INTEGER NOT NULL DEFAULT 0;
      `);

      // A consulta da decada e' por ano, sobre a biblioteca toda, uma vez por
      // pagina. Sem indice era uma leitura de 700 linhas — insignificante — mas
      // com o indice tambem ajuda o filtro "vistos" que ja agrupava por isto.
      db.exec(`
        CREATE INDEX idx_library_year ON library(year);
      `);
    },
  },

  {
    version: 7,
    name: "catalogo-anikoto",
    up(db) {
      // Catalogo do Anikoto (2026-10-11), para resolver as series de anime que
      // o MegaPlay nao resolve na rota `/ani/` (ver services/anikoto.js).
      //
      // Uma linha por titulo do catalogo do Anikoto. Os idssao os do
      // MyAnimeList / AniList porque e' por eles que a app conhece o titulo —
      // e o que torna a linha util sem mais um pedido.
      //
      // `embed_ids` e' um objeto JSON `{ "1": { sub, dub }, "2": {...} }` e
      // fica NULL enquanto a serie nao foi buscada. A separacao e' o que
      // permite guardar os ~9000 titulos da lista com 91 pedidos, em vez de
      // 9000: o `/recent-anime` da' o catalogo, o `/series/{id}` da' os
      // episodios e so e' pedido quando um titulo e' mesmo preciso.
      //
      // `embed_ids` tem de ser TEXT e nao INTEGER: e' o id do episodio no
      // MegaPlay, nao um indice nosso.
      //
      // Os dois ids (MAL e AniList) ficam em colunas separadas porque ha
      // titulos em que so um deles vem preenchido na resposta.
      // Sem comentarios dentro do SQL: o template literal interpretaria o `$` de
      // `${...}` e fechava a string. E' a razao de as outras migracoes
      // comentarem tudo de fora.
      db.exec(`
        CREATE TABLE anikoto_series (
          anikoto_id    INTEGER PRIMARY KEY,
          mal_id        INTEGER,
          ani_id        INTEGER,
          titulo        TEXT,
          embed_ids     TEXT,
          ultima_pagina INTEGER NOT NULL DEFAULT 0,
          updated_at    TEXT    NOT NULL
        );

        CREATE INDEX idx_anikoto_mal ON anikoto_series(mal_id);
        CREATE INDEX idx_anikoto_ani ON anikoto_series(ani_id);
      `);
    },
  },

  {
    version: 8,
    name: "metas-do-utilizador",
    up(db) {
      // Preferencias do utilizador, em JSON, numa coluna so.
      //
      // **Porque uma coluna e nao uma tabela por preferencia?** Porque hoje so
      // ha uma (o alvo de "filmes este ano") e a forma dela vai mudar. Uma
      // tabela `user_settings (user_id, chave, valor)` dava uma linha por
      // preferencia e obrigava a JOIN ou a duas consultas em tudo o que a le —
      // para um campo lido uma vez por pagina. Se um dia forem oito, a coluna
      // encolhe bem e a migracao e' um `ALTER` novo.
      //
      // A alternativa que se descartou foi meter `alvo` na tabela `users` como
      // INTEGER: cada meta nova seria uma coluna e uma migracao, e "quantos
      // filmes por ano" e' so um entre varios numeros que vao aparecer.
      //
      // NULL = nunca se guardou nada. O `store.js` le como `{}` e e' desse o
      // estado que da o alvo por omissao (50). Texto e nao INTEGER porque o
      // valor e' um objeto e nao um numero; `toApi` ja faz o mesmo pelo `genres`.
      db.exec(`
        ALTER TABLE users ADD COLUMN meta TEXT;
      `);
    },
  },

  {
    version: 9,
    name: "data-de-visionamento",
    up(db) {
      // A data em que a pessoa MARCOU um titulo como visto.
      //
      // **Porquê uma coluna quando ja existe `updated_at`.** Porque `updated_at`
      // e' a ultima vez que tocaste na linha: dar nota, mudar o estado ou
      // reordenar a lista escreve nela. Para a timeline isso e' errado de uma
      // maneira que nao se vê: o filme que viste em Janeiro passa para o mes em
      // que lhe mexeste. E' o mesmo motivo pelo qual a meta diz "marcaste" e
      // nao "viste" (ver `server/src/metas.js`).
      //
      // **NAO SE PREENCHE COM `updated_at`.** Seria dar a data do ultimo toque a
      // tudo o que ja estava visto, e a timeline apareceria com meses e anos
      // errados sem ninguem ter como saber. NULL significa "nao se sabe" e a
      // interface diz isso; quem marcar um titulo como visto a partir de agora
      // ja fica com a data certa.
      //
      // Nao ha indice: a coluna e' lida em conjunto com a biblioteca toda e nunca
      // sozinha numa `WHERE`, e um indice a mais e' escrita a cada visionamento.
      db.exec(`
        ALTER TABLE library ADD COLUMN watched_at TEXT;
      `);
    },
  },

  {
    version: 10,
    name: "atividade",
    up(db) {
      // O feed de atividade: um registo por episodio/filme concluido.
      //
      // **Porque nao se le o `progress`.** A tabela `progress` guarda o estado
      // ATUAL de um titulo e, numa serie, avanca para o episodio SEGUINTE no
      // momento em que se conclui o anterior (`finishProgress`). Ler dali daria
      // "viu o episodio 4" a quem acabou o 3 — e nunca mostraria dois episodios
      // seguidos, porque so existe uma linha por titulo. O feed precisa do
      // episodio que foi mesmo visto, por isso guarda-se no momento do fim.
      //
      // `season` e `episode` usam 0 como "nao se aplica" (um filme). Nao e' so
      // estetica: o indice unico trata NULLs como valores distintos, e cada vez
      // que se revê um filme apareceria uma linha nova. Com 0, rever o mesmo
      // episodio/filme ATUALIZA a data em vez de duplicar.
      //
      // O `ON DELETE CASCADE` garante que apagar a conta leva o feed com ela.
      db.exec(`
        CREATE TABLE activity (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          title       TEXT,
          poster      TEXT,
          season      INTEGER NOT NULL DEFAULT 0,
          episode     INTEGER NOT NULL DEFAULT 0,
          kind        TEXT    NOT NULL DEFAULT 'movie',
          watched_at  TEXT    NOT NULL,
          created_at  TEXT    NOT NULL
        );

        CREATE UNIQUE INDEX idx_activity_unique
          ON activity(user_id, media_type, external_id, season, episode);
        CREATE INDEX idx_activity_user ON activity(user_id, watched_at DESC);
        CREATE INDEX idx_activity_recent ON activity(watched_at DESC);

        -- Preenche o feed com o que ja se sabia, para nao abrir vazio depois de
        -- atualizar. So entra o que e' honesto:
        --   * filmes concluidos (season/episode vazios), incluindo filmes de
        --     anime (type 'anime' sem episodio);
        --   * series cujo progresso esta' "finished" — nesse estado o
        --     season/episode atual E' o ultimo episodio visto.
        -- Series a meio ficam de fora de proposito: o progresso ja aponta para
        -- o episodio seguinte e o feed diria o episodio errado.
        INSERT OR IGNORE INTO activity
          (user_id, media_type, external_id, title, poster, season, episode,
           kind, watched_at, created_at)
        SELECT user_id, media_type, external_id, title, poster,
               COALESCE(season, 0), COALESCE(episode, 0),
               CASE
                 WHEN media_type = 'movie' THEN 'movie'
                 WHEN season IS NULL AND episode IS NULL AND media_type = 'anime'
                   THEN 'movie'
                 WHEN season IS NULL AND episode IS NULL THEN 'series'
                 ELSE 'episode'
               END,
               COALESCE(finished_at, updated_at),
               COALESCE(finished_at, updated_at, started_at)
        FROM progress
        WHERE finished_at IS NOT NULL
          AND (
            media_type = 'movie'
            OR (season IS NULL AND episode IS NULL)
            OR status = 'finished'
          );

        -- Filmes marcados como vistos na biblioteca (sem diario). A data
        -- watched_at e' a real; quando falta, usa-se a ultima alteracao.
        -- O INSERT OR IGNORE deixa ganhar o registo do progresso, que tem a
        -- data de fim exata.
        --
        -- So 'movie': na tabela library um filme de anime tem media_type 'anime'
        -- e nao ha' nada que o distinga de uma serie. Os filmes de anime que
        -- passaram pela ficha ficam cobertos pelo INSERT acima (progresso sem
        -- temporada nem episodio); os marcados so' na grelha ficam de fora,
        -- porque nem o servidor nem a base sabiam que eram filmes (o cliente
        -- passou a mandar isMovie depois disto).
        INSERT OR IGNORE INTO activity
          (user_id, media_type, external_id, title, poster, season, episode,
           kind, watched_at, created_at)
        SELECT user_id, media_type, external_id, title, poster, 0, 0,
               'movie',
               COALESCE(watched_at, updated_at),
               COALESCE(watched_at, updated_at)
        FROM library
        WHERE media_type = 'movie' AND watched = 1;
      `);
    },
  },

  {
    version: 11,
    name: "bloqueios",
    up(db) {
      // Um bloqueio e' uma linha (quem bloqueia -> quem fica bloqueado).
      //
      // **Porque uma tabela propria e nao uma flag.** A pergunta "A bloqueou
      // B?" tem de ser respondida nos dois sentidos em todos os caminhos:
      // perfil, comentarios, mencoes, follows e avisos. Uma linha unica com
      // (menor_id, maior_id) perdia QUEM bloqueou, e sem isso nao se sabe quem
      // pode desbloquear. Duas colunas dizem-no sem ambiguidade.
      //
      // O CHECK impede bloquear-se a si proprio, como no `follows`. O indice
      // inverso serve a pergunta "quem me bloqueou?", que e' a que esconde o
      // perfil de quem foi bloqueado.
      db.exec(`
        CREATE TABLE blocks (
          blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT    NOT NULL,
          PRIMARY KEY (blocker_id, blocked_id),
          CHECK (blocker_id <> blocked_id)
        );

        CREATE INDEX idx_blocks_blocked ON blocks(blocked_id);
      `);
    },
  },

  {
    version: 12,
    name: "sessoes-e-contas-apagadas",
    up(db) {
      // Duas colunas com a mesma origem: uma conta que sai tem de deixar de
      // poder entrar, e uma password reposta tem de fechar as sessoes antigas.
      //
      // `deleted_at` nao apaga a linha. Os comentarios tem `user_id`
      // obrigatorio e `parent_id`; apagar a linha levaria por CASCADE as
      // respostas de OUTRAS pessoas no mesmo fio. A conta fica como tumulo
      // (sem password, sem dados, nome `apagado:<id>`) e os comentarios ficam
      // com o corpo vazio. Ver `store/account.js`.
      //
      // `token_version` e' o `v` do JWT. Repor a password incrementa-o; um token
      // com a versao antiga deixa de valer. 0 por omissao = os tokens emitidos
      // antes desta migracao (sem `v`) continuam validos.
      db.exec(`
        ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN deleted_at TEXT;
      `);
    },
  },

  {
    version: 13,
    name: "feed-social",
    up(db) {
      // O feed da Home so' mostrava titulos vistos. A pagina do feed junta
      // tambem notas e comentarios, e para isso faltavam duas datas/instantaneos:
      //
      // `library.rated_at` — QUANDO a nota foi dada. Nao se usa `updated_at`:
      // marcar um titulo como visto, mudar a watchlist ou importar uma lista
      // tambem mexe nessa coluna, e o feed diria "deu nota agora" a tudo isso.
      // A migracao preenche as notas antigas com a ultima alteracao; e' a unica
      // data que existe e e' melhor do que as esconder. As notas novas passam a
      // ser marcadas por `setLibraryRatedAt` (so' na accao da pessoa).
      //
      // `comments.title`/`poster` — o comentario guarda o titulo e o cartaz do
      // momento. Sem isto o feed teria de pedir o TMDB por cada comentario. Os
      // comentarios antigos ficam a NULL; a consulta do feed tenta o titulo da
      // biblioteca/atividade de alguem para o mesmo titulo.
      db.exec(`
        ALTER TABLE library ADD COLUMN rated_at TEXT;
        UPDATE library SET rated_at = updated_at WHERE score IS NOT NULL;
        CREATE INDEX idx_library_rated ON library(rated_at DESC) WHERE score IS NOT NULL;

        ALTER TABLE comments ADD COLUMN title TEXT;
        ALTER TABLE comments ADD COLUMN poster TEXT;
        CREATE INDEX idx_comments_recent ON comments(created_at DESC)
          WHERE deleted_at IS NULL AND parent_id IS NULL;
      `);
    },
  },

  {
    version: 14,
    name: "historico-por-episodio",
    up(db) {
      // O `progress` guarda o estado ATUAL de um titulo: quando se acaba o
      // episodio 12, a linha avanca para o 13 e a data do 12 desaparece. O
      // `activity` tambem tem uma linha por episodio, mas existe para o feed
      // social; este historico e' privado, guarda a duracao do episodio e e' a
      // fonte para as estatisticas (episodios por mes, hora do dia e plano de
      // maratona).
      //
      // Uma linha por (pessoa, titulo, temporada, episodio): rever o mesmo
      // episodio atualiza a data, em vez de contar duas vezes. A temporada 0
      // significa "nao se aplica" (anime sem temporada), como no `activity`.
      //
      // O backfill vem do feed: quem ja tinha atividade nao comeca com o
      // historico vazio. A duracao antiga nao existe em lado nenhum, por isso
      // fica NULL — e' honesto, nao inventado.
      db.exec(`
        CREATE TABLE episode_history (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          title       TEXT,
          poster      TEXT,
          season      INTEGER NOT NULL DEFAULT 0,
          episode     INTEGER NOT NULL,
          watched_at  TEXT    NOT NULL,
          duration    INTEGER,
          created_at  TEXT    NOT NULL
        );

        CREATE UNIQUE INDEX idx_episode_history_unique
          ON episode_history(user_id, media_type, external_id, season, episode);
        CREATE INDEX idx_episode_history_user
          ON episode_history(user_id, watched_at DESC);

        INSERT OR IGNORE INTO episode_history
          (user_id, media_type, external_id, title, poster, season, episode,
           watched_at, duration, created_at)
        SELECT user_id, media_type, external_id, title, poster,
               COALESCE(season, 0), episode, watched_at, NULL, created_at
        FROM activity
        WHERE kind = 'episode' AND episode IS NOT NULL;
      `);
    },
  },

  {
    version: 15,
    name: "retoma-por-episodio",
    up(db) {
      // O `progress` guarda UMA posicao por titulo. Se a pessoa larga o
      // episodio 12 a meio e passa ao 13, a posicao do 12 perde-se para sempre.
      // Esta tabela guarda a posicao de CADA episodio, para voltar ao 12 e
      // continuar de onde parou.
      //
      // Nao se usa o `episode_history`: esse so' tem os episodios que ACABARAM,
      // e um episodio a meio nao esta' la'. Sao perguntas diferentes.
      //
      // A temporada 0 significa "nao se aplica" (anime sem temporada), como no
      // `activity` e no `episode_history`. O indice e' a chave: gravar outra vez
      // o mesmo episodio atualiza a posicao, em vez de duplicar.
      db.exec(`
        CREATE TABLE episode_progress (
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          season      INTEGER NOT NULL DEFAULT 0,
          episode     INTEGER NOT NULL,
          position    INTEGER NOT NULL,
          duration    INTEGER,
          updated_at  TEXT    NOT NULL,
          PRIMARY KEY (user_id, media_type, external_id, season, episode)
        );

        CREATE INDEX idx_episode_progress_user
          ON episode_progress(user_id, updated_at DESC);
      `);
    },
  },

  {
    version: 16,
    name: "saude-das-fontes",
    up(db) {
      // Uma linha por sessao de reproducao NATIVA (as fontes em iframe nao
      // deixam medir nada). Guarda o tempo ate' ao primeiro frame, as travagens
      // e se chegou ao fim. Agrega-se por fonte para responder a pergunta que
      // interessa: "qual e' o provider lento?".
      //
      // E' telemetria privada: nao entra no feed, nao sai no export e e' apagada
      // com a conta. O `created_at` fica em ISO (UTC), como o resto das datas.
      db.exec(`
        CREATE TABLE play_sessions (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_type  TEXT    NOT NULL,
          external_id INTEGER NOT NULL,
          season      INTEGER NOT NULL DEFAULT 0,
          episode     INTEGER NOT NULL DEFAULT 0,
          source      TEXT    NOT NULL,
          start_ms    INTEGER,
          stalls      INTEGER NOT NULL DEFAULT 0,
          completed   INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT    NOT NULL
        );

        CREATE INDEX idx_play_sessions_user
          ON play_sessions(user_id, created_at DESC);
      `);
    },
  },

  {
    version: 17,
    name: "listas-partilhadas",
    up(db) {
      // Listas de duas pessoas (ex.: «Escolher para os dois»). O dono continua
      // em `lists.user_id`; `list_shares` guarda quem mais pode ver e editar a
      // lista. E' uma tabela e nao uma coluna `shared` para permitir mais do
      // que um membro no futuro e para o CASCADE apagar a partilha quando a
      // conta ou a lista desaparece.
      db.exec(`
        CREATE TABLE list_shares (
          list_id    INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
          user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT    NOT NULL,
          PRIMARY KEY (list_id, user_id)
        );
        CREATE INDEX idx_list_shares_user ON list_shares(user_id);
      `);
    },
  },
];