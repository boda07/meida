// Testes offline contra as fixtures reais das APIs externas.
//
// As respostas reais ficam em `fixtures/externos/` (gravadas com
// `node scripts/sondar-externos.mjs --gravar`). Aqui nao ha rede: o
// `globalThis.fetch` e' substituido por um roteador que serve as fixtures, e o
// `DB_DIR` aponta para uma pasta temporaria (a cache em disco nao toca no repo).
//
// Cobre: TMDB (filme e serie), Jikan/Tenrai + AniList, OpenSubtitles, MegaPlay
// (pagina + getSources cifrado), Anikoto (formas) e a classificacao de todos os
// players gravados (vivo/morto).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classificarPaginaPlayer, bloqueioWaf } from "../server/src/services/providerRegras.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIX = path.join(RAIZ, "fixtures", "externos");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "meida-fixtures-"));

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) {
    console.log("  OK    " + nome);
    ok++;
  } else {
    console.log("  FALHA " + nome + (extra ? "  ->  " + extra : ""));
    falhou++;
  }
}

function lerFx(rel) {
  return JSON.parse(fs.readFileSync(path.join(FIX, rel), "utf8"));
}

const tmdbFilme = lerFx("tmdb-filme-550.json");
const tmdbSerie = lerFx("tmdb-serie-1399.json");
const jikan = lerFx("jikan-anime-21.json");
const anilist = lerFx("anilist-media-21.json");
const opensubtitles = lerFx("opensubtitles-tt0137523-pt-pt.json");
const megaplayPagina = lerFx("megaplay-pagina.json");
const megaplayFontes = lerFx("megaplay-fontes.json");
const anikotoRecent = lerFx("anikoto-recent.json");
const anikotoSerie = lerFx("anikoto-serie.json");

