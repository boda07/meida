// Fixtures das APIs externas + sonda agendada.
//
// Uso:
//   node scripts/sondar-externos.mjs --gravar     grava respostas reais nas fixtures
//   node scripts/sondar-externos.mjs              compara as respostas reais com as fixtures
//   node scripts/sondar-externos.mjs --relatorio sonda.json --markdown sonda.md
//
// A sonda fala DIRECTAMENTE com TMDB, Tenrai/Jikan, AniList, OpenSubtitles,
// MegaPlay, Anikoto e os players. Nao arranca o servidor, nao usa o FadeHost,
// nao toca na base de dados e nao precisa de `npm install` (so' imports sem
// dependencias). O yaml `.github/workflows/sonda-externos.yml` corre-a todos os
// dias e abre/actualiza uma issue quando um provider muda ou morre.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROVIDERS, ANIME_PROVIDERS, PROVIDER_MOVIESAPI } from "../server/src/services/providers.js";
import { classificarPaginaPlayer, bloqueioWaf } from "../server/src/services/providerRegras.js";
import { alvosReproducao, executarReproducao } from "./reproducaoPlayers.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIX = path.join(RAIZ, "fixtures", "externos");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MAX_CORPO_PLAYER = 200000;

// Carrega server/.env quando existe (desenvolvimento local). No GitHub Actions
// nao ha ficheiro; as chaves vem dos secrets como variaveis de ambiente.
try {
  process.loadEnvFile(path.join(RAIZ, "server", ".env"));
} catch {
  /* sem .env local */
}

const OPCOES = {
  gravar: false,
  relatorio: "",
  markdown: "",
  semReproducao: false,
  ajuda: false,
};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === "--gravar") OPCOES.gravar = true;
  else if (a === "--relatorio") OPCOES.relatorio = process.argv[++i] || "";
  else if (a === "--markdown") OPCOES.markdown = process.argv[++i] || "";
  else if (a === "--sem-reproducao") OPCOES.semReproducao = true;
  else if (a === "--ajuda" || a === "-h") OPCOES.ajuda = true;
}
if (OPCOES.ajuda) {
  console.log(
    "Uso: node scripts/sondar-externos.mjs [--gravar] [--sem-reproducao] [--relatorio ficheiro.json] [--markdown ficheiro.md]"
  );
  process.exit(0);
}

const ANILIST_QUERY = `query($id:Int){Media(idMal:$id,type:ANIME){id idMal title{romaji english native} description(asHtml:false) coverImage{extraLarge large} bannerImage startDate{year} averageScore meanScore genres episodes duration format staff(perPage:25,sort:[RELEVANCE,ID]){edges{role node{id name{full} image{large medium}}}} characters(perPage:10,sort:[ROLE,RELEVANCE,ID]){edges{role node{id name{full} image{large medium}} voiceActors(sort:[RELEVANCE,ID]){id name{full} image{large medium} languageV2}}} studios{edges{isMain node{id name}}}}}`;

const JIKAN_URLS = [
  { nome: "Tenrai", url: "https://api.tenrai.org/v1/anime/21/full" },
  { nome: "Jikan", url: "https://api.jikan.moe/v4/anime/21/full" },
];

function lerJson(abs) {
  return JSON.parse(fs.readFileSync(abs, "utf8"));
}

function lerFixture(rel) {
  return lerJson(path.join(FIX, rel));
}

// As respostas reais trazem titulos em japones/chinês (CJK). O JSON guarda-os
// como `\uXXXX` para o repositorio nao ter CJK literal (regra do AGENTS.md);
// o `JSON.parse` devolve exatamente o mesmo texto.
function escaparCjkJson(texto) {
  return texto.replace(/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/g, (c) =>
    String.fromCharCode(92) + "u" + c.charCodeAt(0).toString(16).padStart(4, "0")
  );
}

function escreverFixture(rel, meta, corpo) {
  const abs = path.join(FIX, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, escaparCjkJson(JSON.stringify({ meta, corpo }, null, 2) + "\n"), "utf8");
}

function fixtureExiste(rel) {
  return fs.existsSync(path.join(FIX, rel));
}

