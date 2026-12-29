// Testes da importacao com diferenca (MAL / AniList / Letterboxd): so' grava
// o que mudou, nao apaga valores locais com vazios da fonte e nao mexe nas
// datas da biblioteca.
import { test, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-importacao-test-"));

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
process.env.JWT_SECRET = "test";
process.env.ANILIST_CLIENT_ID = "test-client-id";
process.env.ANILIST_CLIENT_SECRET = "test-client-secret";
process.env.ANILIST_REDIRECT_URI = "http://localhost:5175/api/anilist/callback";
process.env.MAL_CLIENT_ID = "test-client-id";

const store = await import("../src/store.js");
const { camposMudados, anoDe } = await import("../src/store/importacao.js");
const { importMalList } = await import("../src/services/mal.js");
const { importAnilistList } = await import("../src/services/anilist.js");

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

let seq = 0;
const novoUser = (prefixo = "imp") => store.createUser(`${prefixo}${++seq}`, "h");

/* ===== Funcao pura ===== */

test("anoDe aceita anos validos e rejeita o resto", () => {
  assert.equal(anoDe("2010"), 2010);
  assert.equal(anoDe(2010), 2010);
  assert.equal(anoDe(""), null);
  assert.equal(anoDe(0), null);
  assert.equal(anoDe("lixo"), null);
});

test("camposMudados: vazios da fonte nao apagam o que ja existe", () => {
  const atual = {
    title: "X", titleEn: "X EN", titleRomaji: "X JP", poster: "p.jpg",
    genres: ["A"], year: 2005, watched: 1, watchlist: 0, status: null,
    score: 80, rating: 8,
  };
  const r = camposMudados(atual, {
    title: "", titleEn: null, titleRomaji: undefined, poster: null,
    genres: [], year: null, score: null, rating: null,
  });
  assert.deepEqual(r, {}, "nada muda quando a fonte nao traz valores");
});

test("camposMudados: so' devolve o campo que mudou", () => {
  const atual = {
    title: "X", poster: "p.jpg", genres: ["A"], year: 2005,
    watched: 1, watchlist: 0, status: null, score: 80, rating: 8,
  };
  const r = camposMudados(atual, {
    title: "X", poster: "p.jpg", genres: ["A"], year: "2005",
    watched: 1, watchlist: 0, score: 70, rating: 8,
  });
  assert.deepEqual(r, { score: 70 });
});

test("camposMudados: a ordem dos generos nao conta como mudanca", () => {
  const r = camposMudados({ genres: ["Drama", "Ação"] }, { genres: ["Ação", "Drama"] });
  assert.deepEqual(r, {});
});

test("camposMudados: nota 0 da fonte nao apaga a nota local", () => {
  const r = camposMudados({ score: 80, rating: 7 }, { score: 0, rating: 0 });
  assert.deepEqual(r, {});
});

test("camposMudados: visto limpa o estado 'em pausa' e a watchlist", () => {
  const atual = { watched: 0, watchlist: 1, status: "paused", score: null };
  const r = camposMudados(atual, { watched: 1, watchlist: 0 });
  assert.deepEqual(r, { watched: 1, watchlist: 0, status: null });
});

/* ===== Biblioteca (SQLite) ===== */

test("importLibraryItem: item novo entra e o igual nao escreve", () => {
  const u = novoUser("novo");
  const base = {
    userId: u.id, tmdbId: 501, type: "movie", title: "Filme", poster: "p.jpg",
    year: "2010", genres: ["Drama"], watched: 1, watchlist: 0, score: 80,
  };
  const r1 = store.importLibraryItem(base);
  assert.equal(r1.action, "new");
  const it = store.getLibraryItem(u.id, 501, "movie");
  assert.equal(it.title, "Filme");
  assert.equal(it.year, 2010);
  assert.equal(it.score, 80);
  assert.equal(it.watched, 1);

  const r2 = store.importLibraryItem({ ...base, year: "2010" });
  assert.equal(r2.action, "same");
  assert.deepEqual(r2.changed, []);
});

test("importLibraryItem: so' escreve o campo diferente e nao mexe nas datas", () => {
  const u = novoUser("diff");
  store.importLibraryItem({
    userId: u.id, tmdbId: 601, type: "movie", title: "Filme", poster: "p.jpg",
    year: 2001, genres: ["Drama"], watched: 1, watchlist: 0, score: 80,
  });
  // Datas antigas e fixas: o import nao lhes pode tocar.
  store.upsertLibrarySafe({
    userId: u.id, tmdbId: 601, type: "movie", title: "Filme", year: 2001,
    watched: true, watchlist: false, score: 80,
    updatedAt: "2020-01-01T00:00:00.000Z", watchedAt: "2020-01-02T00:00:00.000Z",
  });
  store.setLibraryRatedAt(u.id, 601, "movie", "2020-01-03T00:00:00.000Z");
  const antes = store.getLibraryItem(u.id, 601, "movie");

  const r = store.importLibraryItem({
    userId: u.id, tmdbId: 601, type: "movie", title: "Filme", poster: "p.jpg",
    year: 2001, genres: ["Drama"], watched: 1, watchlist: 0, score: 95,
  });
  assert.equal(r.action, "updated");
  assert.deepEqual(r.changed, ["score"]);

  const depois = store.getLibraryItem(u.id, 601, "movie");
  assert.equal(depois.score, 95);
  assert.equal(depois.title, "Filme");
  assert.equal(depois.poster, "p.jpg");
  assert.equal(depois.year, 2001);
  assert.deepEqual(depois.genres, ["Drama"]);
  assert.equal(depois.updatedAt, antes.updatedAt, "updated_at nao muda");
  assert.equal(depois.watchedAt, antes.watchedAt, "watched_at nao muda");
  assert.equal(depois.ratedAt, antes.ratedAt, "rated_at nao muda");
});

test("importLibraryItem: campos vazios da fonte nao apagam os locais", () => {
  const u = novoUser("vazio");
  store.importLibraryItem({
    userId: u.id, tmdbId: 7, type: "anime", title: "Anime", titleEn: "Anime EN",
    titleRomaji: "Anime JP", poster: "a.jpg", genres: ["Action"], year: 2020,
    watched: 1, watchlist: 0, score: 75,
  });
  const r = store.importLibraryItem({
    userId: u.id, tmdbId: 7, type: "anime", title: "", titleEn: null,
    titleRomaji: null, poster: null, genres: [], year: null,
    watched: 1, watchlist: 0, score: null,
  });
  assert.equal(r.action, "same");
  const it = store.getLibraryItem(u.id, 7, "anime");
  assert.equal(it.title, "Anime");
  assert.equal(it.titleEn, "Anime EN");
  assert.equal(it.titleRomaji, "Anime JP");
  assert.equal(it.poster, "a.jpg");
  assert.deepEqual(it.genres, ["Action"]);
  assert.equal(it.year, 2020);
  assert.equal(it.score, 75);
});

/* ===== Servicos ===== */

test("MAL: importa uma vez, depois so' grava a nota que mudou", async () => {
  const u = novoUser("mal");
  store.setMalTokens(u.id, { accessToken: "tok-mal", expiresAt: Date.now() + 3600000 });
  let score = 8;
  globalThis.fetch = async (url) => {
    if (!String(url).startsWith("https://api.myanimelist.net/v2/")) {
      return new Response("not mocked", { status: 404 });
    }
    return new Response(
      JSON.stringify({
        data: [
          {
            node: {
              id: 11,
              title: "Romaji",
              alternative_titles: { en: "English" },
              main_picture: { large: "p.jpg" },
              genres: [{ name: "Action" }],
              start_season: { year: 2019 },
            },
            list_status: { status: "completed", score, num_episodes_watched: 12 },
          },
        ],
      }),
      { status: 200 }
    );
  };

  const r1 = await importMalList(u.id);
  assert.deepEqual(r1, { imported: 1, added: 1, updated: 0, unchanged: 0, diary: 0 });
  const antes = store.getLibraryItem(u.id, 11, "anime");
  assert.equal(antes.title, "English");
  assert.equal(antes.titleRomaji, "Romaji");
  assert.equal(antes.score, 80);
  assert.equal(antes.watched, 1);

  score = 9;
  const r2 = await importMalList(u.id);
  assert.deepEqual(r2, { imported: 1, added: 0, updated: 1, unchanged: 0, diary: 0 });
  const depois = store.getLibraryItem(u.id, 11, "anime");
  assert.equal(depois.score, 90);
  assert.equal(depois.title, "English");
  assert.equal(depois.poster, "p.jpg");
  assert.equal(depois.updatedAt, antes.updatedAt, "updated_at nao muda");
  assert.equal(depois.watchedAt, antes.watchedAt, "watched_at nao muda");

  const r3 = await importMalList(u.id);
  assert.deepEqual(r3, { imported: 1, added: 0, updated: 0, unchanged: 1, diary: 0 });
});

test("AniList: importa com o utilizador certo e so' grava o que mudou", async () => {
  const u = novoUser("ani");
  store.setAnilistTokens(u.id, {
    accessToken: "tok-ani", refreshToken: "ref", expiresAt: Date.now() + 3600000, username: "x",
  });
  let score = 88;
  globalThis.fetch = async (url) => {
    if (String(url) !== "https://graphql.anilist.co") {
      return new Response("not mocked", { status: 404 });
    }
    return new Response(
      JSON.stringify({
        data: {
          Page: {
            pageInfo: { hasNextPage: false },
            mediaListEntry: [
              {
                media: {
                  idMal: 555,
                  title: { english: "Ani", romaji: "Ani JP" },
                  coverImage: { extraLarge: "ani.jpg" },
                  meanScore: 800,
                  genres: [{ name: "Action" }],
                },
                progress: 0,
                numEpisodesWatched: 0,
                status: "COMPLETED",
                score,
              },
            ],
          },
        },
      }),
      { status: 200 }
    );
  };

  const r1 = await importAnilistList(u.id);
  assert.deepEqual(r1, { imported: 1, added: 1, updated: 0, unchanged: 0, diary: 0 });
  const antes = store.getLibraryItem(u.id, 555, "anime");
  assert.equal(antes.title, "Ani");
  assert.equal(antes.score, 88);
  assert.equal(antes.rating, 8);
  assert.equal(antes.watched, 1);

  const r2 = await importAnilistList(u.id);
  assert.deepEqual(r2, { imported: 1, added: 0, updated: 0, unchanged: 1, diary: 0 });

  score = 60;
  const r3 = await importAnilistList(u.id);
  assert.deepEqual(r3, { imported: 1, added: 0, updated: 1, unchanged: 0, diary: 0 });
  const depois = store.getLibraryItem(u.id, 555, "anime");
  assert.equal(depois.score, 60);
  assert.equal(depois.rating, 8, "a media da comunidade fica");
  assert.equal(depois.title, "Ani");
  assert.equal(depois.updatedAt, antes.updatedAt);
});
