// "Podias gostar": perfil de gostos e sugestoes a partir das notas altas.
//
// Duas camadas:
//  - funcoes puras (`services/gostos.js`): pesos, ids, exclusao e intercalar;
//  - servico (`services/recomendacoes.js`) com o fetch global mockado: prova o
//    pedido real ao /discover do TMDB e ao /anime do Jikan, com os generos
//    traduzidos da biblioteca convertidos em ids, a biblioteca excluida e o
//    recurso ao genero mais forte quando o cruzamento dos dois nao da nada.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_DIR = mkdtempSync(join(tmpdir(), "meida-test-gostos-"));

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
process.env.TMDB_API_KEY = "teste";

const {
  NOTA_ALTA,
  MIN_NOTAS_ALTAS,
  MAX_GENEROS,
  LIMITE,
  perfilDeGostos,
  idsDeGeneros,
  chavesDaBiblioteca,
  intercalar,
  mapaDeGenerosAnime,
} = await import("../src/services/gostos.js");
const { sugestoesParaBiblioteca } = await import("../src/services/recomendacoes.js");
const { __limparCacheTmdb } = await import("../src/services/tmdb/base.js");

const json = (corpo, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

const GENEROS_TMDB = {
  movie: {
    "en-US": [
      [28, "Action"], [12, "Adventure"], [35, "Comedy"], [878, "Science Fiction"],
      [27, "Horror"], [9648, "Mystery"], [37, "Western"],
    ],
    "pt-PT": [
      [28, "Ação"], [12, "Aventura"], [35, "Comédia"], [878, "Ficção científica"],
      [27, "Terror"], [9648, "Mistério"], [37, "Faroeste"],
    ],
  },
  tv: {
    "en-US": [[10759, "Action & Adventure"], [18, "Drama"], [35, "Comedy"]],
    "pt-PT": [[10759, "Ação e Aventura"], [18, "Drama"], [35, "Comédia"]],
  },
};

const filme = (id, title) => ({
  id, title, overview: "", poster_path: `/f${id}.jpg`, release_date: "2020-01-01", vote_average: 8.1,
});
const serie = (id, title) => ({
  id, name: title, overview: "", poster_path: `/s${id}.jpg`, first_air_date: "2021-01-01", vote_average: 8.3,
});
const anime = (id, title) => ({
  mal_id: id,
  title,
  title_english: title,
  type: "TV",
  score: 8.9,
  synopsis: "",
  year: 2020,
  aired: { prop: { from: { year: 2020 } } },
  images: { jpg: { large_image_url: `https://cdn.exemplo/${id}.jpg` } },
});

function respostaTmdb(url) {
  if (url.pathname.startsWith("/3/genre/")) {
    const tipo = url.pathname.includes("/genre/movie/") ? "movie" : "tv";
    const lang = url.searchParams.get("language") || "en-US";
    const lista = GENEROS_TMDB[tipo][lang] || GENEROS_TMDB[tipo]["en-US"];
    return json({ genres: lista.map(([id, name]) => ({ id, name })) });
  }
  if (url.pathname === "/3/discover/movie") {
    const g = url.searchParams.get("with_genres");
    if (g === "28,878") {
      return json({
        page: 1,
        total_pages: 1,
        results: [
          filme(100, "Ja na biblioteca"),
          filme(201, "Filme A"),
          filme(202, "Filme B"),
          filme(203, "Filme C"),
        ],
      });
    }
    if (g === "27,9648") return json({ page: 1, total_pages: 1, results: [] });
    if (g === "27") {
      return json({ page: 1, total_pages: 1, results: [filme(501, "Terror A"), filme(502, "Terror B")] });
    }
    return json({ page: 1, total_pages: 1, results: [] });
  }
  if (url.pathname === "/3/discover/tv") {
    const g = url.searchParams.get("with_genres");
    if (g === "10759,18") {
      return json({
        page: 1,
        total_pages: 1,
        results: [
          serie(300, "Serie na biblioteca"),
          serie(302, "Serie A"),
          serie(301, "Serie na biblioteca 2"),
          serie(303, "Serie B"),
        ],
      });
    }
    return json({ page: 1, total_pages: 1, results: [] });
  }
  return json({}, 404);
}

function respostaJikan(url) {
  if (url.pathname.endsWith("/genres/anime")) {
    const data =
      url.searchParams.get("filter") === "themes"
        ? [{ mal_id: 99, name: "Gore" }]
        : [
            { mal_id: 1, name: "Action" },
            { mal_id: 24, name: "Sci-Fi" },
            { mal_id: 30, name: "Sports" },
            { mal_id: 10, name: "Fantasy" },
          ];
    return json({ data });
  }
  if (url.pathname.endsWith("/anime")) {
    const g = url.searchParams.get("genres");
    if (g === "1,24") {
      return json({
        data: [
          anime(400, "Anime na biblioteca"),
          anime(401, "Anime A"),
          anime(402, "Anime B"),
        ],
        pagination: { current_page: 1, has_next_page: false },
      });
    }
    return json({ data: [], pagination: { current_page: 1, has_next_page: false } });
  }
  return json({}, 404);
}

async function comFetch(handler, fn) {
  const real = globalThis.fetch;
  const chamadas = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    chamadas.push(u);
    return handler(new URL(u));
  };
  try {
    return await fn(chamadas);
  } finally {
    globalThis.fetch = real;
  }
}