async function pedir(url, opts = {}) {
  const { method = "GET", headers = {}, body, timeoutMs = 15000 } = opts;
  const res = await fetch(url, {
    method,
    headers: { "user-agent": UA, ...headers },
    body,
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const texto = await res.text();
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {
    /* resposta de texto (HTML, etc.) */
  }
  return { status: res.status, ok: res.ok, texto, json, headers: res.headers };
}

function resumoErro(e) {
  return e?.cause?.code || e?.name || e?.message || "erro de rede";
}

/* ------------------------------------------------------------------------- */
/* Resumos (contrato) de cada resposta                                       */
/* ------------------------------------------------------------------------- */

function resumoTmdb(json, tipo) {
  if (!json || json.id == null) return null;
  const r = {
    id: json.id,
    tituloOriginal: tipo === "movie" ? json.original_title || null : json.original_name || null,
    data: tipo === "movie" ? json.release_date || null : json.first_air_date || null,
    imdb: json.external_ids?.imdb_id || json.imdb_id || null,
    temTitulo: Boolean(json.title || json.name),
    temCast: (json.credits?.cast || []).length > 0,
    temPosters: (json.images?.posters || []).length > 0,
    generos: (json.genres || []).map((g) => g.id).sort((a, b) => a - b),
    duracao: tipo === "movie" ? json.runtime ?? null : json.episode_run_time?.[0] ?? null,
  };
  if (tipo === "tv") {
    r.temporadas = json.number_of_seasons ?? null;
    r.episodios = json.number_of_episodes ?? null;
    r.blocosTemporada = (json.seasons || []).length;
  }
  return r;
}

function resumoJikan(json) {
  const a = json?.data;
  if (!a?.mal_id) return null;
  const ano = a.aired?.prop?.from?.year || (a.aired?.from ? new Date(a.aired.from).getFullYear() : null);
  return {
    mal_id: a.mal_id,
    titulo: a.title || null,
    tituloIngles: a.title_english || null,
    tipo: a.type || null,
    episodios: a.episodes ?? null,
    ano: ano || null,
    temScore: typeof a.score === "number" && a.score > 0,
    temImagem: Boolean(a.images?.jpg?.large_image_url || a.images?.jpg?.image_url),
    generos: (a.genres || []).map((g) => g.name).sort(),
    temSinopse: Boolean(a.synopsis),
  };
}

function resumoAnilist(json) {
  const m = json?.data?.Media;
  if (!m?.id) return null;
  return {
    id: m.id,
    idMal: m.idMal ?? null,
    formato: m.format || null,
    tituloRomaji: m.title?.romaji || null,
    tituloIngles: m.title?.english || null,
    ano: m.startDate?.year ?? null,
    episodios: m.episodes ?? null,
    temBanner: Boolean(m.bannerImage),
    temDescricao: Boolean(m.description),
    generos: (m.genres || []).length,
    staff: (m.staff?.edges || []).length,
    personagens: (m.characters?.edges || []).length,
    estudios: (m.studios?.edges || []).map((e) => e?.node?.name).filter(Boolean).sort(),
  };
}

function resumoOpenSubtitles(json) {
  if (!Array.isArray(json?.data)) return null;
  const primeiro = json.data[0]?.attributes;
  return {
    temResultados: json.data.length > 0,
    temFicheiro: Boolean(primeiro?.files?.[0]?.file_id),
    campos: Boolean(primeiro && "language" in primeiro && "release" in primeiro && "download_count" in primeiro),
  };
}

function resumoMegaplay(paginaHtml, fontesJson, paginaStatus, fontesStatus) {
  const dataId = /data-id="(\d+)"/.exec(String(paginaHtml || ""))?.[1] || null;
  return {
    paginaStatus,
    temDataId: Boolean(dataId),
    fontesStatus,
    temEnc: Boolean(fontesJson?.enc),
    temTracks: Array.isArray(fontesJson?.tracks) && fontesJson.tracks.length > 0,
  };
}

function resumoAnikoto(json) {
  const itens = json?.data;
  if (!json?.ok || !Array.isArray(itens)) return null;
  return {
    ok: true,
    temItens: itens.length > 0,
    campos: itens.length
      ? itens.every((x) => x && x.id != null && typeof x.title === "string" && ("mal_id" in x || "ani_id" in x))
      : false,
  };
}

function resumoAnikotoSerie(json) {
  const eps = json?.data?.episodes;
  if (!json?.ok || !Array.isArray(eps)) return null;
  const embeds = eps.map((e) => e?.embed_url).filter(Boolean);
  return {
    ok: true,
    temEpisodios: eps.length > 0,
    temEmbedSub: embeds.some((e) => typeof e?.sub === "string" && e.sub.includes("megaplay.buzz")),
    temEmbedDub: embeds.some((e) => typeof e?.dub === "string" && e.dub.includes("megaplay.buzz")),
  };
}

/* ------------------------------------------------------------------------- */
/* Lista de players (a mesma do health-check do servidor)                     */
/* ------------------------------------------------------------------------- */

function coletarPlayers() {
  const movie = [...PROVIDERS, PROVIDER_MOVIESAPI]
    .filter((p) => p.movie)
    .map((p) => ({
      id: p.id,
      nome: p.name,
      tipo: "movie",
      native: !!p.native,
      url: p.movie.replace("{tmdb}", "550"),
    }));
  const anime = ANIME_PROVIDERS.map((p) => ({
    id: p.id,
    nome: p.name,
    tipo: "anime",
    native: !!p.native,
    url: p.url
      .replace("{mal}", "21")
      .replace("{anilist}", "21")
      .replace("{ep}", "1")
      .replace("{audio}", "sub"),
  }));
  return [...movie, ...anime];
}

/* ------------------------------------------------------------------------- */
/* Gravar fixtures a partir das respostas reais                              */
/* ------------------------------------------------------------------------- */

function lerEnv(name) {
  return (process.env[name] || "").trim();
}

async function gravarTmdb() {
  const casos = [
    { id: 550, tipo: "movie", ficheiro: "tmdb-filme-550.json" },
    { id: 1399, tipo: "tv", ficheiro: "tmdb-serie-1399.json" },
  ];
  const token = lerEnv("TMDB_ACCESS_TOKEN");
  const apiKey = lerEnv("TMDB_API_KEY");
  for (const c of casos) {
    const rel = c.ficheiro;
    const base = `https://api.themoviedb.org/3/${c.tipo}/${c.id}`;
    const params = {
      language: "pt-PT",
      append_to_response: "external_ids,credits,images",
      include_image_language: "pt,en,null",
    };
    const query = new URLSearchParams(params).toString();
    const urlPublico = `${base}?${query}`;
    let corpo = null;
    let gravadoEm = new Date().toISOString();
    let origem = "API TMDB";
    if (token || apiKey) {
      const q = new URLSearchParams(params);
      const headers = { accept: "application/json" };
      if (token) headers.authorization = `Bearer ${token}`;
      else q.set("api_key", apiKey);
      try {
        const r = await pedir(`${base}?${q.toString()}`, { headers });
        if (r.ok && r.json?.id === c.id) {
          corpo = r.json;
        } else {
          console.log(`  TMDB ${c.tipo}/${c.id}: HTTP ${r.status}, a tentar o cache local`);
        }
      } catch (e) {
        console.log(`  TMDB ${c.tipo}/${c.id}: ${resumoErro(e)}, a tentar o cache local`);
      }
    }
    if (!corpo) {
      // Sem chave neste worktree: usa a ultima resposta real que o servidor
      // guardou em server/data/cache (se existir). No GitHub a chave vem dos
      // secrets; sem chave nem cache, mantem a fixture existente.
      const cacheDir = path.join(RAIZ, "server", "data", "cache");
      let melhor = null;
      if (fs.existsSync(cacheDir)) {
        for (const f of fs.readdirSync(cacheDir)) {
          let j;
          try {
            j = lerJson(path.join(cacheDir, f));
          } catch {
            continue;
          }
          const v = j?.value;
          if (v?.id === c.id && v.credits && v.external_ids && v.images && (!melhor || (j.at || 0) > melhor.at)) {
            melhor = { at: j.at || 0, value: v };
          }
        }
      }
      if (melhor) {
        corpo = melhor.value;
        gravadoEm = new Date(melhor.at).toISOString();
        origem = "cache local do servidor (resposta real do TMDB)";
      }
    }
    if (!corpo) {
      if (fixtureExiste(rel)) console.log(`  -- TMDB ${rel}: sem chave/cache; fixture existente mantida`);
      else console.log(`  FALHA TMDB ${rel}: sem chave/cache e sem fixture`);
      continue;
    }
    escreverFixture(
      rel,
      {
        provider: "tmdb",
        metodo: "GET",
        url: urlPublico,
        gravadoEm,
        origem,
        status: 200,
      },
      corpo
    );
    console.log(`  OK    ${rel} gravada (${origem})`);
  }
}

async function gravarJikan() {
  let resposta = null;
  for (const alvo of JIKAN_URLS) {
    try {
      const r = await pedir(alvo.url, { headers: { accept: "application/json" }, timeoutMs: 20000 });
      if (r.status === 200 && r.json?.data?.mal_id === 21) {
        resposta = { ...r, fonte: alvo.nome, url: alvo.url };
        break;
      }
      console.log(`  -- ${alvo.nome}: HTTP ${r.status} ou schema inesperado`);
    } catch (e) {
      console.log(`  -- ${alvo.nome}: ${resumoErro(e)}`);
    }
  }
  if (!resposta) {
    if (!fixtureExiste("jikan-anime-21.json")) console.log("  FALHA jikan-anime-21.json: nenhum espelho respondeu");
    else console.log("  -- Tenrai/Jikan em baixo; fixture existente mantida");
    return;
  }
  escreverFixture(
    "jikan-anime-21.json",
    {
      provider: "jikan",
      fonte: resposta.fonte,
      metodo: "GET",
      url: resposta.url,
      gravadoEm: new Date().toISOString(),
      status: resposta.status,
    },
    resposta.json
  );
  console.log(`  OK    jikan-anime-21.json gravada (${resposta.fonte})`);
}

async function gravarAnilist() {
  try {
    const r = await pedir("https://graphql.anilist.co", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query: ANILIST_QUERY, variables: { id: 21 } }),
    });
    if (r.status !== 200 || !r.json?.data?.Media?.id) {
      throw new Error(`HTTP ${r.status} ou sem data.Media`);
    }
    escreverFixture(
      "anilist-media-21.json",
      {
        provider: "anilist",
        metodo: "POST",
        url: "https://graphql.anilist.co",
        variaveis: { id: 21 },
        gravadoEm: new Date().toISOString(),
        status: r.status,
      },
      r.json
    );
    console.log("  OK    anilist-media-21.json gravada");
  } catch (e) {
    if (fixtureExiste("anilist-media-21.json")) console.log(`  -- AniList ${resumoErro(e)}; fixture existente mantida`);
    else console.log(`  FALHA anilist-media-21.json: ${resumoErro(e)}`);
  }
}

