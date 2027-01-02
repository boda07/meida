// Revisão externa apple-design-skill: guarda as correções para não voltarem.
// Estático (sem browser) e com mutações para provar que apanha regressões.
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (...partes) => fs.readFileSync(path.join(RAIZ, ...partes), "utf8");

let n = 0;
let mau = 0;
function ok(rotulo, cond, extra = "") {
  if (cond) {
    n++;
    console.log("  OK    " + rotulo);
  } else {
    mau++;
    console.log("  FALHA " + rotulo + (extra ? "  ->  " + extra : ""));
  }
}

const css = lerEstilos();
const styleguide = ler("web/src/pages/Styleguide.jsx");
const styleguideCss = ler("web/src/pages/Styleguide.css");
const hero = ler("web/src/components/Hero.jsx");
const details = ler("web/src/pages/Details.jsx");
const search = ler("web/src/pages/Search.jsx");
const library = ler("web/src/pages/Library.jsx");
const login = ler("web/src/pages/Login.jsx");
const app = ler("web/src/App.jsx");
const category = ler("web/src/pages/Category.jsx");
const diary = ler("web/src/components/PainelDiario.jsx");
const changelog = ler("web/src/components/ChangelogModal.jsx");
const trailer = ler("web/src/components/Trailer.jsx");
const compare = ler("web/src/components/CompareRating.jsx");
const userProfile = ler("web/src/pages/UserProfile.jsx");
const onboarding = ler("web/src/components/Onboarding.jsx");
const hook = ler("web/src/components/useFocoDialogo.js");
const traducoes = ler("web/src/i18n/traducoes.js");

const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const cssLimpo = semComentarios(css);
const blocoMobile = (texto) => {
  const i = texto.indexOf("@media (pointer: coarse), (max-width: 720px)");
  return i < 0 ? "" : texto.slice(i);
};