test("perfilDeGostos: 2 notas altas, pesos pela nota, agrupado por tipo", () => {
  const perfil = perfilDeGostos([
    { type: "movie", tmdbId: 1, score: 95, genres: ["Action", "Science Fiction"] },
    { type: "movie", tmdbId: 2, score: 85, genres: ["Action", "Comedy"] },
    { type: "movie", tmdbId: 3, score: 60, genres: ["Horror"] },
    { type: "tv", tmdbId: 10, score: 90, genres: ["Drama"] },
    { type: "manga", tmdbId: 9, score: 99, genres: ["Action"] },
  ]);
  assert.ok(perfil);
  assert.equal(perfil.baseadoEm, 3);
  assert.deepEqual(perfil.pesos.movie, [
    ["action", 16 + 6],
    ["science fiction", 16],
    ["comedy", 6],
  ]);
  assert.deepEqual(perfil.pesos.tv, [["drama", 11]]);
  assert.deepEqual(perfil.pesos.anime, []);
  assert.equal(NOTA_ALTA, 80);
  assert.equal(MIN_NOTAS_ALTAS, 2);
  assert.equal(MAX_GENEROS, 2);
  assert.equal(LIMITE, 18);
});

test("perfilDeGostos: menos de 2 notas altas, ou sem generos, nao ha' perfil", () => {
  assert.equal(perfilDeGostos([{ type: "movie", score: 95, genres: ["Action"] }]), null);
  assert.equal(
    perfilDeGostos([
      { type: "movie", score: 95, genres: [] },
      { type: "tv", score: 90 },
    ]),
    null
  );
  assert.equal(perfilDeGostos(null), null);
  // Exatamente no limiar conta; um titulo de 79 nao conta nem e' genero extra.
  const p = perfilDeGostos([
    { type: "movie", score: NOTA_ALTA, genres: ["Action"] },
    { type: "movie", score: NOTA_ALTA, genres: ["Action", "Action"] },
    { type: "movie", score: 79, genres: ["Horror"] },
  ]);
  assert.ok(p);
  assert.equal(p.baseadoEm, 2);
  assert.deepEqual(p.pesos.movie, [["action", 2]]);
});

test("idsDeGeneros: segue o peso, ignora nomes desconhecidos e nao repete ids", () => {
  const mapa = new Map([
    ["action", 28],
    ["ação", 28],
    ["science fiction", 878],
    ["comedy", 35],
  ]);
  assert.deepEqual(
    idsDeGeneros([["action", 22], ["ação", 20], ["science fiction", 16], ["comedy", 6]], mapa, 2),
    [28, 878]
  );
  assert.deepEqual(idsDeGeneros([["nao existe", 99], ["comedy", 1]], mapa, 2), [35]);
  assert.deepEqual(idsDeGeneros([], mapa), []);
  assert.deepEqual(idsDeGeneros([["action", 1]], null), []);
});