async function gravarOpenSubtitles() {
  const key = lerEnv("OPENSUBTITLES_API_KEY");
  if (!key) {
    console.log(
      fixtureExiste("opensubtitles-tt0137523-pt-pt.json")
        ? "  -- OpenSubtitles: sem chave; fixture existente mantida"
        : "  FALHA opensubtitles-tt0137523-pt-pt.json: sem OPENSUBTITLES_API_KEY"
    );
    return;
  }
  const url = "https://api.opensubtitles.com/api/v1/subtitles?imdb_id=0137523&languages=pt-pt";
  try {
    const r = await pedir(url, {
      headers: { "Api-Key": key, Accept: "application/json", "User-Agent": "StreamApp v0.1" },
    });
    if (r.status !== 200 || !Array.isArray(r.json?.data)) throw new Error(`HTTP ${r.status}`);
    escreverFixture(
      "opensubtitles-tt0137523-pt-pt.json",
      {
        provider: "opensubtitles",
        metodo: "GET",
        url,
        imdb: "tt0137523",
        languages: "pt-pt",
        gravadoEm: new Date().toISOString(),
        status: r.status,
      },
      r.json
    );
    console.log(`  OK    opensubtitles-tt0137523-pt-pt.json gravada (${r.json.data.length} resultados)`);
  } catch (e) {
    if (fixtureExiste("opensubtitles-tt0137523-pt-pt.json"))
      console.log(`  -- OpenSubtitles ${resumoErro(e)}; fixture existente mantida`);
    else console.log(`  FALHA opensubtitles: ${resumoErro(e)}`);
  }
}

