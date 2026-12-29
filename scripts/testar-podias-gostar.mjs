// "Podias gostar": sugestoes a partir dos generos dos titulos com notas altas.
//
// Camada web e regra pura: pesos por nota (>= 80), nomes traduzidos -> ids,
// exclusao da biblioteca, intercalar por tipo e a ligacao da Home ao gancho e
// ao endpoint `/api/library/suggestions`. O servico (pedidos reais ao TMDB e ao
// Jikan, com o fetch mockado) vive em `server/test/recomendacoes-gostos.test.js`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  NOTA_ALTA,
  MIN_NOTAS_ALTAS,
  MAX_GENEROS,
  LIMITE,
  perfilDeGostos,
  idsDeGeneros,
  chavesDaBiblioteca,
  intercalar,
  mapaDeGenerosAnime,
} from "../server/src/services/gostos.js";
import { DICIONARIO } from "../web/src/i18n/traducoes.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (...partes) => fs.readFileSync(path.join(RAIZ, ...partes), "utf8");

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

console.log("");
console.log("  1) perfil de gostos (puro)");
{
  ok_(
    "limiar 80, minimo 2 notas, 2 generos e 18 sugestoes",
    NOTA_ALTA === 80 && MIN_NOTAS_ALTAS === 2 && MAX_GENEROS === 2 && LIMITE === 18
  );
  const p = perfilDeGostos([
    { type: "movie", tmdbId: 1, score: 95, genres: ["Action", "Science Fiction"] },
    { type: "movie", tmdbId: 2, score: 85, genres: ["Action", "Comedy"] },
    { type: "movie", tmdbId: 3, score: 60, genres: ["Horror"] },
    { type: "tv", tmdbId: 10, score: 90, genres: ["Drama"] },
    { type: "manga", tmdbId: 9, score: 99, genres: ["Action"] },
  ]);
  ok_(
    "pesa pela nota e agrupa por tipo",
    p &&
      JSON.stringify(p.pesos.movie) ===
        JSON.stringify([["action", 22], ["science fiction", 16], ["comedy", 6]]) &&
      JSON.stringify(p.pesos.tv) === JSON.stringify([["drama", 11]]) &&
      p.pesos.anime.length === 0 &&
      p.baseadoEm === 3
  );
  ok_(
    "uma so' nota alta nao da' perfil",
    perfilDeGostos([{ type: "movie", score: 95, genres: ["Action"] }]) === null
  );
  ok_(
    "nota 60 nao conta para o minimo",
    perfilDeGostos([
      { type: "movie", score: 95, genres: ["Action"] },
      { type: "movie", score: 60, genres: ["Action"] },
    ]) === null
  );
  ok_(
    "nota 80 no limiar conta",
    perfilDeGostos([
      { type: "movie", score: 80, genres: ["Action"] },
      { type: "tv", score: 80, genres: ["Drama"] },
    ]) !== null
  );
}

console.log("");
console.log("  2) generos -> ids, exclusao e intercalar (puro)");
{
  const mapa = new Map([["action", 28], ["ação", 28], ["science fiction", 878], ["comedy", 35]]);
  ok_(
    "dois nomes com o mesmo id contam uma vez so'",
    JSON.stringify(idsDeGeneros([["action", 22], ["ação", 20], ["science fiction", 16]], mapa, 2)) ===
      JSON.stringify([28, 878])
  );
  ok_(
    "nomes desconhecidos ficam de fora",
    JSON.stringify(idsDeGeneros([["nao existe", 99], ["comedy", 1]], mapa, 2)) === JSON.stringify([35])
  );
  const chaves = chavesDaBiblioteca([
    { type: "movie", tmdbId: 1 },
    { type: "anime", tmdbId: 20 },
  ]);
  ok_("chaves da biblioteca usam tipo:id", chaves.has("movie:1") && chaves.has("anime:20") && chaves.size === 2);
  ok_(
    "intercalar alterna os tipos e corta no limite",
    JSON.stringify(intercalar([[1, 2, 3], [10], [100, 200, 300]], 5)) ===
      JSON.stringify([1, 10, 100, 2, 200])
  );
  const anime = mapaDeGenerosAnime(
    [{ id: 1, name: "Action" }, { id: 24, name: "Sci-Fi" }],
    { Action: "Ação", "Sci-Fi": "Ficção científica" }
  );
  ok_(
    "genero de anime em ingles e em PT chega ao id do MAL",
    anime.get("action") === 1 && anime.get("ação") === 1 && anime.get("sci-fi") === 24 &&
      anime.get("ficção científica") === 24
  );
}

