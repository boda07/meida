// Filtros, ordenação e vista da Library na URL.
//
// A URL e' a fonte de verdade: uma vista filtrada tem de poder ser partilhada,
// guardada nos favoritos e reposta pelo botao "voltar". O modulo puro
// `urlLibrary.js` le e escreve os parametros; o gancho so' o liga ao router.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ESTADO_LIBRARY_OMISSAO,
  NOTAS_MINIMAS,
  escreverEstadoLibrary,
  lerEstadoLibrary,
} from "../web/src/library/urlLibrary.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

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
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log("");
console.log("  1) sem parametros: tudo por omissao");
{
  const e = lerEstadoLibrary(new URLSearchParams(""));
  ok_("filtro all", e.filter === "all");
  ok_("tipo all", e.typeFilter === "all");
  ok_("ordem recent", e.sort === "recent");
  ok_("direcao desc", e.dir === "desc");
  ok_("vista grade", e.vista === "grade");
  ok_("sem generos", igual(e.genres, []));
  ok_("sem nota minima", e.minScore === 0);
  ok_("estado vazio nao rebenta", igual(lerEstadoLibrary(""), ESTADO_LIBRARY_OMISSAO));
  ok_("as notas minimas sao 60/70/80/90", igual([...NOTAS_MINIMAS], [60, 70, 80, 90]), JSON.stringify(NOTAS_MINIMAS));
}

console.log("");
console.log("  2) le os valores portugueses da URL");
{
  const p = new URLSearchParams(
    "filtro=vistos&tipo=filme&ordem=nota&direcao=asc&vista=timeline&genero=A%C3%A7%C3%A3o&genero=Drama&nota=80"
  );
  const e = lerEstadoLibrary(p);
  ok_("filtro=vistos -> watched", e.filter === "watched");
  ok_("tipo=filme -> movie", e.typeFilter === "movie");
  ok_("ordem=nota -> rating", e.sort === "rating");
  ok_("direcao=asc -> asc", e.dir === "asc");
  ok_("vista=timeline -> timeline", e.vista === "timeline");
  ok_("generos com acento e varios", igual(e.genres, ["Ação", "Drama"]), JSON.stringify(e.genres));
  ok_("filtro=pausa -> paused", lerEstadoLibrary(new URLSearchParams("filtro=pausa")).filter === "paused");
  ok_("filtro=abandonados -> dropped", lerEstadoLibrary(new URLSearchParams("filtro=abandonados")).filter === "dropped");
  ok_("tipo=serie -> tv", lerEstadoLibrary(new URLSearchParams("tipo=serie")).typeFilter === "tv");
  ok_("ordem=titulo -> title", lerEstadoLibrary(new URLSearchParams("ordem=titulo")).sort === "title");
  ok_("nota=80 -> minScore 80", e.minScore === 80, String(e.minScore));
  ok_("nota=60 -> minScore 60", lerEstadoLibrary(new URLSearchParams("nota=60")).minScore === 60);
  ok_("nota=90 -> minScore 90", lerEstadoLibrary(new URLSearchParams("nota=90")).minScore === 90);
}

console.log("");
console.log("  3) valores invalidos ou repetidos caem no seguro");
{
  const e = lerEstadoLibrary(
    new URLSearchParams(
      "filtro=desconhecido&tipo=livro&ordem=aleatoria&direcao=baixo&vista=outra&genero=Ação&genero=Ação&genero=&nota=85"
    )
  );
  ok_("filtro invalido -> all", e.filter === "all");
  ok_("tipo invalido -> all", e.typeFilter === "all");
  ok_("ordem invalida -> recent", e.sort === "recent");
  ok_("direcao invalida -> desc", e.dir === "desc");
  ok_("vista invalida -> grade", e.vista === "grade");
  ok_("genero repetido e vazio ficam um so'", igual(e.genres, ["Ação"]), JSON.stringify(e.genres));
  ok_("nota=85 (fora da lista) -> 0", e.minScore === 0, String(e.minScore));
  ok_("nota=abc -> 0", lerEstadoLibrary(new URLSearchParams("nota=abc")).minScore === 0);
  ok_("nota vazia -> 0", lerEstadoLibrary(new URLSearchParams("nota=")).minScore === 0);
  ok_("nota=0 -> 0", lerEstadoLibrary(new URLSearchParams("nota=0")).minScore === 0);
}