async function gravarMegaplay() {
  const embedUrl = "https://megaplay.buzz/stream/ani/164212/1/sub";
  try {
    const page = await pedir(embedUrl, {
      headers: { Referer: "https://megaplay.buzz/", accept: "text/html" },
      timeoutMs: 20000,
    });
    const dataId = /data-id="(\d+)"/.exec(page.texto)?.[1];
    if (page.status !== 200 || !dataId) throw new Error(`pagina HTTP ${page.status}, data-id ${dataId || "ausente"}`);
    const fontesUrl = `https://megaplay.buzz/stream/getSources?id=${dataId}`;
    const fontes = await pedir(fontesUrl, {
      headers: {
        Referer: "https://megaplay.buzz/",
        "X-Requested-With": "XMLHttpRequest",
        accept: "application/json",
      },
    });
    if (fontes.status !== 200 || !fontes.json?.enc) throw new Error(`getSources HTTP ${fontes.status}`);
    const agora = new Date().toISOString();
    escreverFixture(
      "megaplay-pagina.json",
      {
        provider: "megaplay",
        metodo: "GET",
        url: embedUrl,
        gravadoEm: agora,
        status: page.status,
      },
      page.texto
    );
    escreverFixture(
      "megaplay-fontes.json",
      {
        provider: "megaplay",
        metodo: "GET",
        url: fontesUrl,
        dataId,
        gravadoEm: agora,
        status: fontes.status,
      },
      fontes.json
    );
    console.log("  OK    megaplay-pagina.json e megaplay-fontes.json gravadas");
  } catch (e) {
    const ambas = fixtureExiste("megaplay-pagina.json") && fixtureExiste("megaplay-fontes.json");
    console.log(`  ${ambas ? "--" : "FALHA"} MegaPlay: ${resumoErro(e)}${ambas ? "; fixtures existentes mantidas" : ""}`);
  }
}

async function gravarAnikoto() {
  try {
    const recent = await pedir("https://anikotoapi.site/recent-anime?page=1&per_page=20", {
      headers: { accept: "application/json" },
    });
    if (recent.status !== 200 || !resumoAnikoto(recent.json)) throw new Error(`recent HTTP ${recent.status}`);
    const agora = new Date().toISOString();
    escreverFixture(
      "anikoto-recent.json",
      {
        provider: "anikoto",
        metodo: "GET",
        url: "https://anikotoapi.site/recent-anime?page=1&per_page=20",
        gravadoEm: agora,
        status: recent.status,
      },
      recent.json
    );
    const comId = recent.json.data.find((x) => x?.id != null);
    if (comId) {
      const serieUrl = `https://anikotoapi.site/series/${comId.id}`;
      const serie = await pedir(serieUrl, { headers: { accept: "application/json" } });
      if (serie.status === 200 && resumoAnikotoSerie(serie.json)) {
        escreverFixture(
          "anikoto-serie.json",
          {
            provider: "anikoto",
            metodo: "GET",
            url: serieUrl,
            anikotoId: comId.id,
            gravadoEm: agora,
            status: serie.status,
          },
          serie.json
        );
      }
    }
    console.log("  OK    anikoto-recent.json (e anikoto-serie.json) gravadas");
  } catch (e) {
    if (fixtureExiste("anikoto-recent.json")) console.log(`  -- Anikoto ${resumoErro(e)}; fixture existente mantida`);
    else console.log(`  FALHA anikoto-recent.json: ${resumoErro(e)}`);
  }
}

