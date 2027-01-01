// «Escolher para os dois» e compatibilidade de gosto.
//
// Camada rapida: regra pura (so' titulos vistos pelos dois, percentagem,
// divergencias, interseccao das watchlists) + ligacao estatica entre migracao,
// store, rotas, cliente, paginas, i18n e CSS. O comportamento com SQLite e
// handlers vive em `server/test/duo.test.js` (camada servidor).
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  compararGostos,
  watchlistEmComum,
  LIMITE_DIVERGENCIAS,
} from "../server/src/services/compatibilidade.js";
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
console.log("  1) compatibilidade e watchlist em comum (puro)");
{
  const visto = (id, score) => ({
    type: "movie",
    tmdbId: id,
    title: "T" + id,
    watched: true,
    watchlist: false,
    score,
  });
  const lista = (id) => ({
    type: "movie",
    tmdbId: id,
    title: "W" + id,
    watched: false,
    watchlist: true,
    score: null,
  });

  const r = compararGostos(
    [visto(1, 90), visto(2, 50), visto(3, null), visto(4, 80), lista(10)],
    [visto(1, 80), visto(2, 90), visto(3, null), visto(5, 60), lista(10)]
  );
  ok_(
    "so' conta titulos vistos pelos dois (3) e com nota dos dois (2)",
    r.common === 3 && r.compared === 2
  );
  ok_("percentagem = 100 - media das diferencas (75)", r.percent === 75);
  ok_(
    "divergencias ordenadas pela diferenca e com as duas notas",
    r.divergences.length === 2 &&
      r.divergences[0].tmdbId === 2 &&
      r.divergences[0].diff === 40 &&
      r.divergences[0].myScore === 50 &&
      r.divergences[0].theirScore === 90
  );
  ok_("limite de divergencias e' 5", LIMITE_DIVERGENCIAS === 5);
  ok_(
    "sem titulos comparaveis: percent null e nenhuma divergencia",
    compararGostos([], []).percent === null &&
      compararGostos([visto(1, null)], [visto(1, null)]).percent === null &&
      compararGostos([visto(1, 90)], [lista(1)]).common === 0
  );
  ok_(
    "notas iguais dao 100% e nao ha' divergencias",
    compararGostos([visto(7, 80)], [visto(7, 80)]).percent === 100 &&
      compararGostos([visto(7, 80)], [visto(7, 80)]).divergences.length === 0
  );

  const comuns = watchlistEmComum(
    [lista(10), lista(11), lista(12), visto(13, 70)],
    [lista(10), { ...lista(11), watched: true }, lista(12), lista(14)]
  );
  ok_(
    "watchlist em comum: so' o que os dois querem ver e nao viram",
    comuns.length === 2 &&
      comuns.map((i) => i.tmdbId).join(",") === "10,12" &&
      comuns.every((i) => i.watchlist === true && i.watched === false)
  );
}

console.log("");
console.log("  2) migracao, store e privacidade");
{
  const schema = ler("server", "src", "db", "schema.js");
  ok_(
    "migracao 17 cria list_shares com chave primaria e cascatas",
    /version:\s*17/.test(schema) &&
      /name:\s*"listas-partilhadas"/.test(schema) &&
      /CREATE TABLE list_shares/.test(schema) &&
      /REFERENCES lists\(id\) ON DELETE CASCADE/.test(schema) &&
      /REFERENCES users\(id\) ON DELETE CASCADE/.test(schema) &&
      /PRIMARY KEY \(list_id, user_id\)/.test(schema)
  );

  const lists = ler("server", "src", "store", "lists.js");
  ok_(
    "listas: membro le/escreve; dono e' o unico que renomeia/apaga",
    /export function listLists\(userId, incluirPartilhadas = true\)/.test(lists) &&
      /export function getList\(userId, id\)/.test(lists) &&
      /export function addListTitle/.test(lists) &&
      /export function removeListTitle/.test(lists) &&
      /DELETE FROM lists WHERE user_id = \? AND id = \?/.test(lists) &&
      /WHERE l\.user_id = \? AND l\.id = \?/.test(lists)
  );
  ok_(
    "listas partilhadas: criar/reutilizar, listar o par e cortar por bloqueio",
    /export function shareList/.test(lists) &&
      /export function listSharedBetween/.test(lists) &&
      /export function ensureSharedList/.test(lists) &&
      /blockedEitherWay/.test(lists) &&
      /list_shares/.test(lists)
  );
  const library = ler("server", "src", "store", "library.js");
  ok_(
    "biblioteca tem listWatchedLibrary (so' vistos) para a compatibilidade",
    /export function listWatchedLibrary\(userId\)/.test(library) &&
      /AND watched = 1/.test(library)
  );
  const conta = ler("server", "src", "store", "account.js");
  ok_(
    "apagar a conta limpa list_shares antes das listas",
    conta.indexOf("DELETE FROM list_shares WHERE user_id = ?") > -1 &&
      conta.indexOf("DELETE FROM list_shares WHERE user_id = ?") <
        conta.indexOf("DELETE FROM lists WHERE user_id = ?")
  );
}

