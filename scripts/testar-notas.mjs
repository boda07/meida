// A barra de nota nos cartões e o atalho "o" da Library.
//
// Duas coisas desta ronda que nao precisam do browser para se provarem:
//   - `notaVisual.js` (puro): a cor e a largura da barra seguem a nota 1-100;
//   - `notaRapida.js` (puro): a tecla "o", a leitura da nota e o corpo do POST.
// A parte do servidor (dar nota = visto) vive em `server/test/library-nota.test.js`.
// As verificacoes estaticas leem o JSX e o CSS, como os outros testes de UI.
//
// Cada mutacao parte o codigo de proposito e tem de ser apanhada.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  limitarNota,
  matizDaNota,
  corDaNota,
  fundoDaNota,
  dadosBarraNota,
} from "../web/src/components/notaVisual.js";
import {
  teclaNotaRapida,
  lerNotaRapida,
  corpoNotaRapida,
} from "../web/src/library/notaRapida.js";
import { DICIONARIO } from "../web/src/i18n/traducoes.js";

const ESTE = fileURLToPath(import.meta.url);
const RAIZ = path.join(path.dirname(ESTE), "..");
const ler = (...partes) => fs.readFileSync(path.join(RAIZ, ...partes), "utf8");

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) { ok++; console.log("  OK    " + nome); }
  else { falhou++; console.log("  FALHA " + nome + (extra ? "  ->  " + extra : "")); }
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log("");
console.log("  1) a barra de nota segue a nota (1-100)");
{
  ok_("85 fica 85", limitarNota(85) === 85);
  ok_("150 trava em 100", limitarNota(150) === 100);
  ok_("-5 fica 0", limitarNota(-5) === 0);
  ok_("null, undefined e texto nao sao nota", limitarNota(null) === 0 && limitarNota(undefined) === 0 && limitarNota("x") === 0);
  ok_("texto numerico conta", limitarNota("70") === 70);
  ok_("arredonda (72.6 -> 73)", limitarNota(72.6) === 73);

  ok_("matiz: 1 e' vermelho (~1), 50 amarelo (60), 100 verde (120)",
    matizDaNota(1) === 1 && matizDaNota(50) === 60 && matizDaNota(100) === 120,
    [matizDaNota(1), matizDaNota(50), matizDaNota(100)].join(","));
  ok_("matiz cresce com a nota (25 < 75)", matizDaNota(25) < matizDaNota(75));
  ok_("cor solida em hsl", corDaNota(100) === "hsl(120 70% 48%)", corDaNota(100));
  ok_("fundo em gradiente na matiz da nota",
    fundoDaNota(50) === "linear-gradient(90deg, hsl(60 65% 36%), hsl(60 78% 54%))",
    fundoDaNota(50));

  ok_("sem nota nao ha barra (0)", dadosBarraNota(0) === null);
  ok_("sem nota nao ha barra (null)", dadosBarraNota(null) === null);
  ok_("sem nota nao ha barra (undefined)", dadosBarraNota(undefined) === null);
  ok_("sem nota nao ha barra (texto)", dadosBarraNota("abc") === null);
  const b = dadosBarraNota(85);
  ok_("85 da' largura 85 e gradiente na matiz 102", b && b.largura === 85 && b.fundo.includes("hsl(102 "), JSON.stringify(b));
  ok_("acima de 100 trava a largura", dadosBarraNota(150)?.largura === 100);
}