async function gravarPlayers() {
  const players = coletarPlayers();
  await Promise.all(
    players.map(async (p) => {
      const rel = path.join("players", `${p.id}.json`);
      let reproducao = null;
      if (fixtureExiste(rel)) {
        try {
          reproducao = lerFixture(rel)?.meta?.reproducao || null;
        } catch {
          // fixture anterior invalida; grava-se sem o registo
        }
      }
      let status = null;
      let texto = "";
      let motivo;
      let estado = "morto";
      try {
        const u = new URL(p.url);
        const r = await pedir(p.url, {
          headers: {
            "accept-language": "pt-PT,pt;q=0.9,en;q=0.8",
            referer: u.origin + "/",
          },
          timeoutMs: 9000,
        });
        status = r.status;
        texto = r.texto;
        const c = classificarPaginaPlayer(p.url, status, texto);
        estado = c.ok ? "vivo" : "morto";
        motivo = c.motivo;
      } catch (e) {
        motivo = resumoErro(e);
      }
      const titulo = /<title[^>]*>([^<]{0,160})<\/title>/i.exec(texto)?.[1]?.trim() || null;
      const truncado = texto.length > MAX_CORPO_PLAYER;
      escreverFixture(
        rel,
        {
          provider: "player",
          id: p.id,
          nome: p.nome,
          tipo: p.tipo,
          url: p.url,
          status,
          estado,
          motivo: estado === "vivo" ? null : motivo,
          titulo,
          bytes: texto.length,
          truncado,
          gravadoEm: new Date().toISOString(),
          // `--gravar` so' mede o HTTP; o registo da reproducao real
          // (`meta.reproducao`, D-47) e' preservado tal e qual.
          ...(reproducao ? { reproducao } : {}),
        },
        truncado ? texto.slice(0, MAX_CORPO_PLAYER) : texto
      );
      console.log(`  OK    players/${p.id}.json (${estado}${motivo && estado === "morto" ? ": " + motivo : ""})`);
    })
  );
}

async function gravarTudo() {
  console.log("A gravar fixtures em " + FIX);
  await gravarTmdb();
  await gravarJikan();
  await gravarAnilist();
  await gravarOpenSubtitles();
  await gravarMegaplay();
  await gravarAnikoto();
  await gravarPlayers();
}

/* ------------------------------------------------------------------------- */
/* Comparar as respostas reais com as fixtures                               */
/* ------------------------------------------------------------------------- */

const RESULTADOS = [];
function registar(id, nome, estado, detalhe, extra = {}) {
  RESULTADOS.push({ id, nome, estado, detalhe, ...extra });
  const marca =
    estado === "ok" ? "  OK   " : estado === "saltado" ? "  --   " : estado === "morreu" ? " MORREU" : " MUDOU ";
  console.log(`${marca} ${id}${detalhe ? " -> " + detalhe : ""}`);
}

function iguais(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function compararContrato(id, nome, esperado, atual) {
  if (esperado == null) {
    registar(id, nome, "mudou", "fixture sem resumo valido; corre --gravar");
    return;
  }
  if (atual == null) {
    registar(id, nome, "mudou", "resposta real sem o schema esperado", { esperado, atual });
    return;
  }
  if (iguais(esperado, atual)) {
    registar(id, nome, "ok", "");
  } else {
    registar(id, nome, "mudou", "o contrato da resposta mudou", { esperado, atual });
  }
}

async function compararTmdb() {
  const token = lerEnv("TMDB_ACCESS_TOKEN");
  const apiKey = lerEnv("TMDB_API_KEY");
  if (!token && !apiKey) {
    registar("tmdb", "TMDB", "saltado", "TMDB_API_KEY/TMDB_ACCESS_TOKEN em falta");
    return;
  }
  const casos = [
    { id: 550, tipo: "movie", ficheiro: "tmdb-filme-550.json" },
    { id: 1399, tipo: "tv", ficheiro: "tmdb-serie-1399.json" },
  ];
  for (const c of casos) {
    const chave = `tmdb-${c.tipo}-${c.id}`;
    const nome = `TMDB ${c.tipo}/${c.id}`;
    if (!fixtureExiste(c.ficheiro)) {
      registar(chave, nome, "mudou", `fixture em falta (${c.ficheiro}); corre --gravar`);
      continue;
    }
    const esperado = resumoTmdb(lerFixture(c.ficheiro).corpo, c.tipo);
    const base = `https://api.themoviedb.org/3/${c.tipo}/${c.id}`;
    const q = new URLSearchParams({
      language: "pt-PT",
      append_to_response: "external_ids,credits,images",
      include_image_language: "pt,en,null",
    });
    const headers = { accept: "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    else q.set("api_key", apiKey);
    try {
      const r = await pedir(`${base}?${q.toString()}`, { headers });
      if (r.status !== 200) {
        registar(chave, nome, "morreu", `HTTP ${r.status}`);
        continue;
      }
      compararContrato(chave, nome, esperado, resumoTmdb(r.json, c.tipo));
    } catch (e) {
      registar(chave, nome, "morreu", `sem resposta (${resumoErro(e)})`);
    }
  }
}

async function compararJikan() {
  if (!fixtureExiste("jikan-anime-21.json")) {
    registar("jikan", "Jikan/Tenrai", "mudou", "fixture em falta; corre --gravar");
    return;
  }
  const esperado = resumoJikan(lerFixture("jikan-anime-21.json").corpo);
  const falhas = [];
  for (const alvo of JIKAN_URLS) {
    let r;
    try {
      r = await pedir(alvo.url, { headers: { accept: "application/json" }, timeoutMs: 20000 });
    } catch (e) {
      falhas.push(`${alvo.nome}: ${resumoErro(e)}`);
      continue;
    }
    if (r.status !== 200) {
      falhas.push(`${alvo.nome}: HTTP ${r.status}`);
      continue;
    }
    const atual = resumoJikan(r.json);
    if (!atual) {
      // 200 com schema mudado: nao e' falha de rede; o backup nao esconde isto.
      registar("jikan", "Jikan/Tenrai", "mudou", `${alvo.nome} respondeu 200 sem o schema esperado`);
      return;
    }
    const usadoBackup = alvo !== JIKAN_URLS[0];
    if (usadoBackup) falhas.push("Tenrai em baixo; respondeu o backup Jikan");
    if (iguais(esperado, atual)) {
      registar("jikan", "Jikan/Tenrai", "ok", falhas.length === 1 && usadoBackup ? falhas[0] : "");
    } else {
      registar("jikan", "Jikan/Tenrai", "mudou", `contrato mudou (${alvo.nome})`, { esperado, atual });
    }
    return;
  }
  registar("jikan", "Jikan/Tenrai", "morreu", falhas.join(" | "));
}

async function compararAnilist() {
  if (!fixtureExiste("anilist-media-21.json")) {
    registar("anilist", "AniList", "mudou", "fixture em falta; corre --gravar");
    return;
  }
  const esperado = resumoAnilist(lerFixture("anilist-media-21.json").corpo);
  try {
    const r = await pedir("https://graphql.anilist.co", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ query: ANILIST_QUERY, variables: { id: 21 } }),
    });
    if (r.status !== 200) {
      registar("anilist", "AniList", "morreu", `HTTP ${r.status}`);
      return;
    }
    compararContrato("anilist", "AniList", esperado, resumoAnilist(r.json));
  } catch (e) {
    registar("anilist", "AniList", "morreu", `sem resposta (${resumoErro(e)})`);
  }
}

