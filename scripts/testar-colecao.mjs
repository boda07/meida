// Colecao de filmes ("Parte de X" na ficha): TMDB -> ficha + filmes, rota,
// cliente e interface. O caso real e' South Park the Streaming Wars (974691,
// colecao 993732), que o cinejoy mostra como "Part of ... Collection".
//
// O `getCollection` corre com um `fetch` falso: prova o que acontece com o
// idioma dos titulos (PT -> EN quando nao ha traducao), o filtro de filmes e
// os campos que a pagina usa. As ligacoes da interface sao verificadas por
// texto (o JSX nao se monta aqui sem browser).
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DICIONARIO } from "../web/src/i18n/traducoes.js";
import { isLocalApiPath } from "../web/src/api/client.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhou++;
    console.log("  FALHA " + nome + (extra ? "  ->  " + extra : ""));
  }
}

/* ---------- 1) getDetails / getCollection com TMDB falso ---------- */

const dirTemp = fs.mkdtempSync(path.join(os.tmpdir(), "meida-colecao-"));
process.env.DB_DIR = dirTemp;
if (!process.env.TMDB_API_KEY && !process.env.TMDB_ACCESS_TOKEN) {
  process.env.TMDB_API_KEY = "chave-de-teste";
}
const fetchOriginal = globalThis.fetch;
const pedidos = [];

const COLECAO_PT = {
  id: 993732,
  name: "South Park the Streaming Wars Collection",
  overview: "Sinopse da colecao em PT.",
  poster_path: "/col-poster.jpg",
  backdrop_path: "/col-backdrop.jpg",
  parts: [
    {
      id: 974691,
      media_type: "movie",
      title: "South Park: A Guerra do Streaming",
      original_title: "South Park the Streaming Wars",
      release_date: "2022-06-01",
      poster_path: "/p1-pt.jpg",
      vote_average: 7.234,
    },
    {
      id: 974692,
      media_type: "movie",
      title: "South Park the Streaming Wars Part 2",
      original_title: "South Park the Streaming Wars Part 2",
      release_date: "2022-07-13",
      poster_path: "/p2-pt.jpg",
      vote_average: 0,
    },
    { id: 999999, media_type: "tv", name: "Serie que nao e' filme" },
  ],
};
const COLECAO_EN = {
  ...COLECAO_PT,
  overview: "Collection overview in EN.",
  parts: [
    {
      ...COLECAO_PT.parts[0],
      title: "South Park the Streaming Wars",
      original_title: "South Park the Streaming Wars",
      poster_path: "/p1-en.jpg",
    },
    {
      ...COLECAO_PT.parts[1],
      title: "South Park the Streaming Wars Part 2",
      poster_path: "/p2-en.jpg",
    },
  ],
};

const FILME_PT = {
  id: 974691,
  title: "South Park: A Guerra do Streaming",
  original_title: "South Park the Streaming Wars",
  overview: "Sinopse do filme.",
  poster_path: "/filme-pt.jpg",
  backdrop_path: "/filme-backdrop.jpg",
  release_date: "2022-06-01",
  vote_average: 7.1,
  runtime: 54,
  genres: [],
  belongs_to_collection: {
    id: 993732,
    name: "Colecao em PT",
    poster_path: "/col-pt.jpg",
    backdrop_path: "/colb-pt.jpg",
  },
  external_ids: { imdb_id: "tt1704442" },
  credits: { cast: [], crew: [] },
  images: { posters: [] },
};
const FILME_EN = {
  ...FILME_PT,
  title: "South Park the Streaming Wars",
  belongs_to_collection: {
    id: 993732,
    name: "South Park the Streaming Wars Collection",
    poster_path: "/col-en.jpg",
    backdrop_path: "/colb-en.jpg",
  },
};

function resposta(corpo) {
  return {
    ok: true,
    status: 200,
    json: async () => corpo,
    text: async () => JSON.stringify(corpo),
  };
}

globalThis.fetch = async (url) => {
  const u = new URL(String(url));
  const lang = u.searchParams.get("language");
  pedidos.push({ path: u.pathname, lang });
  if (u.pathname === "/3/collection/993732") {
    return resposta(lang === "en-US" ? COLECAO_EN : COLECAO_PT);
  }
  if (u.pathname === "/3/movie/974691/videos") return resposta({ results: [] });
  if (u.pathname === "/3/genre/movie/list") return resposta({ genres: [] });
  if (u.pathname === "/3/movie/974691") {
    return resposta(lang === "en-US" ? FILME_EN : FILME_PT);
  }
  return { ok: false, status: 404, json: async () => ({}), text: async () => "" };
};