function respostaJson(valor, status = 200) {
  return new Response(JSON.stringify(valor), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// O ambiente tem de estar definido ANTES de importar o config/servicos (o
// dotenv nao sobrescreve variaveis ja' existentes).
process.env.DB_DIR = TMP;
process.env.TMDB_API_KEY = "fixture";
process.env.TMDB_ACCESS_TOKEN = "";
process.env.OPENSUBTITLES_API_KEY = "fixture";

const pedidos = [];
let router = () => respostaJson({ error: "nao esperado nesta fixture" }, 404);

globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  const metodo = String(opts.method || "GET").toUpperCase();
  pedidos.push({ url: u, metodo, headers: opts.headers || {}, body: opts.body || null });
  const r = await router(u, metodo, opts);
  if (r instanceof Response) return r;
  return respostaJson(r);
};

try {
  const { getDetails } = await import("../server/src/services/tmdb.js");
  const { getAnimeDetails } = await import("../server/src/services/jikan/detalhes.js");
  const { searchSubtitles, entradasOpenSubtitles } = await import("../server/src/services/subtitles.js");
  const { extrairMegaPlayNativo, tracksParaSubtitulos } = await import(
    "../server/src/services/megaplayNativo.js"
  );

  console.log("");
  console.log("  1) TMDB: filme 550 e serie 1399 a partir das fixtures");
  {
    router = (u, metodo) => {
      if (metodo === "POST") return anilist.corpo;
      if (u.includes("/videos")) return { results: [] };
      if (u.includes("/genre/")) return { genres: [] };
      if (/\/movie\/550(\?|$)/.test(u)) return tmdbFilme.corpo;
      if (/\/tv\/1399(\?|$)/.test(u)) return tmdbSerie.corpo;
      return respostaJson({ error: "fora da fixture" }, 404);
    };
    const filme = await getDetails("movie", 550);
    ok_("filme: titulo localizado da fixture", filme.title === "Clube de Combate", filme.title);
    ok_("filme: id e tipo", filme.id === 550 && filme.type === "movie", JSON.stringify([filme.id, filme.type]));
    ok_("filme: imdbId tirado de external_ids", filme.imdbId === "tt0137523", filme.imdbId);
    ok_(
      "filme: elenco com nomes da fixture",
      filme.cast.length > 0 && filme.cast[0].name === tmdbFilme.corpo.credits.cast[0].name,
      JSON.stringify(filme.cast[0])
    );
    ok_(
      "filme: realizadores incluem David Fincher",
      filme.directors.some((p) => p.name === "David Fincher"),
      JSON.stringify(filme.directors.map((p) => p.name))
    );
    ok_("filme: propriedade collection existe (null na fixture)", filme.collection === null, JSON.stringify(filme.collection));

    const serie = await getDetails("tv", 1399);
    ok_("serie: titulo localizado da fixture", serie.title === "A Guerra dos Tronos", serie.title);
    ok_("serie: imdbId tirado de external_ids", serie.imdbId === "tt0944947", serie.imdbId);
    ok_("serie: totalSeasons da fixture", serie.totalSeasons === tmdbSerie.corpo.number_of_seasons, String(serie.totalSeasons));
    ok_(
      "serie: temporadas sem a temporada 0",
      Array.isArray(serie.seasons) &&
        serie.seasons.length === tmdbSerie.corpo.seasons.filter((s) => s.season_number > 0).length &&
        serie.seasons.every((s) => s.seasonNumber > 0),
      JSON.stringify(serie.seasons)
    );
    ok_(
      "serie: criadores incluem David Benioff e D.B. Weiss",
      serie.creators.some((p) => /David Benioff/i.test(p.name)) &&
        serie.creators.some((p) => /Weiss/i.test(p.name)),
      JSON.stringify(serie.creators.map((p) => p.name))
    );
  }

  console.log("");
  console.log("  2) Jikan/Tenrai + AniList: anime 21 (One Piece) a partir das fixtures");
  {
    router = (u, metodo) => {
      if (metodo === "POST" && u === "https://graphql.anilist.co") return anilist.corpo;
      if (u.includes("/anime/21/full")) return jikan.corpo;
      if (u.includes("/anime/21/episodes")) {
        return { pagination: { items: { total: 1150 }, last_visible_page: 12 } };
      }
      if (u.includes("/anime/21/videos")) return { data: { promo: [] } };
      if (u.includes("/genre/")) return { genres: [] };
      return respostaJson({ error: "fora da fixture" }, 404);
    };
    const anime = await getAnimeDetails(21, { overviewLang: "en", genreLang: "en" });
    ok_("anime: id e malId", anime.id === 21 && anime.malId === 21, JSON.stringify([anime.id, anime.malId]));
    ok_("anime: titulo da fixture Jikan/Tenrai", anime.title === "One Piece", anime.title);
    ok_("anime: anilistId da fixture AniList", anime.anilistId === anilist.corpo.data.Media.id, String(anime.anilistId));
    ok_("anime: banner do AniList", anime.backdrop === anilist.corpo.data.Media.bannerImage, String(anime.backdrop));
    ok_(
      "anime: elenco de vozes normalizado do AniList",
      anime.cast.length > 0 && anime.cast[0].character && anime.cast[0].voiceActor,
      JSON.stringify(anime.cast[0])
    );
    ok_(
      "anime: realizadores e estudios do AniList",
      anime.directors.length > 0 && anime.studios.includes("Toei Animation"),
      JSON.stringify({ directors: anime.directors.map((p) => p.name), studios: anime.studios })
    );
    ok_("anime: total de episodios do endpoint de episodios", anime.episodeCount === 1150, String(anime.episodeCount));
    ok_(
      "anime: generos da fixture Jikan/Tenrai",
      JSON.stringify(anime.genres) === JSON.stringify(jikan.corpo.data.genres.map((g) => g.name)),
      JSON.stringify(anime.genres)
    );
    ok_("anime: o pedido do Jikan/Tenrai bateu na fixture (sem rede)", pedidos.some((p) => p.url.includes("/anime/21/full")));
  }

  console.log("");
  console.log("  3) OpenSubtitles: pesquisa por IMDB e entradas do player");
  {
    router = (u) => {
      if (u.includes("api.opensubtitles.com/api/v1/subtitles")) return opensubtitles.corpo;
      return respostaJson({ error: "fora da fixture" }, 404);
    };
    const lista = await searchSubtitles({ imdb: "tt0137523", languages: "pt-pt" });
    const pedido = pedidos.filter((p) => new URL(p.url).hostname === "api.opensubtitles.com").at(-1);
    ok_("pesquisa: devolve resultados da fixture", lista.length > 0 && lista.length <= 12, String(lista.length));
    ok_(
      "pesquisa: pede imdb_id correto e pt-pt",
      Boolean(pedido) &&
        pedido.url.includes("imdb_id=0137523") &&
        pedido.url.includes("languages=pt-pt") &&
        !pedido.url.includes("languages=pt%2C"),
      pedido?.url
    );
    ok_("pesquisa: envia a chave configurada", pedido?.headers?.["Api-Key"] === "fixture", JSON.stringify(pedido?.headers));
    const fileIdsFixture = new Set(
      opensubtitles.corpo.data.map((d) => String(d.attributes?.files?.[0]?.file_id)).filter(Boolean)
    );
    ok_(
      "pesquisa: todas as legendas vem da fixture e a primeira e' PT-PT",
      lista.every((s) => fileIdsFixture.has(s.fileId)) && lista[0].lang === "pt-PT",
      JSON.stringify(lista[0])
    );
    const entradas = entradasOpenSubtitles(lista);
    ok_("entradas: uma por resultado com ficheiro", entradas.length === lista.length, String(entradas.length));
    ok_(
      "entradas: URL aponta para a rota de download do player",
      entradas[0].url === `/api/subtitles/download/${lista[0].fileId}` &&
        entradas[0].source === "opensubtitles",
      JSON.stringify(entradas[0])
    );
  }

  console.log("");
  console.log("  4) MegaPlay: pagina com data-id e getSources cifrado da fixture");
  {
    const embedUrl = megaplayPagina.meta.url;
    router = (u) => {
      if (u === embedUrl) return new Response(megaplayPagina.corpo, { status: 200, headers: { "content-type": "text/html" } });
      if (u.includes("/stream/getSources?id=")) return megaplayFontes.corpo;
      return respostaJson({ error: "fora da fixture" }, 404);
    };
    const res = await extrairMegaPlayNativo({ embedUrl });
    ok_("extrai: ok com a pagina e o getSources das fixtures", res.ok === true, JSON.stringify(res));
    ok_("extrai: m3u8 decifrado", res.ok && /^https:\/\//.test(res.m3u8) && res.m3u8.includes(".m3u8"), res.m3u8);
    ok_("extrai: tracks da fixture", res.ok && Array.isArray(res.tracks) && res.tracks.length === megaplayFontes.corpo.tracks.length, String(res.tracks?.length));
    const legendas = res.ok ? tracksParaSubtitulos(res.tracks) : [];
    ok_(
      "extrai: tracksParaSubtitulos deixa a legenda e tira as miniaturas",
      legendas.length === 1 && legendas[0].label === "English" && /\.vtt$/.test(legendas[0].url),
      JSON.stringify(legendas)
    );
  }

  console.log("");
  console.log("  5) Anikoto: forma das fixtures de recent e series");
  {
    const itens = anikotoRecent.corpo.data;
    ok_("recent: corpo com ok e lista", anikotoRecent.corpo.ok === true && Array.isArray(itens) && itens.length > 0, String(itens?.length));
    ok_(
      "recent: cada item tem id, title e mal_id/ani_id",
      itens.every((x) => x.id != null && typeof x.title === "string" && ("mal_id" in x || "ani_id" in x))
    );
    const serie = anikotoSerie.corpo.data;
    ok_(
      "serie: anime com id e episodios",
      anikotoSerie.corpo.ok === true && serie?.anime?.id === anikotoSerie.meta.anikotoId && Array.isArray(serie.episodes) && serie.episodes.length > 0,
      JSON.stringify({ anime: serie?.anime?.id, eps: serie?.episodes?.length })
    );
    ok_(
      "serie: embed_url.sub e' MegaPlay",
      serie.episodes.some((e) => typeof e?.embed_url?.sub === "string" && e.embed_url.sub.includes("megaplay.buzz")),
      JSON.stringify(serie.episodes.map((e) => e.embed_url))
    );
  }

  console.log("");
  console.log("  6) Players: todos os HTML gravados classificam como na fixture");
  {
    const dir = path.join(FIX, "players");
    const ficheiros = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
    ok_("ha fixtures de players", ficheiros.length >= 16, String(ficheiros.length));
    for (const f of ficheiros) {
      const fx = lerFx(path.join("players", f));
      const estado = classificarPaginaPlayer(fx.meta.url, fx.meta.status, fx.corpo);
      const esperadoVivo = fx.meta.estado === "vivo";
      ok_(
        `player ${fx.meta.id}: ${fx.meta.estado} (${esperadoVivo ? "ok" : fx.meta.motivo})`,
        estado.ok === esperadoVivo,
        JSON.stringify({ esperado: fx.meta.estado, obtido: estado })
      );
    }
    const vidapi = lerFx(path.join("players", "vidapi.json"));
    ok_("player vidapi: fixture morto (HTTP 403)", vidapi.meta.estado === "morto" && vidapi.meta.status === 403);
    const vidrift = lerFx(path.join("players", "vidrift.json"));
    ok_("player vidrift: 403 em iframe conta como vivo", vidrift.meta.estado === "vivo" && vidrift.meta.status === 403 && vidrift.meta.motivo === null);
    const vidlink = lerFx(path.join("players", "vidlink.json"));
    ok_(
      "player vidlink: HTTP vivo mas reproducao registada como falha (fzmovies, 428)",
      vidlink.meta.estado === "vivo" &&
        vidlink.meta.reproducao?.estado === "falha" &&
        /fzmovies/.test(vidlink.meta.reproducao?.motivo || "") &&
        /428/.test(vidlink.meta.reproducao?.motivo || ""),
      JSON.stringify(vidlink.meta.reproducao || null)
    );
    const superembed = lerFx(path.join("players", "superembed.json"));
    ok_("player superembed: corpo grande marcado como truncado", superembed.meta.truncado === true && superembed.corpo.length === 200000, String(superembed.corpo.length));
    ok_(
      "desafio anti-bot (Cloudflare) nao e' provider morto",
      Boolean(bloqueioWaf(403, "<title>Just a moment...</title>", new Headers({ "cf-mitigated": "challenge" }))) &&
        Boolean(bloqueioWaf(403, "error code: 1020", null))
    );
    ok_(
      "403 normal e 200 nao sao bloqueio WAF",
      bloqueioWaf(403, "Forbidden", null) === null &&
        bloqueioWaf(200, "Just a moment...", null) === null
    );
  }
} finally {
  fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