async function compararOpenSubtitles() {
  const key = lerEnv("OPENSUBTITLES_API_KEY");
  if (!key) {
    registar("opensubtitles", "OpenSubtitles", "saltado", "OPENSUBTITLES_API_KEY em falta");
    return;
  }
  if (!fixtureExiste("opensubtitles-tt0137523-pt-pt.json")) {
    registar("opensubtitles", "OpenSubtitles", "mudou", "fixture em falta; corre --gravar");
    return;
  }
  const esperado = resumoOpenSubtitles(lerFixture("opensubtitles-tt0137523-pt-pt.json").corpo);
  try {
    const r = await pedir("https://api.opensubtitles.com/api/v1/subtitles?imdb_id=0137523&languages=pt-pt", {
      headers: { "Api-Key": key, Accept: "application/json", "User-Agent": "StreamApp v0.1" },
    });
    if (r.status !== 200) {
      registar("opensubtitles", "OpenSubtitles", "morreu", `HTTP ${r.status}`);
      return;
    }
    compararContrato("opensubtitles", "OpenSubtitles", esperado, resumoOpenSubtitles(r.json));
  } catch (e) {
    registar("opensubtitles", "OpenSubtitles", "morreu", `sem resposta (${resumoErro(e)})`);
  }
}

async function compararMegaplay() {
  if (!fixtureExiste("megaplay-pagina.json") || !fixtureExiste("megaplay-fontes.json")) {
    registar("megaplay", "MegaPlay", "mudou", "fixture em falta; corre --gravar");
    return;
  }
  const fxPagina = lerFixture("megaplay-pagina.json");
  const fxFontes = lerFixture("megaplay-fontes.json");
  const esperado = resumoMegaplay(fxPagina.corpo, fxFontes.corpo, fxPagina.meta.status, fxFontes.meta.status);
  const embedUrl = fxPagina.meta.url || "https://megaplay.buzz/stream/ani/164212/1/sub";
  let page;
  try {
    page = await pedir(embedUrl, {
      headers: { Referer: "https://megaplay.buzz/", accept: "text/html" },
      timeoutMs: 20000,
    });
  } catch (e) {
    registar("megaplay", "MegaPlay", "morreu", `pagina sem resposta (${resumoErro(e)})`);
    return;
  }
  if (page.status !== 200) {
    registar("megaplay", "MegaPlay", "morreu", `pagina HTTP ${page.status}`);
    return;
  }
  const dataId = /data-id="(\d+)"/.exec(page.texto)?.[1];
  if (!dataId) {
    registar("megaplay", "MegaPlay", "mudou", "a pagina ja nao tem data-id");
    return;
  }
  try {
    const fontes = await pedir(`https://megaplay.buzz/stream/getSources?id=${dataId}`, {
      headers: {
        Referer: "https://megaplay.buzz/",
        "X-Requested-With": "XMLHttpRequest",
        accept: "application/json",
      },
    });
    const atual = resumoMegaplay(page.texto, fontes.json, page.status, fontes.status);
    if (fontes.status !== 200) {
      registar("megaplay", "MegaPlay", "morreu", `getSources HTTP ${fontes.status}`);
      return;
    }
    compararContrato("megaplay", "MegaPlay", esperado, atual);
  } catch (e) {
    registar("megaplay", "MegaPlay", "morreu", `getSources sem resposta (${resumoErro(e)})`);
  }
}