try {
  const mod = await import(
    pathToFileURL(path.join(RAIZ, "server/src/services/tmdb/detalhes.js")).href + "?t=" + Date.now()
  );

  console.log("");
  console.log("  1) colecaoDe: o essencial de belongs_to_collection");
  {
    const c = mod.colecaoDe(FILME_PT.belongs_to_collection);
    ok_(
      "guarda id, nome e cartaz",
      c?.id === 993732 && c?.name === "Colecao em PT" && c?.poster === "/col-pt.jpg",
      JSON.stringify(c)
    );
    ok_("sem colecao fica null", mod.colecaoDe(null) === null && mod.colecaoDe({}) === null);
  }

  console.log("");
  console.log("  2) getDetails devolve a colecao no idioma dos titulos");
  {
    pedidos.length = 0;
    const d = await mod.getDetails("movie", "974691", { titleLang: "pt", overviewLang: "pt" });
    ok_(
      "a ficha traz collection com id, nome e cartaz",
      d.collection?.id === 993732 && d.collection?.name === "Colecao em PT" && d.collection?.poster === "/col-pt.jpg",
      JSON.stringify(d.collection)
    );
    pedidos.length = 0;
    const d2 = await mod.getDetails("movie", "974691", { titleLang: "en", overviewLang: "pt" });
    ok_(
      "com idioma dos titulos em ingles, o nome da colecao vem em ingles",
      d2.collection?.name === "South Park the Streaming Wars Collection" && d2.collection?.poster === "/col-en.jpg",
      JSON.stringify(d2.collection)
    );
  }

  console.log("");
  console.log("  3) getCollection: ficha e filmes no idioma escolhido");
  {
    pedidos.length = 0;
    const c = await mod.getCollection("993732", { titleLang: "pt", overviewLang: "pt" });
    ok_("id, nome, sinopse, cartaz e backdrop", c.id === 993732 &&
      c.name === "South Park the Streaming Wars Collection" &&
      c.overview === "Sinopse da colecao em PT." &&
      c.poster === "/col-poster.jpg" &&
      c.backdrop === "/col-backdrop.jpg", JSON.stringify(c));
    ok_("so' entram filmes (a serie fica de fora)", c.parts.length === 2 && c.parts.every((p) => p.type === "movie"), JSON.stringify(c.parts.map((p) => p.id)));
    ok_(
      "titulo com traducao PT fica em PT; sem traducao cai no ingles",
      c.parts[0].title === "South Park: A Guerra do Streaming" &&
        c.parts[1].title === "South Park the Streaming Wars Part 2",
      JSON.stringify(c.parts.map((p) => p.title))
    );
    ok_(
      "os filmes trazem ano, cartaz, nota e ordem do TMDB",
      c.parts[0].year === "2022" &&
        c.parts[0].poster === "/p1-pt.jpg" &&
        c.parts[0].rating === 7.2 &&
        c.parts[1].poster === "/p2-pt.jpg" &&
        c.parts[1].rating === null &&
        c.parts.map((p) => p.id).join(",") === "974691,974692",
      JSON.stringify(c.parts)
    );
    ok_(
      "pede o TMDB nos idiomas certos (PT e EN para o fallback)",
      pedidos.some((p) => p.path === "/3/collection/993732" && p.lang === "pt-PT") &&
        pedidos.some((p) => p.path === "/3/collection/993732" && p.lang === "en-US"),
      JSON.stringify(pedidos)
    );

    pedidos.length = 0;
    const c2 = await mod.getCollection("993732", { titleLang: "en", overviewLang: "pt" });
    ok_(
      "com titulos em ingles: nomes e cartazes em ingles, sinopse em PT",
      c2.name === "South Park the Streaming Wars Collection" &&
        c2.overview === "Sinopse da colecao em PT." &&
        c2.parts[0].title === "South Park the Streaming Wars" &&
        c2.parts[0].poster === "/p1-en.jpg",
      JSON.stringify({ nome: c2.name, sinopse: c2.overview, p0: c2.parts[0] })
    );
  }

  console.log("");
  console.log("  4) handler valida o id e a rota existe");
  {
    const { colecao } = await import(
      pathToFileURL(path.join(RAIZ, "server/src/handlers/catalog.js")).href + "?t=" + Date.now()
    );
    const semId = await colecao({ query: {} });
    const idMau = await colecao({ query: { id: "abc" } });
    const idZero = await colecao({ query: { id: "0" } });
    ok_(
      "sem id ou id invalido -> 400 com mensagem traduzida",
      semId.status === 400 && semId.erro === "id invalido" &&
        idMau.status === 400 && idMau.erro === "id invalido" &&
        idZero.status === 400 && idZero.erro === "id invalido",
      JSON.stringify([semId, idMau, idZero])
    );
    const bom = await colecao({ query: { id: "993732" } });
    ok_("id valido devolve a colecao", bom.id === 993732 && Array.isArray(bom.parts), JSON.stringify(bom).slice(0, 200));
    const rota = ler("server/src/routes/catalog.js");
    ok_("a rota GET /collection existe", /catalogRouter\.get\("\/collection"/.test(rota));
    const handler = ler("server/src/handlers/catalog.js");
    ok_("o handler chama getCollection com as opcoes de idioma", /getCollection\(id, langOpts\(query\)\)/.test(handler));
  }

  console.log("");
  console.log("  5) interface: link na ficha, pagina propria e rota");
  {
    ok_("/api/collection e' local", isLocalApiPath("/api/collection") === true);
    ok_("/api/collectionxxx nao e' local", isLocalApiPath("/api/collectionxxx") === false);
    const cliente = ler("web/src/api/client.js");
    ok_(
      "o cliente pede /api/collection com id e idiomas",
      /collection: \(id\) => get\("\/api\/collection", \{ id, \.\.\.langParams\(\) \}\)/.test(cliente)
    );
    const details = ler("web/src/pages/Details.jsx");
    ok_(
      "a ficha mostra 'Parte de {nome}' com link para a colecao",
      /import\s*\{[^}]*\bLink\b[^}]*\}\s*from "react-router-dom"/.test(details) &&
        /details\.collection &&/.test(details) &&
        /to=\{`\/collection\/\$\{details\.collection\.id\}`\}/.test(details) &&
        /t\("Parte de \{nome\}", \{ nome: details\.collection\.name \}\)/.test(details)
    );
    const app = ler("web/src/App.jsx");
    ok_(
      "a rota /collection/:id existe e carrega a pagina",
      /path="\/collection\/:id"/.test(app) && /pages\/Collection\.jsx/.test(app)
    );
    const pagina = ler("web/src/pages/Collection.jsx");
    ok_(
      "a pagina pede api.collection, mostra cartoes e estados de carregamento/erro/vazio",
      /api\s*\n?\s*\.collection\(id\)/.test(pagina) &&
        /<MediaCard key=\{item\.id\} item=\{item\}/.test(pagina) &&
        /t\("A carregar"\)/.test(pagina) &&
        /t\("Não consegui carregar esta coleção\."\)/.test(pagina) &&
        /t\("Tentar de novo"\)/.test(pagina) &&
        /t\("Esta coleção ainda não tem filmes\."\)/.test(pagina) &&
        /t\("Filmes da coleção"\)/.test(pagina)
    );
    ok_(
      "a pagina recalcula quando o idioma muda",
      /\[id, tentativa, settings\.titleLang, settings\.overviewLang, t\.idioma\]/.test(pagina)
    );
    const css = lerEstilos();
    ok_(
      "o link da ficha e a pagina da colecao tem estilos",
      /\.details-collection-link \{/.test(css) &&
        /\.collection-page \{/.test(css) &&
        /\.collection-head \{/.test(css) &&
        /\.collection-poster \{/.test(css) &&
        /\.collection-sinopse \{/.test(css)
    );
  }

  console.log("");
  console.log("  6) traducoes PT/EN das frases novas");
  {
    const chaves = [
      "Parte de {nome}",
      "Coleção",
      "Filmes da coleção",
      "Esta coleção ainda não tem filmes.",
      "Não consegui carregar esta coleção.",
    ];
    for (const k of chaves) {
      ok_(
        `"${k}" existe em PT e EN (EN diferente)`,
        DICIONARIO.pt?.[k] === k &&
          typeof DICIONARIO.en?.[k] === "string" &&
          DICIONARIO.en[k].length > 0 &&
          DICIONARIO.en[k] !== k,
        JSON.stringify([DICIONARIO.pt?.[k], DICIONARIO.en?.[k]])
      );
    }
    ok_(
      "o EN de 'Parte de {nome}' mantem o {nome}",
      /\{nome\}/.test(DICIONARIO.en?.["Parte de {nome}"] || "")
    );
  }
} catch (e) {
  console.log("  FALHA o teste rebentou: " + (e?.stack || e));
  falhou++;
} finally {
  globalThis.fetch = fetchOriginal;
  delete process.env.DB_DIR;
  fs.rmSync(dirTemp, { recursive: true, force: true });
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
