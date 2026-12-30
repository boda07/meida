// Testes do calendario de estreias.
//
// O que tem de ficar provado:
//   * so entram series/animes "a ver" ou na watchlist, sem abandonados;
//   * o progresso ganha a' watchlist e o mesmo titulo nao entra duas vezes;
//   * as series (TMDB) e os animes (AniList) caem na lista pela data certa;
//   * o TMDB sem hora fica marcado `dateOnly`; o AniList leva o instante;
//   * a consulta ao AniList e' publica, em lote, e a segunda chamada vem da
//     cache (o servidor adormecido nao pode repetir tudo).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-calendario-"));

// Fechar o SQLite antes de apagar: no Windows um ficheiro aberto da' EPERM e a
// pasta ficava em %TEMP%.
after(async () => {
  try {
    const { closeDb } = await import("../src/db/index.js");
    closeDb();
  } catch {
    /* sem base aberta */
  }
  try {
    rmSync(process.env.DB_DIR, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  } catch {
    /* ja foi */
  }
});

const { candidatosDe, montarItens, LIMITE_CANDIDATOS } = await import(
  "../src/services/calendar.js"
);
const { proximoDoTmdb } = await import("../src/services/tmdb/proximos.js");
const { proximoDoAniList, getNextAiringEpisodes } = await import(
  "../src/services/anilist.js"
);

test("candidatos: a ver + watchlist, sem abandonados nem filmes, sem repetir", () => {
  const progress = [
    { type: "tv", tmdbId: 1, title: "A ver", poster: "a.jpg", status: "watching" },
    { type: "tv", tmdbId: 2, title: "Acabada", status: "finished" },
    { type: "anime", tmdbId: 3, title: "Anime", poster: "b.jpg", status: "watching" },
    { type: "movie", tmdbId: 4, title: "Filme", status: "watching" },
    { type: "tv", tmdbId: 8, title: "Abandonada no progresso", status: "watching" },
  ];
  const library = [
    { type: "tv", tmdbId: 5, title: "Na watchlist", watchlist: 1, status: null },
    { type: "tv", tmdbId: 6, title: "Abandonada", watchlist: 1, status: "dropped" },
    { type: "anime", tmdbId: 7, title: "Anime na lista", watchlist: 1, status: null },
    { type: "tv", tmdbId: 1, title: "Copia da watchlist", watchlist: 1, status: null },
    { type: "tv", tmdbId: 8, title: "Abandonada", watchlist: 1, status: "dropped" },
    { type: "tv", tmdbId: 9, title: "Vista na biblioteca", watched: 1, status: null },
    { type: "anime", tmdbId: 10, title: "Vista mas abandonada", watched: 1, status: "dropped" },
  ];

  const c = candidatosDe(progress, library);
  assert.deepEqual(
    c.map((x) => `${x.type}:${x.tmdbId}`),
    ["tv:1", "anime:3", "tv:5", "anime:7", "tv:2", "tv:9"],
    "a ver > watchlist > acabados > vistos; o finado 'Acabada' nao desaparece"
  );
  assert.equal(c[0].title, "A ver", "o progresso ganha a' watchlist");
  assert.equal(c[0].poster, "a.jpg");
});

test("candidatos: quem acabou os episodios disponiveis continua no calendario", () => {
  // O progresso fica `finished` quando se acaba o ultimo episodio que ja' saiu.
  // A serie volta a ter estreia (temporada nova, episodio da semana seguinte) e
  // nao pode desaparecer do calendario so' por isso.
  const progress = [
    { type: "tv", tmdbId: 11, title: "Em dia", status: "finished", poster: "p.jpg" },
    { type: "anime", tmdbId: 12, title: "Anime em dia", status: "finished" },
  ];
  const c = candidatosDe(progress, []);
  assert.deepEqual(
    c.map((x) => `${x.type}:${x.tmdbId}`),
    ["tv:11", "anime:12"]
  );
  assert.equal(c[0].poster, "p.jpg");
});

test("candidatos: o teto impede uma primeira abertura de fazer centenas de pedidos", () => {
  const progress = Array.from({ length: 50 }, (_, i) => ({
    type: "tv",
    tmdbId: i + 1,
    title: `Série ${i + 1}`,
    status: "watching",
  }));
  assert.equal(candidatosDe(progress, []).length, LIMITE_CANDIDATOS);
});

test("montarItens junta TMDB + AniList, ordena e descarta quem nao tem data", () => {
  const candidatos = [
    { type: "tv", tmdbId: 10, title: "Série", poster: null },
    { type: "anime", tmdbId: 20, title: "Anime", poster: "a.jpg" },
    { type: "tv", tmdbId: 30, title: "Sem estreia", poster: null },
  ];
  const tv = new Map([
    [
      10,
      {
        season: 2,
        episode: 3,
        episodeTitle: "O regresso",
        date: "2026-12-10",
        at: "2026-12-10T12:00:00.000Z",
        dateOnly: true,
      },
    ],
  ]);
  const anime = new Map([
    [
      20,
      {
        episode: 12,
        at: "2026-12-09T18:00:00.000Z",
        dateOnly: false,
      },
    ],
  ]);

  const itens = montarItens(candidatos, tv, anime);
  assert.equal(itens.length, 2, "o candidato sem proximo episodio entrou");
  assert.equal(itens[0].type, "anime", "o dia 9 tem de vir antes do dia 10");
  assert.equal(itens[0].episode, 12);
  assert.equal(itens[0].season, null);
  assert.equal(itens[0].dateOnly, false);
  assert.equal(itens[0].source, "anilist");
  assert.equal(itens[1].source, "tmdb");
  assert.equal(itens[1].season, 2);
  assert.equal(itens[1].episode, 3);
  assert.equal(itens[1].episodeTitle, "O regresso");
  assert.equal(itens[1].date, "2026-12-10");
  assert.equal(itens[1].dateOnly, true);
});

test("proximoDoTmdb aceita so' uma data valida e marca `dateOnly`", () => {
  const p = proximoDoTmdb({
    next_episode_to_air: {
      season_number: 2,
      episode_number: 3,
      name: "O regresso",
      air_date: "2026-12-10",
    },
  });
  assert.equal(p.season, 2);
  assert.equal(p.episode, 3);
  assert.equal(p.episodeTitle, "O regresso");
  assert.equal(p.date, "2026-12-10");
  assert.equal(p.dateOnly, true);
  assert.equal(p.at, "2026-12-10T12:00:00.000Z");

  assert.equal(proximoDoTmdb({}), null);
  assert.equal(proximoDoTmdb({ next_episode_to_air: { air_date: "" } }), null);
  assert.equal(proximoDoTmdb({ next_episode_to_air: { air_date: "10/12/2026" } }), null);
});

test("proximoDoAniList guarda o instante e descarta quem nao tem hora", () => {
  const p = proximoDoAniList({
    nextAiringEpisode: { airingAt: 1796925600, episode: 5 },
  });
  assert.equal(p.episode, 5);
  assert.equal(p.dateOnly, false);
  assert.equal(p.at, "2026-12-10T18:00:00.000Z");
  assert.equal(proximoDoAniList({ nextAiringEpisode: null }), null);
  assert.equal(proximoDoAniList({ nextAiringEpisode: { airingAt: 0, episode: 5 } }), null);
});

test("getNextAiringEpisodes consulta por idMal_in, sem token, e usa a cache", async () => {
  const original = globalThis.fetch;
  let chamadas = 0;
  globalThis.fetch = async (url, opts = {}) => {
    chamadas++;
    assert.equal(String(url), "https://graphql.anilist.co");
    const body = JSON.parse(opts.body);
    assert.match(body.query, /idMal_in/);
    assert.deepEqual(body.variables.ids, [910001, 910002]);
    assert.equal(opts.headers.Authorization, undefined, "a consulta publica nao leva token");
    return new Response(
      JSON.stringify({
        data: {
          Page: {
            media: [
              {
                idMal: 910001,
                nextAiringEpisode: { airingAt: 1796925600, episode: 5 },
              },
              { idMal: 910002, nextAiringEpisode: null },
            ],
          },
        },
      })
    );
  };

  try {
    const primeira = await getNextAiringEpisodes([910001, 910002, 910001]);
    assert.equal(primeira.get(910001).episode, 5);
    assert.equal(primeira.has(910002), false, "sem proximo episodio nao entra");

    const segunda = await getNextAiringEpisodes([910001, 910002]);
    assert.equal(chamadas, 1, "a segunda chamada devia vir da cache");
    assert.equal(segunda.get(910001).episode, 5);
  } finally {
    globalThis.fetch = original;
  }
});