async function compararAnikoto() {
  if (!fixtureExiste("anikoto-recent.json")) {
    registar("anikoto", "Anikoto", "mudou", "fixture em falta; corre --gravar");
    return;
  }
  try {
    const recent = await pedir("https://anikotoapi.site/recent-anime?page=1&per_page=20", {
      headers: { accept: "application/json" },
    });
    if (recent.status !== 200) {
      registar("anikoto", "Anikoto", "morreu", `HTTP ${recent.status}`);
      return;
    }
    compararContrato(
      "anikoto",
      "Anikoto",
      resumoAnikoto(lerFixture("anikoto-recent.json").corpo),
      resumoAnikoto(recent.json)
    );
    if (fixtureExiste("anikoto-serie.json")) {
      const fxSerie = lerFixture("anikoto-serie.json");
      const serieUrl = fxSerie.meta.url;
      try {
        const serie = await pedir(serieUrl, { headers: { accept: "application/json" } });
        if (serie.status !== 200) {
          registar("anikoto-serie", "Anikoto serie", "morreu", `HTTP ${serie.status}`);
        } else {
          compararContrato(
            "anikoto-serie",
            "Anikoto serie",
            resumoAnikotoSerie(fxSerie.corpo),
            resumoAnikotoSerie(serie.json)
          );
        }
      } catch (e) {
        registar("anikoto-serie", "Anikoto serie", "morreu", `sem resposta (${resumoErro(e)})`);
      }
    }
  } catch (e) {
    registar("anikoto", "Anikoto", "morreu", `sem resposta (${resumoErro(e)})`);
  }
}

async function compararPlayers() {
  const players = coletarPlayers();
  const vivos = await Promise.all(
    players.map(async (p) => {
      const rel = path.join("players", `${p.id}.json`);
      const id = `player:${p.id}`;
      const nome = p.nome || p.id;
      if (!fixtureExiste(rel)) {
        registar(id, nome, "mudou", `fixture em falta (${rel}); corre --gravar`);
        return null;
      }
      const fx = lerFixture(rel);
      const eraVivo = fx.meta.estado === "vivo";
      try {
        const u = new URL(p.url);
        const r = await pedir(p.url, {
          headers: {
            "accept-language": "pt-PT,pt;q=0.9,en;q=0.8",
            referer: u.origin + "/",
          },
          timeoutMs: 9000,
        });
        const c = classificarPaginaPlayer(p.url, r.status, r.texto);
        const motivo = c.ok ? null : c.motivo;
        const eAgoraVivo = c.ok;
        // Um WAF (Cloudflare) pode mostrar um desafio ao runner do GitHub (IP
        // de datacenter) e deixar o browser normal passar. Isso nao e' prova de
        // que o provider morreu: fica "saltado", com o motivo.
        const bloqueio = eAgoraVivo ? null : bloqueioWaf(r.status, r.texto, r.headers);
        if (bloqueio) {
          registar(id, nome, "saltado", `bloqueado no runner: ${bloqueio} (HTTP ${r.status})`);
          return null;
        }
        if (eraVivo && !eAgoraVivo) {
          // O corpo (curto) ajuda a perceber um 403/erro novo sem adivinhar.
          const pista = r.texto ? `; corpo: ${r.texto.replace(/\s+/g, " ").slice(0, 100)}` : "";
          registar(id, nome, "morreu", `antes vivo; agora: ${motivo} (HTTP ${r.status})${pista}`);
          return null;
        }
        if (eraVivo && eAgoraVivo) {
          registar(id, nome, "ok", "");
          return p;
        }
        if (!eraVivo && eAgoraVivo) {
          registar(id, nome, "mudou", "estava em baixo na fixture e agora responde");
          return p;
        }
        registar(id, nome, "ok", `continua em baixo (${fx.meta.motivo || "sem resposta"})`);
        return null;
      } catch (e) {
        const motivo = resumoErro(e);
        if (eraVivo) registar(id, nome, "morreu", `sem resposta (${motivo})`);
        else registar(id, nome, "ok", `continua em baixo (${fx.meta.motivo || motivo})`);
        return null;
      }
    })
  );
  return vivos.filter(Boolean);
}

// Confirma com reproducao REAL os players que a sonda HTTP deu como vivos: os
// iframes nao nativos de filmes/series e os leitores NATIVOS (Cinejoy e
// MegaPlay). O Electron escondido com adblock abre o player num iframe (ou toca
// o stream nativo numa pagina local com hls.js/proxy), espera pelo <video> e
// exige que o tempo avance. Uma pagina responder 200 nao chega (VidAPI dava 200
// com erro; o VidNest so' toca no browser; o runner do GitHub apanha WAF em
// players que funcionam).
async function compararReproducao(vivos) {
  const ids = new Set(
    (vivos || [])
      .filter((p) => (p.tipo === "movie" && !p.native) || p.native)
      .map((p) => p.id)
  );
  if (!ids.size) return;
  const alvos = alvosReproducao({ ids });
  if (!alvos.length) return;
  let execucao;
  try {
    execucao = await executarReproducao(alvos);
  } catch (e) {
    if (e.codigo === "SEM_ELECTRON") {
      registar("reproducao", "Reproducao real (Electron)", "saltado", e.message);
    } else {
      registar("reproducao", "Reproducao real (Electron)", "morreu", `Electron falhou: ${e.message}`);
    }
    return;
  }
  for (const id of ids) {
    const res = execucao.resultados.filter((r) => r.id === id);
    if (!res.length) continue;
    const nome = res[0].nome || id;
    const falhas = res.filter((r) => !r.ok);
    if (!falhas.length) {
      const partes = res
        .map(
          (r) =>
            `${r.tipo} ${Math.round(Number(r.duracaoS) || 0)}s${r.provedor ? ` (${r.provedor})` : ""}`
        )
        .join(", ");
      registar(`reproducao:${id}`, nome, "ok", partes);
    } else {
      const detalhe = res
        .map((r) => (r.ok ? `${r.tipo} ok` : `${r.tipo}: ${r.motivo}`))
        .join("; ");
      // Um desafio anti-bot no browser (Turnstile) nao e' prova de que o
      // provider morreu: basta um alvo preso no desafio para o provider ficar
      // "saltado", tal como o WAF na sonda HTTP.
      if (falhas.some((r) => r.desafioAntiBot)) {
        registar(`reproducao:${id}`, nome, "saltado", `nao confirmado (${detalhe})`);
      } else {
        registar(`reproducao:${id}`, nome, "morreu", `nao reproduz (${detalhe})`);
      }
    }
  }
}