test("intercalar, chavesDaBiblioteca e mapaDeGenerosAnime", () => {
  assert.deepEqual(intercalar([[1, 2, 3], [10], [100, 200, 300]], 5), [1, 10, 100, 2, 200]);
  assert.deepEqual(intercalar([[], [1, 2], null]), [1, 2]);
  assert.deepEqual(intercalar([], 10), []);

  const chaves = chavesDaBiblioteca([
    { type: "movie", tmdbId: 1 },
    { type: "anime", tmdbId: 20 },
    { type: "movie" },
  ]);
  assert.ok(chaves.has("movie:1") && chaves.has("anime:20"));
  assert.equal(chaves.size, 2);

  const mapa = mapaDeGenerosAnime(
    [{ id: 1, name: "Action" }, { id: 24, name: "Sci-Fi" }, { id: 30, name: "Sports" }],
    { Action: "Ação", "Sci-Fi": "Ficção científica" }
  );
  assert.equal(mapa.get("action"), 1);
  assert.equal(mapa.get("ação"), 1);
  assert.equal(mapa.get("sci-fi"), 24);
  assert.equal(mapa.get("ficção científica"), 24);
  assert.equal(mapa.get("sports"), 30);
});

test("sugestoesParaBiblioteca: TMDB + Jikan, generos traduzidos, exclusao e intercalar", async () => {
  __limparCacheTmdb();
  const biblioteca = [
    { type: "movie", tmdbId: 1, score: 95, genres: ["Action", "Science Fiction"] },
    { type: "movie", tmdbId: 2, score: 85, genres: ["Action", "Comedy"] },
    { type: "movie", tmdbId: 3, score: 60, genres: ["Horror"] },
    { type: "movie", tmdbId: 100, score: null, watchlist: true, genres: [] },
    { type: "tv", tmdbId: 10, score: 90, genres: ["Ação e Aventura", "Drama"] },
    { type: "tv", tmdbId: 300, score: null, watchlist: true, genres: [] },
    { type: "tv", tmdbId: 301, score: null, watchlist: true, genres: [] },
    { type: "anime", tmdbId: 20, score: 88, genres: ["Ação", "Sci-Fi"] },
    { type: "anime", tmdbId: 400, score: null, watchlist: true, genres: [] },
  ];
  await comFetch(
    (url) => {
      if (url.hostname === "api.themoviedb.org") return respostaTmdb(url);
      if (url.hostname === "api.tenrai.org" || url.hostname === "api.jikan.moe") return respostaJikan(url);
      return json({}, 404);
    },
    async (chamadas) => {
      const itens = await sugestoesParaBiblioteca(biblioteca, {
        titleLang: "en-US",
        overviewLang: "en-US",
        genreLang: "en-US",
      });
      assert.deepEqual(
        itens.map((i) => `${i.type}:${i.id}`),
        [
          "movie:201", "tv:302", "anime:401",
          "movie:202", "tv:303", "anime:402",
          "movie:203",
        ]
      );

      const discoverMovie = chamadas.find(
        (u) => u.includes("/discover/movie") && u.includes("with_genres=28")
      );
      assert.ok(discoverMovie, "faltou o pedido de filmes ao /discover");
      const qm = new URL(discoverMovie).searchParams;
      assert.equal(qm.get("with_genres"), "28,878");
      assert.equal(qm.get("sort_by"), "vote_average.desc");
      assert.equal(qm.get("vote_count.gte"), "100");

      const discoverTv = chamadas.find((u) => u.includes("/discover/tv"));
      assert.ok(discoverTv, "faltou o pedido de series ao /discover");
      assert.equal(new URL(discoverTv).searchParams.get("with_genres"), "10759,18");

      const discoverAnime = chamadas.find((u) => u.includes("/anime?") && u.includes("genres="));
      assert.ok(discoverAnime, "faltou o pedido de anime");
      const qa = new URL(discoverAnime).searchParams;
      assert.equal(qa.get("genres"), "1,24");
      assert.equal(qa.get("order_by"), "score");

      assert.ok(
        !chamadas.some((u) => u.includes("with_genres=27")),
        "o titulo com nota 60 nao pode entrar no perfil"
      );
    }
  );
});