console.log("");
console.log("  3) rotas, handlers e cliente");
{
  const handler = ler("server", "src", "handlers", "duo.js");
  ok_(
    "handler: privacidade, proprio perfil, bloqueio e localizacao dos titulos",
    /getProfileByUsername/.test(handler) &&
      /isBlocked/.test(handler) &&
      /canViewProfile/.test(handler) &&
      /Number\(p\.id\) === Number\(viewerId\)/.test(handler) &&
      /localizarTitulos/.test(handler) &&
      /preencherTitulosLocalizados/.test(handler) &&
      /export function compatibilidadeCom/.test(handler) &&
      /export function dadosDuo/.test(handler) &&
      /export function guardarEscolhaDuo/.test(handler)
  );
  ok_(
    "compatibilidade do handler usa listWatchedLibrary nos dois lados",
    /listWatchedLibrary\(viewerId\),\s*listWatchedLibrary\(alvoId\)/.test(handler) ||
      /listWatchedLibrary\(viewerId\),\s*\n?\s*listWatchedLibrary\(p\.id\)/.test(handler)
  );

  const rota = ler("server", "src", "routes", "social.js");
  ok_(
    "/users devolve compatibilidade so' com sessao e perfil visivel",
    /get\("\/users"/.test(rota) &&
      /resumoCompatibilidade\(compatibilidadeCom\(viewer, u\.id\)\)/.test(rota) &&
      /canViewProfile\(viewer, perfil\)/.test(rota)
  );
  ok_(
    "/users/:username devolve compatibilidade (quando ha' viewer, nao e' o proprio e pode ver)",
    /viewer && !isMe && canView\s*\?\s*compatibilidadeCom\(viewer, p\.id\)\s*:\s*null/.test(rota) &&
      /compatibility,/.test(rota)
  );
  ok_(
    "GET/POST /users/:username/duo exigem login e usam os handlers",
    /socialRouter\.get\("\/users\/:username\/duo",\s*requireAuth/.test(rota) &&
      /socialRouter\.post\("\/users\/:username\/duo\/list",\s*requireAuth/.test(rota) &&
      /dadosDuo\(\{/.test(rota) &&
      /guardarEscolhaDuo\(\{/.test(rota)
  );
  ok_(
    "listas publicas de outro perfil mostram so' as listas dele",
    /listLists\(p\.id, false\)/.test(rota)
  );
  ok_(
    "rotas duo ficam depois do perfil publico e antes das accoes de seguir",
    rota.indexOf('socialRouter.get("/users/:username/duo"') >
      rota.indexOf('socialRouter.get("/users/:username",') &&
      rota.indexOf('socialRouter.get("/users/:username/duo"') <
        rota.indexOf('socialRouter.post("/users/:id/follow"')
  );

  const cliente = ler("web", "src", "api", "client.js");
  ok_(
    "cliente: userProfile/duo com idioma e saveDuoPick no POST certo",
    /userProfile:\s*\(username\)\s*=>\s*\n?\s*get\(`\/api\/users\/\$\{encodeURIComponent\(username\)\}`, langParams\(\)\)/.test(cliente) &&
      /duo:\s*\(username\)\s*=>\s*get\(`\/api\/users\/\$\{encodeURIComponent\(username\)\}\/duo`, langParams\(\)\)/.test(cliente) &&
      /saveDuoPick:\s*\(username, entry\)\s*=>/.test(cliente) &&
      /\/duo\/list\?/.test(cliente) &&
      /titleLang: langParams\(\)\.titleLang/.test(cliente)
  );
}

console.log("");
console.log("  4) interface: pagina dos dois, perfil, pesquisa e biblioteca");
{
  const app = ler("web", "src", "App.jsx");
  ok_(
    "rota /dois/:username em chunk adiado",
    /const EscolherParaDois = lazy\(\(\) => import\("\.\/pages\/EscolherParaDois\.jsx"\)\)/.test(app) &&
      /<Route path="\/dois\/:username" element=\{<EscolherParaDois \/>\}/.test(app)
  );

  const pagina = ler("web", "src", "pages", "EscolherParaDois.jsx");
  ok_(
    "pagina dos dois: api.duo, escolha aleatoria, guardar e remover",
    /api\s*\n?\s*\.duo\(username\)/.test(pagina) &&
      /Math\.random\(\)/.test(pagina) &&
      /api\.saveDuoPick\(username,/.test(pagina) &&
      /api\.removeListTitle\(selList,/.test(pagina) &&
      /Compatibilidade/.test(pagina) &&
      /pick-btn/.test(pagina) &&
      /useParams\(\)/.test(pagina) &&
      /!user/.test(pagina)
  );
  ok_(
    "pagina dos dois usa a chave i18n e nao fala com fetch/localStorage",
    /useT\(\)/.test(pagina) &&
      /t\("Escolher para os dois"\)/.test(pagina) &&
      !/\bfetch\s*\(/.test(pagina) &&
      !/localStorage/.test(pagina)
  );

  const perfil = ler("web", "src", "pages", "UserProfile.jsx");
  ok_(
    "perfil mostra compatibilidade e botao «Escolher para os dois»",
    /<Compatibilidade/.test(perfil) &&
      /compatibilidade=\{profile\.compatibility\}/.test(perfil) &&
      /to=\{`\/dois\/\$\{encodeURIComponent\(u\.username\)\}`\}/.test(perfil) &&
      /t\("Escolher para os dois"\)/.test(perfil) &&
      /canView && !bloqueado/.test(perfil)
  );

  const compat = ler("web", "src", "components", "Compatibilidade.jsx");
  ok_(
    "componente mostra percentagem, base, aviso sem notas e divergencias",
    /\{percent\}%/.test(compat) &&
      /profile-compat-num/.test(compat) &&
      /profile-compat-div/.test(compat) &&
      /divs\.map\(/.test(compat) &&
      /t\("Maiores divergências"\)/.test(compat) &&
      /t\("Ainda não há títulos com nota dos dois lados\."\)/.test(compat)
  );

  const users = ler("web", "src", "pages", "Users.jsx");
  ok_(
    "pesquisa /users mostra a percentagem de compatibilidade",
    /u\.compatibility\?\.percent != null/.test(users) &&
      /\{n\}% em comum/.test(users) &&
      /people-compat/.test(users)
  );

  const biblioteca = ler("web", "src", "pages", "Library.jsx");
  ok_(
    "biblioteca mostra o dono da lista partilhada e esconde acoes de quem nao e' dono",
    /l\.mine === false/.test(biblioteca) &&
      /l\.owner\?\.username/.test(biblioteca) &&
      /selList === l\.id && l\.mine !== false/.test(biblioteca)
  );

  const css = lerEstilos();
  ok_(
    "CSS tem estilos para compatibilidade, pagina dos dois e pesquisa",
    /\.profile-compat\b/.test(css) &&
      /\.profile-compat-num\b/.test(css) &&
      /\.duo-page\b/.test(css) &&
      /\.duo-card\b/.test(css) &&
      /\.people-compat\b/.test(css)
  );
}

console.log("");
console.log("  5) traducoes PT/EN");
{
  const chaves = [
    "Compatibilidade de gosto",
    "Maiores divergências",
    "Escolher para os dois",
    "Watchlist em comum",
    "Lista dos dois",
    "🎲 Escolher para os dois",
    "Guardar na lista dos dois",
    "{n}% em comum",
  ];
  const faltam = chaves.filter(
    (k) => DICIONARIO.pt[k] !== k || !DICIONARIO.en[k] || DICIONARIO.en[k] === k
  );
  ok_(
    "chaves novas existem em PT e EN (e o EN esta' traduzido)",
    faltam.length === 0,
    faltam.join(" | ")
  );
}

console.log("");
if (falhou) {
  console.log(`  ${ok} ok, ${falhou} FALHAS`);
  process.exit(1);
}
console.log(`  ${ok} verificacoes, todas OK`);