console.log("");
console.log("  2) os cartoes desenham a barra e o numero");
{
  const media = ler("web", "src", "components", "MediaCard.jsx");
  const library = ler("web", "src", "pages", "Library.jsx");
  const perfil = ler("web", "src", "pages", "UserProfile.jsx");
  const barra = ler("web", "src", "components", "NotaBarra.jsx");
  const css = ler("web", "src", "styles.css");

  ok_("o MediaCard importa e usa o NotaBarra", /import NotaBarra from "\.\/NotaBarra\.jsx"/.test(media) && /entry\?\.score != null && <NotaBarra nota=\{entry\.score\} \/>/.test(media));
  ok_("a Library desenha o NotaBarra com it.score", /<NotaBarra nota=\{it\.score\} \/>/.test(library));
  ok_("o perfil publico desenha o NotaBarra com it.score", /<NotaBarra nota=\{it\.score\} \/>/.test(perfil));
  ok_("o numero da nota continua no badge (card-score / card-rating)", /card-score/.test(media) && /className="card-rating">\{it\.score\}\/100/.test(library));

  ok_("NotaBarra usa dadosBarraNota", /import \{ dadosBarraNota \} from "\.\/notaVisual\.js"/.test(barra) && /dadosBarraNota\(nota\)/.test(barra));
  ok_("NotaBarra nao desenha nada sem nota", /if \(!barra\) return null;/.test(barra));
  ok_("NotaBarra e' decorativa (aria-hidden)", /aria-hidden="true"/.test(barra));
  ok_("a largura e o fundo saem do calculo puro", /width: `\$\{barra\.largura\}%`/.test(barra) && /background: barra\.fundo/.test(barra));

  ok_("CSS: barra no topo do cartaz", /\.card-nota \{[\s\S]{0,160}position: absolute;[\s\S]{0,60}top: 0;/.test(css));
  ok_("CSS: barra nao apanha cliques", /\.card-nota \{[\s\S]{0,200}pointer-events: none;/.test(css));
  ok_("CSS: o preenchimento tem largura e transicao", /\.card-nota-fill \{[\s\S]{0,160}transition: width 0\.3s;/.test(css));
  ok_("CSS: com movimento reduzido a transicao sai", /@media \(prefers-reduced-motion: reduce\) \{\s*\.card-nota-fill \{\s*transition: none;/.test(css));
  ok_("CSS: o badge .card-rating passa a existir (antes nao tinha regra)", /\.card-rating \{[\s\S]{0,200}position: absolute;/.test(css));
}

console.log("");
console.log("  3) o atalho \"o\" (regras puras)");
{
  ok_("a tecla 'o' dispara", teclaNotaRapida({ key: "o" }) === true);
  ok_("a tecla 'O' (Shift) tambem", teclaNotaRapida({ key: "O" }) === true);
  ok_("Ctrl+O nao e' o atalho", teclaNotaRapida({ key: "o", ctrlKey: true }) === false);
  ok_("Cmd+O nao e' o atalho", teclaNotaRapida({ key: "o", metaKey: true }) === false);
  ok_("Alt+O nao e' o atalho", teclaNotaRapida({ key: "o", altKey: true }) === false);
  ok_("outra tecla nao e' o atalho", teclaNotaRapida({ key: "k" }) === false);
  ok_("escrever em INPUT nao dispara", teclaNotaRapida({ key: "o", target: { tagName: "INPUT" } }) === false);
  ok_("escrever em TEXTAREA nao dispara", teclaNotaRapida({ key: "o", target: { tagName: "TEXTAREA" } }) === false);
  ok_("mudar um SELECT nao dispara", teclaNotaRapida({ key: "o", target: { tagName: "SELECT" } }) === false);
  ok_("contentEditable nao dispara", teclaNotaRapida({ key: "o", target: { tagName: "DIV", isContentEditable: true } }) === false);
  ok_("no corpo da pagina dispara", teclaNotaRapida({ key: "o", target: { tagName: "BODY" } }) === true);
  ok_("evento nulo nao rebenta", teclaNotaRapida(null) === false);

  ok_("caixa vazia -> null (so' marcar visto)", lerNotaRapida("") === null && lerNotaRapida("   ") === null && lerNotaRapida(null) === null);
  ok_("85 -> 85", lerNotaRapida("85") === 85);
  ok_("1 e 100 sao validos", lerNotaRapida("1") === 1 && lerNotaRapida("100") === 100);
  ok_("espacos a volta contam (\" 85 \")", lerNotaRapida(" 85 ") === 85);
  ok_("0 nao e' nota", Number.isNaN(lerNotaRapida("0")));
  ok_("101 nao e' nota", Number.isNaN(lerNotaRapida("101")));
  ok_("negativos nao sao nota", Number.isNaN(lerNotaRapida("-3")));
  ok_("decimais nao sao nota", Number.isNaN(lerNotaRapida("8.5")));
  ok_("texto nao e' nota", Number.isNaN(lerNotaRapida("abc")));
  ok_("notacao cientifica nao passa por numero", Number.isNaN(lerNotaRapida("1e2")));

  const it = { tmdbId: 603, type: "movie", title: "Matrix", poster: "p.jpg", genres: ["Ação"], rating: 8.2 };
  const corpo = corpoNotaRapida(it, 85);
  ok_("o corpo marca visto, tira da watchlist e limpa o estado",
    corpo.watched === true && corpo.watchlist === false && corpo.status === null);
  ok_("o corpo leva a nota e os campos do item",
    corpo.score === 85 && corpo.tmdbId === 603 && corpo.type === "movie" && corpo.title === "Matrix" &&
    corpo.poster === "p.jpg" && igual(corpo.genres, ["Ação"]) && corpo.rating === 8.2, JSON.stringify(corpo));
  ok_("nota null (so' visto) vai como null", corpoNotaRapida(it, null).score === null);
  ok_("item sem generos manda lista vazia", igual(corpoNotaRapida({ tmdbId: 1, type: "tv" }, 50).genres, []));
}

console.log("");
console.log("  4) a Library liga o atalho, o cartao em foco e o painel");
{
  const library = ler("web", "src", "pages", "Library.jsx");
  const hook = ler("web", "src", "library", "useAtalhoNotaRapida.js");
  const barraHook = ler("web", "src", "library", "useAtalhoNotaRapida.js");

  ok_("a Library importa o gancho e as duas funcoes puras",
    /import \{ useAtalhoNotaRapida \} from "\.\.\/library\/useAtalhoNotaRapida\.js"/.test(library) &&
    /import \{ lerNotaRapida, corpoNotaRapida \} from "\.\.\/library\/notaRapida\.js"/.test(library));
  ok_("cada cartao guarda o item em foco no rato e no teclado",
    /onMouseEnter=\{\(\) => setCartaoAtivo\(\{ type: it\.type, tmdbId: it\.tmdbId \}\)\}/.test(library) &&
    /onFocus=\{\(\) => setCartaoAtivo\(\{ type: it\.type, tmdbId: it\.tmdbId \}\)\}/.test(library));
  ok_("o atalho so' vale na grelha e fica calado com um modal aberto",
    /ativo: vista === "grade" \? cartaoAtivo : null,/.test(library) &&
    /bloqueado: Boolean\(notaItem \|\| listModal \|\| wlOpen \|\| genreOpen\),/.test(library));
  ok_("abrir o painel usa o item em foco da lista filtrada", /function abrirNotaRapida\(\) \{[\s\S]{0,260}shown\.find\(/.test(library));
  ok_("o painel fecha com Escape e prende o foco",
    /useFocoDialogo\(Boolean\(notaItem\), notaRef, fecharNotaRapida\)/.test(library) &&
    /e\.key === "Escape"/.test(ler("web", "src", "components", "useFocoDialogo.js")));
  ok_("o painel e' um dialogo com titulo ligado ao h3", /role="dialog"[\s\S]{0,160}aria-modal="true"[\s\S]{0,160}aria-labelledby="nota-rapida-titulo"/.test(library));
  ok_("a caixa da nota tem foco automatico e limite 1-100",
    /id="nota-rapida-input"[\s\S]{0,240}autoFocus/.test(library) && /min=\{1\}[\s\S]{0,80}max=\{100\}/.test(library));
  ok_("o formulario guarda com Enter (submit)", /onSubmit=\{\(e\) => \{[\s\S]{0,80}guardarNotaRapida\(\);/.test(library));
  ok_("guardar manda o corpo puro e atualiza o item devolvido pelo servidor",
    /api\.saveLibrary\(corpoNotaRapida\(notaItem, nota\)\)/.test(library) && /\{ \.\.\.x, \.\.\.novo \}/.test(library));
  ok_("nota invalida mostra a mensagem e nao chama a API",
    /if \(Number\.isNaN\(nota\)\) \{[\s\S]{0,120}return;/.test(library) && /setNotaFalha\(t\("Nota tem de ser um número de 1 a 100\."\)\)/.test(library));
  ok_("ha uma dica do atalho na pagina (so' na grelha)", /lib-dica-o muted/.test(library) && /vista === "grade" && shown\.length > 0/.test(library));
  ok_("a pagina .jsx nao chama addEventListener (o gancho chama)", !/addEventListener/.test(library));
  // Regressao apanhada no browser: o cartao desenhava `{t}` (a funcao de
  // traducao) em vez de `{titulo}` — os cartazes da Library ficavam sem titulo.
  ok_("o cartao da Library mostra o titulo, nao a funcao t",
    /<h3 className="card-title">\{titulo\}<\/h3>/.test(library) && !/alt=\{t\}/.test(library) && !/card-noposter">\{t\}</.test(library));

  ok_("o gancho ouve o keydown na window e limpa o ouvinte",
    /window\.addEventListener\("keydown", onKey\)/.test(hook) && /return \(\) => window\.removeEventListener\("keydown", onKey\)/.test(hook));
  ok_("o gancho usa teclaNotaRapida e chama preventDefault", /teclaNotaRapida\(e\)/.test(hook) && /e\.preventDefault\(\)/.test(hook));
  ok_("o gancho le o estado atual por ref (nao fica preso ao primeiro null)", /const ref = useRef\(\{ ativo, bloqueado, onAbrir \}\)/.test(barraHook) && /ref\.current = \{ ativo, bloqueado, onAbrir \}/.test(barraHook));
}

console.log("");
console.log("  5) traducoes: os textos novos existem em PT e EN");
{
  const chaves = [
    "Marcar visto e dar nota",
    "Nota (1 a 100):",
    "Deixa em branco para marcar só como visto.",
    "Nota tem de ser um número de 1 a 100.",
    "Dica: passa o rato ou foca um título e carrega em «o» para marcar visto e dar nota.",
  ];
  for (const k of chaves) {
    ok_(`"${k}" existe em PT e EN`, typeof DICIONARIO.pt[k] === "string" && typeof DICIONARIO.en[k] === "string");
    ok_(`"${k}" tem ingles diferente do portugues`,
      DICIONARIO.pt[k] !== DICIONARIO.en[k], `${DICIONARIO.pt[k]} | ${DICIONARIO.en[k]}`);
  }
  const nota = "Conta a data em que marcaste cada filme como visto (os títulos antigos sem essa data usam a última vez que os tocaste). O que puseste na lista não conta.";
  ok_("a nota da meta existe em PT e EN", typeof DICIONARIO.pt[nota] === "string" && typeof DICIONARIO.en[nota] === "string");
  ok_("e o ingles fala em watched_at/marked", /It counts the date you marked each film as watched/.test(DICIONARIO.en[nota] || ""));
  ok_("a chave antiga da nota saiu",
    DICIONARIO.pt["Conta a última vez que tocaste em cada filme, e só os que marcaste como vistos — o que puseste na lista não conta."] === undefined);
}

console.log("");
console.log("  6) mutacoes (o teste tem de falhar com o codigo partido)");
{
  const casosBarra = (m) => [
    m.limitarNota(150) === 100,
    m.limitarNota(null) === 0,
    m.corDaNota(100) === "hsl(120 70% 48%)",
    m.dadosBarraNota(0) === null,
    m.dadosBarraNota(85)?.largura === 85,
  ];
  const casosAtalho = (m) => [
    m.teclaNotaRapida({ key: "o" }) === true,
    m.teclaNotaRapida({ key: "o", ctrlKey: true }) === false,
    m.teclaNotaRapida({ key: "o", target: { tagName: "INPUT" } }) === false,
    m.lerNotaRapida("") === null,
    m.lerNotaRapida("100") === 100,
    m.corpoNotaRapida({ tmdbId: 1, type: "movie" }, 80).watched === true,
  ];
  const mutacoes = [
    ["notaVisual.js", "a nota deixa de ser limitada a 100", "return Math.min(NOTA_MAXIMA_COR, Math.round(n));", "return Math.round(n);", casosBarra],
    ["notaVisual.js", "sem nota passa a desenhar barra", "if (!Number.isFinite(n) || n <= 0) return null;", "if (!Number.isFinite(n)) return null;", casosBarra],
    ["notaVisual.js", "a cor deixa de seguir a nota", "return `hsl(${matizDaNota(nota)} 70% 48%)`;", "return \"hsl(0 70% 48%)\";", casosBarra],
    ["notaRapida.js", "Ctrl+O volta a disparar o atalho", "if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;", "if (!e) return false;", casosAtalho],
    ["notaRapida.js", "escrever num campo dispara o atalho", "if (tag === \"INPUT\" || tag === \"TEXTAREA\" || tag === \"SELECT\") return false;", "if (tag === \"__nunca__\") return false;", casosAtalho],
    ["notaRapida.js", "nota vazia passa a ser zero", "if (!t) return null;", "if (!t) return 0;", casosAtalho],
    ["notaRapida.js", "a nota 100 deixa de ser aceite", "if (n < NOTA_RAPIDA_MIN || n > NOTA_RAPIDA_MAX) return NaN;", "if (n < NOTA_RAPIDA_MIN || n >= NOTA_RAPIDA_MAX) return NaN;", casosAtalho],
    ["notaRapida.js", "o painel deixa de marcar como visto", "watched: true,", "watched: false,", casosAtalho],
  ];
  for (const [ficheiro, nome, de, para, casos] of mutacoes) {
    const fonte = ler("web", "src", ficheiro === "notaVisual.js" ? "components" : "library", ficheiro).replace(/\r\n/g, "\n");
    if (!fonte.includes(de)) {
      falhou++;
      console.log("  FALHA MUTACAO IMPOSSIVEL (o codigo mudou): " + nome);
      continue;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-notas-mut-"));
    const mutante = path.join(dir, ficheiro);
    fs.writeFileSync(mutante, fonte.replace(de, para));
    let apanhada;
    try {
      const mut = await import(pathToFileURL(mutante).href + "?m=" + Date.now());
      apanhada = casos(mut).some((c) => !c);
    } catch {
      apanhada = true;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    if (apanhada) {
      ok++;
      console.log("  OK    MUTACAO apanhada: " + nome);
    } else {
      falhou++;
      console.log("  FALHA MUTACAO NAO DETECTADA: " + nome);
    }
  }
}

console.log("");
console.log("  7) higiene");
{
  for (const [nome, texto] of [
    ["notaVisual.js", ler("web", "src", "components", "notaVisual.js")],
    ["NotaBarra.jsx", ler("web", "src", "components", "NotaBarra.jsx")],
    ["notaRapida.js", ler("web", "src", "library", "notaRapida.js")],
    ["useAtalhoNotaRapida.js", ler("web", "src", "library", "useAtalhoNotaRapida.js")],
    ["testar-notas.mjs", fs.readFileSync(ESTE, "utf8")],
  ]) {
    ok_("  " + nome + " sem CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(texto));
    ok_("  " + nome + " sem caractere de substituicao", !texto.includes("\uFFFD"));
  }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