test("sugestoesParaBiblioteca: se o par de generos nao der nada, tenta o primeiro", async () => {
  const biblioteca = [
    { type: "movie", tmdbId: 11, score: 95, genres: ["Horror"] },
    { type: "movie", tmdbId: 12, score: 81, genres: ["Mystery"] },
  ];
  await comFetch(
    (url) => {
      if (url.hostname === "api.themoviedb.org") return respostaTmdb(url);
      if (url.hostname === "api.tenrai.org" || url.hostname === "api.jikan.moe") return respostaJikan(url);
      return json({}, 404);
    },
    async (chamadas) => {
      const itens = await sugestoesParaBiblioteca(biblioteca, {
        titleLang: "en-US",
        overviewLang: "en-US",
      });
      assert.deepEqual(
        itens.map((i) => `${i.type}:${i.id}`),
        ["movie:501", "movie:502"]
      );
      const pedidos = chamadas
        .filter((u) => u.includes("/discover/movie"))
        .map((u) => new URL(u).searchParams.get("with_genres"));
      assert.deepEqual(pedidos, ["27,9648", "27"]);
    }
  );
});

test("sugestoesParaBiblioteca: no maximo 2 paginas por tipo (sem pedir a 3.a)", async () => {
  __limparCacheTmdb();
  const biblioteca = [
    { type: "movie", tmdbId: 1, score: 95, genres: ["Action", "Science Fiction"] },
    { type: "movie", tmdbId: 2, score: 90, genres: ["Action", "Science Fiction"] },
  ];
  // Cada pagina traz 5 itens (10 no total, ainda abaixo de LIMITE=18) e
  // `total_pages: 3` deixa `hasMore` verdadeiro depois da pagina 2. Sem o
  // `PAGINAS_MAX = 2` o loop pedia a pagina 3. So' ha' perfil de filmes.
  const paginasPedidas = [];
  const pagina = (n) =>
    Array.from({ length: 5 }, (_, i) => filme(n * 100 + i + 1, `Pagina ${n} - ${i + 1}`));
  await comFetch(
    (url) => {
      if (url.hostname !== "api.themoviedb.org") return json({}, 404);
      if (url.pathname.startsWith("/3/genre/")) return respostaTmdb(url);
      if (url.pathname === "/3/discover/movie") {
        assert.equal(url.searchParams.get("with_genres"), "28,878");
        const p = Number(url.searchParams.get("page") || 1);
        paginasPedidas.push(p);
        return json({ page: p, total_pages: 3, results: pagina(p) });
      }
      return json({}, 404);
    },
    async () => {
      const itens = await sugestoesParaBiblioteca(biblioteca, {
        titleLang: "en-US",
        overviewLang: "en-US",
        genreLang: "en-US",
      });
      assert.deepEqual(paginasPedidas, [1, 2]);
      assert.deepEqual(
        itens.map((i) => i.id).slice().sort((a, b) => a - b),
        [101, 102, 103, 104, 105, 201, 202, 203, 204, 205]
      );
      assert.equal(itens.some((i) => i.id >= 300), false, "pediu a pagina 3");
    }
  );
});

test("sugestoesParaBiblioteca: sem notas altas suficientes nao faz pedidos", async () => {
  let chamadas = 0;
  const real = globalThis.fetch;
  globalThis.fetch = async () => {
    chamadas++;
    return json({}, 200);
  };
  try {
    const r = await sugestoesParaBiblioteca(
      [
        { type: "movie", tmdbId: 1, score: 95, genres: ["Action"] },
        { type: "movie", tmdbId: 2, score: 70, genres: ["Action"] },
      ],
      { titleLang: "en-US", overviewLang: "en-US" }
    );
    assert.deepEqual(r, []);
    assert.equal(chamadas, 0);
  } finally {
    globalThis.fetch = real;
  }
});