console.log("");
console.log("  3) ligacao: API, rota, handler, servico e Home");
{
  const cliente = ler("web", "src", "api", "client.js");
  ok_(
    "api.librarySuggestions chama /api/library/suggestions com o idioma",
    /librarySuggestions:\s*\(\)\s*=>\s*get\("\/api\/library\/suggestions",\s*langParams\(\)\)/.test(cliente)
  );

  const rota = ler("server", "src", "routes", "library.js");
  ok_("a rota e' do libraryRouter (atras do requireAuth)", /libraryRouter\.use\(requireAuth\)/.test(rota));
  const iAuth = rota.indexOf("libraryRouter.use(requireAuth)");
  const iSug = rota.indexOf('libraryRouter.get("/library/suggestions"');
  ok_("a rota /library/suggestions existe e vem depois do requireAuth", iAuth > -1 && iSug > iAuth);
  ok_("a rota usa o userId da sessao (nao do query)", /sugestoesBiblioteca\(\{\s*userId:\s*req\.user\.id/.test(rota));

  const handler = ler("server", "src", "handlers", "recomendacoes.js");
  ok_(
    "o handler le a biblioteca atual e chama o servico",
    /listLibrary\(userId\)/.test(handler) && /sugestoesParaBiblioteca\(/.test(handler)
  );

  const servico = ler("server", "src", "services", "recomendacoes.js");
  ok_(
    "o servico usa TMDB + Jikan, ordena por nota e exclui a biblioteca",
    /discover\(\{\s*type:\s*tipo,\s*genres:\s*generos,\s*sort:\s*"rating"/.test(servico) &&
      /discoverAnime\(\{\s*genres:\s*generos,\s*sort:\s*"rating"/.test(servico) &&
      /chavesDaBiblioteca\(itens\)/.test(servico) &&
      /chaves\.has\(chave\)/.test(servico) &&
      /intercalar\(listas,\s*LIMITE\)/.test(servico)
  );
  ok_("o servico tenta so' o primeiro genero se o par nao der nada", /ids\.slice\(0,\s*1\)/.test(servico));
  ok_(
    "o servico nao rebenta se uma fonte falhar",
    /Promise\.allSettled\(/.test(servico) && /r\.status === "fulfilled"/.test(servico)
  );

  const home = ler("web", "src", "pages", "Home.jsx");
  ok_(
    "a Home carrega PodiasGostar em chunk adiado e so' com sessao",
    /const PodiasGostar = lazy\(\(\) => import\("\.\.\/components\/PodiasGostar\.jsx"\)\)/.test(home) &&
      /\{user \? \(\s*<LimiteAdiado>\s*<Suspense fallback=\{null\}>\s*<PodiasGostar \/>/.test(home)
  );

  const componente = ler("web", "src", "components", "PodiasGostar.jsx");
  ok_(
    "o componente desenha MediaRow com o titulo traduzido e tira o que ja' esta' na biblioteca",
    /MediaRow/.test(componente) &&
      /t\("Podias gostar"\)/.test(componente) &&
      /usePodiasGostar\(\)/.test(componente) &&
      /lib\?\.getEntry\?\.\(it\.type,\s*it\.id\)/.test(componente) &&
      !/\bfetch\(/.test(componente) &&
      !/localStorage/.test(componente)
  );

  const gancho = ler("web", "src", "home", "usePodiasGostar.js");
  ok_(
    "o gancho pede as sugestoes e falha em silencio",
    /api\s*\.librarySuggestions\(\)/.test(gancho) && /\.catch\(/.test(gancho) &&
      /if \(!user\)/.test(gancho) && /settings\.genreLang/.test(gancho) && /t\.idioma/.test(gancho)
  );

  ok_(
    "traducoes: PT e EN",
    DICIONARIO.pt["Podias gostar"] === "Podias gostar" &&
      DICIONARIO.en["Podias gostar"] === "You might like"
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