console.log("");
console.log("  4) escreve so' o que nao e' omissao e preserva o resto");
{
  const limpo = escreverEstadoLibrary(new URLSearchParams("foo=bar&t=42"), ESTADO_LIBRARY_OMISSAO);
  ok_("omissao nao escreve parametros da Library", !limpo.has("filtro") && !limpo.has("tipo") && !limpo.has("ordem") && !limpo.has("direcao") && !limpo.has("vista") && !limpo.has("genero") && !limpo.has("nota"));
  ok_("parametros de fora ficam", limpo.get("foo") === "bar" && limpo.get("t") === "42", limpo.toString());

  const estado = {
    filter: "paused",
    typeFilter: "tv",
    sort: "title",
    dir: "asc",
    vista: "timeline",
    genres: ["Ação", "Comédia"],
    minScore: 80,
  };
  const p = escreverEstadoLibrary(new URLSearchParams("foo=bar&filtro=antigo"), estado);
  ok_("filtro escrito", p.get("filtro") === "pausa");
  ok_("tipo escrito", p.get("tipo") === "serie");
  ok_("ordem escrita", p.get("ordem") === "titulo");
  ok_("direcao escrita", p.get("direcao") === "asc");
  ok_("vista escrita", p.get("vista") === "timeline");
  ok_("generos escritos por ordem", igual(p.getAll("genero"), ["Ação", "Comédia"]));
  ok_("nota escrita", p.get("nota") === "80", String(p.get("nota")));
  ok_("nota invalida nao e' escrita", !escreverEstadoLibrary("", { ...estado, minScore: 55 }).has("nota"));
  ok_("nota 0 nao e' escrita", !escreverEstadoLibrary("", { ...estado, minScore: 0 }).has("nota"));
  ok_("parametro antigo da Library nao fica duplicado", p.getAll("filtro").length === 1);
  ok_("parametro de fora continua", p.get("foo") === "bar");

  const lido = lerEstadoLibrary(p);
  ok_("ida e volta devolve o mesmo estado", igual(lido, estado), JSON.stringify(lido));
}

console.log("");
console.log("  5) a pagina usa o gancho e nao guarda os filtros em estado local");
{
  const lib = fs.readFileSync(path.join(RAIZ, "web", "src", "pages", "Library.jsx"), "utf8");
  ok_("importa useLibraryUrl", /import \{ useLibraryUrl \} from "\.\.\/library\/useLibraryUrl\.js"/.test(lib));
  ok_("le filter/typeFilter/sort/dir/vista/genreSel do gancho", /const \{[\s\S]*?\bfilter\b[\s\S]*?\btypeFilter\b[\s\S]*?\bsort\b[\s\S]*?\bdir\b[\s\S]*?\bvista\b[\s\S]*?\bgenreSel\b[\s\S]*?\} = useLibraryUrl\(\);/.test(lib));
  ok_("nao ha useState para filtros/ordem/vista", !/const \[(filter|typeFilter|sort|dir|vista|genreSel), set/.test(lib));
  ok_("os chips chamam setFilter/setTypeFilter", /onClick=\{\(\) => setFilter\(f\.id\)\}/.test(lib) && /onClick=\{\(\) => setTypeFilter\(f\.id\)\}/.test(lib));
  ok_("o select chama setSort", /onChange=\{\(e\) => setSort\(e\.target\.value\)\}/.test(lib));
  ok_("o genero usa toggleGenre e limparGeneros", /onClick=\{\(\) => toggleGenre\(g\)\}/.test(lib) && /onClick=\{limparGeneros\}/.test(lib));
  ok_("a vista troca na URL", /onClick=\{\(\) => setVista\(vista === "grade" \? "timeline" : "grade"\)\}/.test(lib));

  const gancho = fs.readFileSync(path.join(RAIZ, "web", "src", "library", "useLibraryUrl.js"), "utf8");
  ok_("as mudancas usam replace", /\{ replace: true \}/.test(gancho));
  ok_("o gancho le e escreve pelo modulo puro", /lerEstadoLibrary/.test(gancho) && /escreverEstadoLibrary/.test(gancho));

  // Filtro por nota minima ("80+"): vive na URL e e' aplicado a `score`.
  ok_("o gancho expoe minScore e setMinScore", /\bminScore: estado\.minScore\b/.test(gancho) && /const setMinScore = useCallback\(/.test(gancho));
  ok_("a pagina le minScore do gancho", /\bminScore,/.test(lib) && /\bsetMinScore\b/.test(lib));
  ok_("a pagina filtra pela TUA nota (score), nao pela da comunidade", /i\.score != null && Number\(i\.score\) >= minScore/.test(lib));
  ok_("o filtro so' entra com uma nota minima escolhida", /if \(minScore > 0\)/.test(lib));
  ok_("ha um select para a nota minima", /id="lib-nota-sel"/.test(lib) && /onChange=\{\(e\) => setMinScore\(Number\(e\.target\.value\)\)\}/.test(lib));
  ok_("mudar a nota volta a pagina 1", /\[filter, typeFilter, genreSel, minScore, sort, dir\]/.test(lib));
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