function problemasAlvos(textoCss) {
  const p = [];
  const mobile = blocoMobile(semComentarios(textoCss));
  if (!/@media \(pointer: coarse\), \(max-width: 720px\)/.test(textoCss)) {
    p.push("media de toque em falta");
  }
  if (!/:root\s*\{\s*--btn-h:\s*44px;/.test(mobile)) p.push("media sem --btn-h 44");
  if (!/\.field input,[\s\S]*?min-height:\s*44px;/.test(mobile)) p.push("campos sem 44 px");
  if (!/select,\s*textarea,\s*input:not\(/.test(mobile) || !/min-height:\s*44px;/.test(mobile)) {
    p.push("selects/textareas sem 44 px");
  }
  for (const classe of [
    ".row-more",
    ".lib-aba",
    ".lib-vista",
    ".lib-list-open",
    ".lib-list-btn",
    ".source-btn",
    ".hero-dot",
    ".modal-close",
  ]) {
    const re = new RegExp(
      classe.replace(".", "\\.") + "\\s*\\{[^}]*?(?:min-height|height):\\s*44px;"
    );
    if (!re.test(mobile)) p.push("alvo sem 44 px em " + classe);
  }
  if (!/\.pc-btn,[\s\S]*?width:\s*44px;[\s\S]*?height:\s*44px;/.test(mobile)) {
    p.push("controlos do player sem 44 px");
  }
  if (!/\.sub-cc-btn/.test(mobile)) p.push("legendas sem 44 px");
  if (!/\.ob-genero\s*\{[^}]*min-height:\s*44px;/.test(mobile)) p.push("generos do onboarding sem 44 px");
  return p;
}

function problemasPesquisa(fonte) {
  const p = [];
  if (!/role="search"/.test(fonte)) p.push("formulario sem role search");
  if (!/className="search-page-form"/.test(fonte)) p.push("campo visivel em falta");
  if (!/value=\{texto\}/.test(fonte) || !/onChange=\{\(e\) => atualizarConsulta\(e\.target\.value\)\}/.test(fonte)) {
    p.push("campo editavel em falta");
  }
  if (!/type="submit"/.test(fonte) || !/onSubmit=\{submeter\}/.test(fonte) || !/lembrar\(q\);\s*atualizarConsulta\(q\)/.test(fonte)) {
    p.push("submissao em falta");
  }
  if (!/aria-pressed=\{typeFilter === f\.id\}/.test(fonte)) p.push("chips sem aria-pressed");
  if (!/"Filtrar por tipo"/.test(fonte)) p.push("grupo de filtros sem nome");
  return p;
}

function problemasFicha(fonte, heroFonte) {
  const p = [];
  if (!/to=\{`\$\{to\}\?play=1`\}/.test(heroFonte)) p.push("hero sem ?play=1");
  if (!/searchParams\.get\("play"\) === "1"/.test(fonte)) p.push("ficha nao le play=1");
  if (!/scrollIntoView\(/.test(fonte) || !/watchRef/.test(fonte)) p.push("scroll ao player em falta");
  if (!/<section className="watch" ref=\{watchRef\}/.test(fonte)) p.push("watchRef na secao do player em falta");
  if (!/className="btn-play details-play"/.test(fonte)) p.push("botao Reproduzir no topo em falta");
  if (!/details-overview/.test(fonte) || !/aria-expanded=\{sinopseAberta\}/.test(fonte)) {
    p.push("sinopse recolhivel em falta");
  }
  if (!/t\("Ler mais"\)/.test(fonte) || !/t\("Ler menos"\)/.test(fonte)) p.push("Ler mais/menos sem i18n");
  if (!/scroll-margin-top/.test(cssLimpo)) p.push("scroll-margin-top em falta");
  return p;
}

function problemasHero(fonte, textoCss) {
  const p = [];
  if (!/className="hero-pause"/.test(fonte)) p.push("botao de pausa em falta");
  if (!/setPausado/.test(fonte) || !/pausado \? t\("Retomar destaques"\) : t\("Pausar destaques"\)/.test(fonte)) {
    p.push("pausa/retoma sem i18n");
  }
  if (!/prefers-reduced-motion: reduce/.test(fonte)) p.push("sem prefers-reduced-motion");
  if (!/aria-label=\{t\("Destaque \{n\}", \{ n: i \+ 1 \}\)\}/.test(fonte)) p.push("dots sem i18n");
  if (!/\.hero-pause\s*\{/.test(cssLimpo)) p.push("CSS da pausa em falta");
  if (!/\.hero-content \.meta\s*\{[^}]*display:\s*flex;[^}]*gap:\s*var\(--space-2\);/s.test(cssLimpo)) {
    p.push("meta do hero sem espacamento flex");
  }
  if (!/padding-right:\s*64px;/.test(blocoMobile(textoCss))) p.push("setas ainda por cima do texto");
  if (!/useLogosTitulos\(/.test(fonte) || !/className="hero-logo"/.test(fonte)) p.push("hero sem logotipo TMDB");
  if (/⭐/.test(fonte) || !/className="hero-rating"/.test(fonte)) p.push("nota do hero sem icone proprio");
  if (!/height:\s*clamp\(362px, 60dvh, 660px\);/.test(textoCss) || /height:\s*100dvh;/.test(textoCss)) p.push("hero ainda ocupa 100dvh");
  if (!/\.hero-content\s*\{[^}]*justify-content:\s*flex-end;/s.test(textoCss)) p.push("bloco do hero ainda separado");
  if (!/\.card-portrait:not\(\.cw-card,\s*:has\(\.card-role\)\)/.test(textoCss)) p.push("capas ainda com texto fixo");
  return p;
}

function problemasBiblioteca(fonte) {
  const p = [];
  if (!/\{items\.length > 0 && \(\s*<div className="lib-header">/.test(fonte)) {
    p.push("filtros nao escondidos na lista vazia");
  }
  if (!/\{items\.length > 0 && \(\s*<div\s+className="lib-grupo lib-grupo-listas"/.test(fonte)) {
    p.push("listas nao escondidas na lista vazia");
  }
  if (!/className="lib-vazio"/.test(fonte) || !/<Link className="btn" to="\/">/.test(fonte)) {
    p.push("estado vazio sem CTA");
  }
  if (!/A tua lista está vazia\. Abre um filme\/série e adiciona à watchlist, marca como visto ou dá nota\./.test(fonte)) {
    p.push("texto do estado vazio em falta");
  }
  for (const rotulo of ["Estado", "Tipo", "Género", "Listas"]) {
    if (!fonte.includes(`aria-label={t("${rotulo}")}`)) p.push("grupo sem nome: " + rotulo);
  }
  if ((fonte.match(/aria-pressed=/g) || []).length < 5) p.push("chips sem aria-pressed");
  if (!/className="btn ghost danger lib-wl-clear"/.test(fonte) || !/lib-acoes-secundarias/.test(fonte)) {
    p.push("Limpar watchlist ainda misturado com os filtros");
  }
  if (!/className="lib-list-open"[^]*?title=\{t\("Abrir lista \{nome\}"[^]*?\{l\.name\} <span/.test(fonte)) {
    p.push("lib-list-open sem nome visível ou título");
  }
  return p;
}

function problemasDialogo(fontes, hookFonte) {
  const p = [];
  if (!/e\.key === "Escape"/.test(hookFonte)) p.push("Escape em falta no hook");
  if (!/e\.key !== "Tab"/.test(hookFonte)) p.push("Tab preso em falta no hook");
  if (!/document\.addEventListener\("keydown"/.test(hookFonte)) p.push("listener de teclado em falta");
  if (!/anterior\.focus\(/.test(hookFonte)) p.push("restauro do foco em falta");
  for (const [nome, fonte] of Object.entries(fontes)) {
    if (!/useFocoDialogo/.test(fonte)) p.push(nome + " sem hook de foco");
    if (!/aria-modal="true"/.test(fonte)) p.push(nome + " sem aria-modal");
    if (!/aria-labelledby=/.test(fonte)) p.push(nome + " sem aria-labelledby");
    const esperado = nome === "Library" ? 4 : 1;
    if ((fonte.match(/role="dialog"/g) || []).length < esperado) {
      p.push(nome + " sem role dialog em todos os modais");
    }
  }
  if ((userProfile.match(/role="dialog"/g) || []).length < 2) {
    p.push("UserProfile sem os dois dialogos");
  }
  return p;
}

function problemasLogin(fonte, appFonte, textoCss) {
  const p = [];
  if (!/name="username"/.test(fonte) || !/autoComplete="username"/.test(fonte)) {
    p.push("utilizador sem name/autocomplete");
  }
  if (!/autoComplete=\{isRegister \? "new-password" : "current-password"\}/.test(fonte)) {
    p.push("palavra-passe sem autocomplete");
  }
  if (!/t\("Palavra-passe"\)/.test(fonte)) p.push("rotulo ainda diz Password");
  if (!/t\("Voltar ao catálogo"\)/.test(fonte)) p.push("link de volta em falta");
  if (!/const semChrome = pathname === "\/login" \|\| pathname === "\/register"/.test(appFonte)) {
    p.push("App nao esconde a navegacao no login");
  }
  if (!/\{!semChrome && \(/.test(appFonte)) p.push("chrome nao condicional no App");
  if (!/\.auth-page\s*\{[^}]*align-items:\s*center;/s.test(textoCss)) p.push("login nao centrado");
  if (!/\.auth-voltar\s*\{/.test(textoCss)) p.push("link de volta sem estilo");
  return p;
}

function problemasGuia(fonte, cssFonte, textoCss) {
  const p = [];
  if (!/function ComCodigo/.test(fonte) || (fonte.match(/<ComCodigo/g) || []).length < 8) {
    p.push("backticks ainda visiveis no guia");
  }
  if (!/Verificações de interface/.test(fonte) || !/confirma que o foco está sempre visível/.test(fonte)) {
    p.push("guia sem verificações de interface e foco");
  }
  if (!/margin-inline:\s*auto;/.test(cssFonte)) p.push("guia nao centrado");
  if (!/\.settings-tabs\s*\{[^}]*flex-wrap:\s*nowrap;[^}]*overflow-x:\s*auto;/s.test(textoCss)) {
    p.push("abas das definicoes ainda em 3 linhas");
  }
  if (!/input\[type="file"\]::file-selector-button\s*\{/.test(textoCss)) {
    p.push("input file do onboarding sem estilo");
  }
  if (!/\.search-page-form/.test(textoCss) || !/\.details-overview\.curta p/.test(textoCss)) {
    p.push("CSS da pesquisa/sinopse em falta");
  }
  return p;
}

const fontesDialogo = {
  ChangelogModal: changelog,
  Trailer: trailer,
  CompareRating: compare,
  Category: category,
  Diary: diary,
  Library: library,
};

console.log("");
console.log("  1) Alvos de toque e campos a 44 px no telemovel");
{
  const p = problemasAlvos(css);
  ok("problemas nos alvos de toque: nenhum", p.length === 0, p.join(", "));
  ok("o desktop mantem --btn-h 40 px", /--btn-h:\s*40px;/.test(cssLimpo));
  ok(
    "os botoes base continuam a usar o token",
    /\.btn,[^{}]+\{[^}]*min-height:\s*var\(--btn-h\);/.test(cssLimpo)
  );
  ok(
    "a mutacao (44 -> 40) e' apanhada",
    problemasAlvos(css.replace("--btn-h: 44px;", "--btn-h: 40px;")).some((x) => x.includes("--btn-h"))
  );
}

console.log("");
console.log("  2) Pesquisa visivel, ficha com Reproduzir e sinopse recolhida");
{
  const p = problemasPesquisa(search);
  ok("problemas na pesquisa: nenhum", p.length === 0, p.join(", "));
  ok(
    "a mutacao (role=search fora) e' apanhada",
    problemasPesquisa(search.replace('role="search"', "")).some((x) => x.includes("role search"))
  );
  const f = problemasFicha(details, hero);
  ok("problemas na ficha/hero: nenhum", f.length === 0, f.join(", "));
  ok(
    "a mutacao (play=1 fora) e' apanhada",
    problemasFicha(details, hero.replace("?play=1", "")).some((x) => x.includes("play=1"))
  );
}

console.log("");
console.log("  3) Hero com pausa, dots 44 px e meta com espaco");
{
  const p = problemasHero(hero, css);
  ok("problemas no hero: nenhum", p.length === 0, p.join(", "));
}

console.log("");
console.log("  4) Biblioteca vazia sem filtros e com CTA");
{
  const p = problemasBiblioteca(library);
  ok("problemas na biblioteca: nenhum", p.length === 0, p.join(", "));
  const mut = library.replace(/\{items\.length > 0 && \(\s*<div className="lib-header">/, '<div className="lib-header">');
  ok(
    "a mutacao (filtros sempre visiveis) e' apanhada",
    problemasBiblioteca(mut).some((x) => x.includes("filtros"))
  );
}

console.log("");
console.log("  5) Dialogos reais com foco preso, Escape e restauro");
{
  const p = problemasDialogo(fontesDialogo, hook);
  ok("problemas nos dialogos: nenhum", p.length === 0, p.join(", "));
  const mut = hook.replace('if (e.key === "Escape")', "if (false)");
  ok(
    "a mutacao (Escape fora do hook) e' apanhada",
    problemasDialogo(fontesDialogo, mut).some((x) => x.includes("Escape"))
  );
  const mutModal = library.replace('role="dialog"', "");
  ok(
    "a mutacao (role=dialog fora) e' apanhada",
    problemasDialogo(fontesDialogo, hook).length === 0 &&
      problemasDialogo({ ...fontesDialogo, Library: mutModal }, hook).some((x) =>
        x.includes("Library")
      )
  );
}

console.log("");
console.log("  6) Login sem chrome e com palavra-passe");
{
  const p = problemasLogin(login, app, cssLimpo);
  ok("problemas no login: nenhum", p.length === 0, p.join(", "));
  const pTrad = [];
  for (const chave of [
    "Palavra-passe",
    "Palavra-passe atual",
    "Voltar ao catálogo",
    "Explorar catálogo",
    "Ler mais",
    "Ler menos",
    "Pausar destaques",
    "Retomar destaques",
    "Destaque {n}",
    "Filtrar por tipo",
    "Listas",
    "Género",
    "Descendente",
    "Ascendente",
    "Abrir lista {nome}",
  ]) {
    if (!traducoes.includes(`"${chave}":`)) pTrad.push("traducao em falta: " + chave);
  }
  ok("traducoes novas presentes", pTrad.length === 0, pTrad.join(", "));
}

console.log("");
console.log("  7) Guia de estilo, abas e onboarding");
{
  const p = problemasGuia(styleguide, styleguideCss, cssLimpo);
  ok("problemas no guia: nenhum", p.length === 0, p.join(", "));
  ok(
    "a mutacao (ComCodigo fora) e' apanhada",
    problemasGuia(
      styleguide.replace("function ComCodigo", "function SemCodigo"),
      styleguideCss,
      cssLimpo
    ).some((x) => x.includes("backticks"))
  );
  ok(
    "o onboarding usa o input file nativo com estilo",
    /type="file"/.test(onboarding) && /file-selector-button/.test(cssLimpo)
  );
}

console.log("");
console.log("  " + n + " ok, " + mau + " falha(s)");
process.exit(mau ? 1 : 0);