async function compararTudo() {
  console.log("A comparar respostas reais com " + FIX);
  await compararTmdb();
  await compararJikan();
  await compararAnilist();
  await compararOpenSubtitles();
  await compararMegaplay();
  await compararAnikoto();
  const vivos = await compararPlayers();
  if (!OPCOES.semReproducao) await compararReproducao(vivos);
}

/* ------------------------------------------------------------------------- */
/* Relatorio / markdown / GitHub output                                      */
/* ------------------------------------------------------------------------- */

function gerarRelatorio() {
  const avisos = RESULTADOS.filter((r) => r.estado === "mudou" || r.estado === "morreu");
  const saltados = RESULTADOS.filter((r) => r.estado === "saltado");
  const ok = RESULTADOS.filter((r) => r.estado === "ok");
  return {
    geradoEm: new Date().toISOString(),
    total: RESULTADOS.length,
    ok: ok.length,
    avisos: avisos.length,
    saltados: saltados.length,
    resultados: RESULTADOS,
  };
}

// Celula de tabela markdown: escapa primeiro a barra invertida (senao `\|`
// ficaria `\\|` e partia a tabela), depois o pipe, e troca quebras de linha.
function celulaMarkdown(valor) {
  return String(valor ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ");
}

function gerarMarkdown(rel) {
  const linhas = [];
  linhas.push("## Sonda de APIs externas — " + rel.geradoEm);
  linhas.push("");
  linhas.push(
    `Resultado: ${rel.total} sondas, ${rel.ok} OK, ${rel.avisos} problema(s), ${rel.saltados} saltada(s).`
  );
  linhas.push("");
  const problemas = rel.resultados.filter((r) => r.estado === "mudou" || r.estado === "morreu");
  if (problemas.length) {
    linhas.push("| Sonda | Estado | Detalhe |");
    linhas.push("| --- | --- | --- |");
    for (const p of problemas) {
      linhas.push(`| ${p.id} | ${p.estado} | ${celulaMarkdown(p.detalhe)} |`);
    }
    linhas.push("");
    for (const p of problemas) {
      if (p.esperado && p.atual) {
        linhas.push(`<details><summary>${p.id}: esperado vs atual</summary>`);
        linhas.push("");
        linhas.push("```json");
        linhas.push(JSON.stringify({ esperado: p.esperado, atual: p.atual }, null, 2));
        linhas.push("```");
        linhas.push("");
        linhas.push("</details>");
        linhas.push("");
      }
    }
  }
  const saltados = rel.resultados.filter((r) => r.estado === "saltado");
  if (saltados.length) {
    linhas.push("Saltadas (falta chave/secret, Electron ou bloqueadas no runner):");
    for (const s of saltados) linhas.push(`- ${s.id}: ${s.detalhe}`);
    linhas.push("");
  }
  linhas.push(
    "Os players vivos sao confirmados com reproducao real no Electron escondido (iframes nao nativos e leitores nativos Cinejoy e MegaPlay; filme 550, serie 1399 S1E1 e anime 21 ep 1, com adblock). Para repetir um: `node scripts/verificar-reproducao.mjs --id=<id>`."
  );
  linhas.push("");
  linhas.push("Como actualizar as fixtures depois de confirmar a mudanca:");
  linhas.push("");
  linhas.push("```bash");
  linhas.push("node scripts/sondar-externos.mjs --gravar");
  linhas.push("```");
  linhas.push("");
  linhas.push("A sonda corre sem o servidor e sem o FadeHost (ver `.github/workflows/sonda-externos.yml`).");
  return linhas.join("\n") + "\n";
}

async function main() {
  if (OPCOES.gravar) {
    await gravarTudo();
    return;
  }
  await compararTudo();
  const rel = gerarRelatorio();
  const md = gerarMarkdown(rel);
  if (OPCOES.relatorio) fs.writeFileSync(OPCOES.relatorio, JSON.stringify(rel, null, 2) + "\n", "utf8");
  if (OPCOES.markdown) fs.writeFileSync(OPCOES.markdown, md, "utf8");
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `avisos=${rel.avisos}\nsaltados=${rel.saltados}\nok=${rel.ok}\ntotal=${rel.total}\n`,
      "utf8"
    );
  }
  console.log("");
  console.log("Resumo: " + rel.ok + " OK, " + rel.avisos + " problema(s), " + rel.saltados + " saltada(s).");
  for (const p of rel.resultados.filter((r) => r.estado === "mudou" || r.estado === "morreu")) {
    console.log(`  ${p.estado.toUpperCase()} ${p.id}: ${p.detalhe}`);
  }
  process.exitCode = rel.avisos > 0 ? 1 : 0;
}

await main();
