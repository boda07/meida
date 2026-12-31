// Campo unico da app: `.field` com label, ajuda e erro.
//
// O componente `Field.jsx` e' renderizado a serio (react-dom/server) para
// provar o que o teste de texto nao prova: o label aponta para o controlo, a
// ajuda e o erro ligam-se por `aria-describedby`, um erro marca `aria-invalid`
// e aparece com `role="alert"`. As verificacoes do CSS e dos formularios sao
// estaticas; as mutacoes confirmam que o teste apanha regressoes.
import fs from "node:fs";
import path from "node:path";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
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

const css = ler("web/src/styles.css");
const fieldSrc = ler("web/src/components/Field.jsx");
const styleguide = ler("web/src/pages/Styleguide.jsx");
const styleguideCss = ler("web/src/pages/Styleguide.css");

const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const regrasDe = (texto) =>
  [...semComentarios(texto).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    sel: m[1].trim().replace(/\s+/g, " "),
    corpo: m[2],
  }));

// Formularios que passaram a usar o componente. A pesquisa (`users-search` e
// `manga-genre-search`) fica de fora: e' controlo de pesquisa, nao campo.
const CONSUMIDORES = [
  "web/src/pages/Login.jsx",
  "web/src/pages/Settings.jsx",
  "web/src/pages/Library.jsx",
  "web/src/pages/Diary.jsx",
  "web/src/pages/Compare.jsx",
  "web/src/pages/Styleguide.jsx",
  "web/src/settings/ApagarConta.jsx",
  "web/src/settings/contas/LetterboxdSection.jsx",
  "web/src/settings/contas/DebridSection.jsx",
  "web/src/components/WatchPartyPainel.jsx",
  "web/src/components/AddToList.jsx",
  "web/src/components/Onboarding.jsx",
  "web/src/components/Comments.jsx",
  "web/src/components/CompareRating.jsx",
];

const ANTIGAS = [
  ".set-input",
  ".set-text",
  ".set-bio",
  ".set-field",
  ".wp-input",
  ".wp-label",
  ".lib-list-name-input",
  ".addtolist-new input",
  ".set-img-url",
  ".comment-input",
  ".nota-rapida-dica",
  ".nota-rapida-falha",
  ".auth-card input",
  ".auth-card label",
  ".diary-form input",
  ".diary-form label",
  ".diary-form select",
  ".ob-porta label",
];

// Classes de campo que sairam do JSX; as classes de layout (`.auth-card`,
// `.diary-form`, `.addtolist-new`) continuam a existir e nao contam.
const CLASSES_ANTIGAS_JSX = [
  "set-input",
  "set-text",
  "set-bio",
  "set-field",
  "wp-input",
  "wp-label",
  "lib-list-name-input",
  "set-img-url",
  "comment-input",
  "nota-rapida-dica",
  "nota-rapida-falha",
];

function problemasCss(texto) {
  const p = [];
  const regras = regrasDe(texto);
  const achaRegra = (sel) => regras.find((r) => r.sel === sel);

  const base = achaRegra(".field");
  if (!base) p.push("regra .field em falta");
  else {
    const corpo = base.corpo;
    for (const pedaco of [
      "display: flex;",
      "flex-direction: column;",
      "gap: var(--space-2);",
    ]) {
      if (!corpo.includes(pedaco)) p.push(".field sem " + pedaco);
    }
  }

  const controlo = achaRegra(".field input, .field select, .field textarea");
  if (!controlo) p.push("regra dos controlos do .field em falta");
  else {
    for (const pedaco of [
      "border-radius: var(--radius-sm);",
      "background: var(--bg-surface);",
      "border: 1px solid rgb(var(--overlay) / var(--alpha-14));",
      "padding: var(--space-2) var(--space-3);",
      "font-size: var(--text-14);",
      "color: var(--text);",
    ]) {
      if (!controlo.corpo.includes(pedaco)) p.push("controlo do .field sem " + pedaco);
    }
  }

  const label = achaRegra(".field-label");
  if (!label || !/font-size:\s*var\(--text-14\);/.test(label.corpo) || !/font-weight:\s*700;/.test(label.corpo) || !/color:\s*var\(--text-secondary\);/.test(label.corpo)) {
    p.push(".field-label sem 14px/700/texto secundario");
  }

  const ajudaErro = regras.find((r) => r.sel === ".field-help, .field-error" || r.sel === ".field-error, .field-help");
  if (!ajudaErro || !/font-size:\s*var\(--text-12\);/.test(ajudaErro.corpo)) {
    p.push(".field-help/.field-error sem 12px");
  }
  const ajuda = achaRegra(".field-help");
  if (!ajuda || !/color:\s*var\(--text-secondary\);/.test(ajuda.corpo)) {
    p.push(".field-help sem texto secundario");
  }
  const erro = achaRegra(".field-error");
  if (!erro || !/color:\s*var\(--danger-text\);/.test(erro.corpo)) {
    p.push(".field-error sem --danger-text");
  }

  const erroBorda = achaRegra(".field-com-erro input, .field-com-erro select, .field-com-erro textarea");
  if (!erroBorda || !/border-color:\s*var\(--danger\);/.test(erroBorda.corpo)) {
    p.push(".field-com-erro sem borda --danger");
  }

  const foco = achaRegra(".field input:focus, .field select:focus, .field textarea:focus");
  if (!foco || !/border-color:\s*var\(--accent\);/.test(foco.corpo)) {
    p.push("foco do .field sem borda --accent");
  }

  for (const modificador of [".field-com-acao", ".field-inline", ".field-oculta .field-label"]) {
    if (!achaRegra(modificador)) p.push(modificador + " em falta");
  }

  for (const antiga of ANTIGAS) {
    const aparece = regras.some((r) => r.sel === antiga || r.sel.startsWith(antiga + " ") || r.sel.startsWith(antiga + ":"));
    if (aparece) p.push("estilo antigo ainda no CSS: " + antiga);
  }

  const regraField = regras.filter((r) => /^\.field\b/.test(r.sel));
  if (regraField.some((r) => /outline:\s*(none|0)\b/.test(r.corpo))) {
    p.push("o .field desliga o outline");
  }
  const raiosField = regraField.flatMap((r) =>
    [...r.corpo.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1].trim())
  );
  if (raiosField.some((v) => !v.startsWith("var("))) {
    p.push("raio cru dentro do .field");
  }
  return p;
}

function problemasComponente(fonte) {
  const p = [];
  for (const pedaco of [
    "export default function Field",
    "useId",
    "cloneElement",
    'aria-describedby',
    'aria-invalid',
    'role="alert"',
    'className="field-label"',
    'className="field-help"',
    'className="field-error"',
    'field-com-erro',
    "label",
    "help",
    "error",
  ]) {
    if (!fonte.includes(pedaco)) p.push("Field.jsx sem " + pedaco);
  }
  if (!/extra\["aria-invalid"\]\s*=\s*true/.test(fonte)) {
    p.push("Field.jsx nao marca aria-invalid quando ha erro");
  }
  if (!/if\s*\(\s*error\s*\)/.test(fonte)) {
    p.push("Field.jsx sem condicao de erro");
  }
  return p;
}

function problemasFormularios(overrides = {}) {
  const p = [];
  const fonteDe = (ficheiro) => overrides[ficheiro] ?? ler(ficheiro);
  for (const ficheiro of CONSUMIDORES) {
    const fonte = fonteDe(ficheiro);
    if (!/import Field from /.test(fonte)) p.push(ficheiro + " nao importa Field");
    if (!/<Field\b/.test(fonte)) p.push(ficheiro + " nao usa <Field");
  }
  for (const ficheiro of CONSUMIDORES) {
    const fonte = fonteDe(ficheiro);
    for (const classe of CLASSES_ANTIGAS_JSX) {
      if (new RegExp("className=[\"'][^\"']*\\b" + classe + "\\b").test(fonte)) {
        p.push(ficheiro + " ainda usa a classe " + classe);
      }
    }
  }
  return p;
}

function problemasStyleguide(jsx, cssGuia) {
  const p = [];
  if (/issue: t\("Campos sem componente"\)/.test(jsx)) p.push("auditoria ainda lista Campos sem componente");
  if (/Sem componente de campo/.test(jsx)) p.push("O que falta ainda pede componente de campo");
  if (!/Um só campo \(`\.field`\) com label, ajuda e erro/.test(jsx)) {
    p.push("O que esta bem nao fala do .field unico");
  }
  if (/depois criar o componente de campo/.test(jsx)) {
    p.push("proximo passo ainda pede o componente de campo");
  }
  if (!/field:\s*"--radius-sm · 6px"/.test(jsx)) p.push("RAIOS.field fora do token --radius-sm");
  if (!/\.sg-form-card \.field\b/.test(cssGuia)) p.push("demonstracao do .field sem margem no guia");
  if (/\.sg-radius-field\s*\{[^}]*border-radius:\s*4px/.test(cssGuia)) {
    p.push(".sg-radius-field ainda com 4px");
  }
  if (!/11 053 linhas/.test(jsx)) p.push("contagem de linhas do guia desactualizada");
  return p;
}

console.log("");
console.log("  1) CSS do campo unico e fim das classes antigas");
{
  const p = problemasCss(css);
  ok("problemas no CSS do .field: nenhum", p.length === 0, p.join(", "));
  ok(
    "os controlos do .field usam raio, superficie, borda, padding e texto dos tokens",
    /\.field input,[\s\S]*?border-radius: var\(--radius-sm\);[\s\S]*?background: var\(--bg-surface\);[\s\S]*?border: 1px solid rgb\(var\(--overlay\) \/ var\(--alpha-14\)\);/.test(
      semComentarios(css)
    )
  );
  ok(
    "o erro usa --danger e --danger-text",
    /\.field-com-erro[\s\S]*?border-color: var\(--danger\);/.test(semComentarios(css)) &&
      /\.field-error \{\s*color: var\(--danger-text\);/.test(semComentarios(css))
  );
  ok(
    "o foco acende a borda com --accent e nao desliga o anel",
    /\.field input:focus,[\s\S]*?border-color: var\(--accent\);/.test(semComentarios(css))
  );
  ok(
    "nenhuma classe antiga de campo fica no CSS",
    ANTIGAS.every((a) => !problemasCss(css).some((x) => x.includes(a)))
  );
}

console.log("");
console.log("  2) Field.jsx liga label, ajuda, erro e acessibilidade");
{
  const p = problemasComponente(fieldSrc);
  ok("problemas no Field.jsx: nenhum", p.length === 0, p.join(", "));
  ok("Field.jsx e' um so' componente exportado", /export default function Field/.test(fieldSrc));
}

console.log("");
console.log("  3) A renderizacao real do Field");
{
  const req = createRequire(path.join(RAIZ, "web", "package.json"));
  const { build } = req("esbuild");
  const dir = mkdtempSync(path.join(tmpdir(), "meida-campo-"));
  process.once("exit", () => {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
    } catch {
      /* ja foi */
    }
  });
  const entrada = path.join(dir, "entrada.mjs");
  const saida = path.join(dir, "saida.cjs");
  writeFileSync(
    entrada,
    `import Field from ${JSON.stringify(path.join(RAIZ, "web/src/components/Field.jsx"))};
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
export function render(tag, childProps, fieldProps) {
  return renderToStaticMarkup(h(Field, fieldProps, h(tag, childProps)));
}
`
  );
  await build({
    entryPoints: [entrada],
    bundle: true,
    outfile: saida,
    format: "cjs",
    platform: "node",
    jsx: "automatic",
    logLevel: "error",
    absWorkingDir: path.join(RAIZ, "web"),
    nodePaths: [path.join(RAIZ, "web", "node_modules")],
  });
  const { render } = req(saida);

  const html = render("textarea", { id: "bio" }, { label: "Bio", help: "Ajuda", error: "Erro" });
  ok("renderiza o wrapper com erro", /class="field field-com-erro"/.test(html));
  ok("o label aponta para o controlo", /<label class="field-label" for="bio">Bio<\/label>/.test(html));
  ok("o controlo mantem o id e liga ajuda e erro", /<textarea id="bio" aria-describedby="bio-ajuda bio-erro" aria-invalid="true"><\/textarea>/.test(html));
  ok("a ajuda e' um paragrafo ligado pelo id", /<p class="field-help" id="bio-ajuda">Ajuda<\/p>/.test(html));
  ok("o erro e' um alerta ligado pelo id", /<p class="field-error" id="bio-erro" role="alert">Erro<\/p>/.test(html));

  const semErro = render("input", { type: "text" }, { label: "Nome", help: "Como queres aparecer" });
  const idInput = /<input[^>]* id="([^"]+)"/.exec(semErro)?.[1];
  ok("sem id no filho, o Field gera um e o label aponta para ele", Boolean(idInput) && semErro.includes(`<label class="field-label" for="${idInput}">Nome</label>`));
  ok("sem erro nao ha aria-invalid nem borda de erro", !/aria-invalid/.test(semErro) && !/field-com-erro/.test(semErro) && !/field-error/.test(semErro));
  ok("a ajuda liga-se ao id gerado", semErro.includes(`aria-describedby="${idInput}-ajuda"`) && semErro.includes(`id="${idInput}-ajuda"`));

  const comExtra = render("input", { id: "codigo", "aria-describedby": "extra" }, { label: "Codigo", error: "Obrigatorio" });
  ok("um aria-describedby do filho e' preservado e somado ao erro", /aria-describedby="extra codigo-erro"/.test(comExtra));
  ok("o erro marca aria-invalid", /aria-invalid="true"/.test(comExtra));

  const select = render("select", {}, { label: "Estado" });
  ok("um select tambem recebe id e label", /<label class="field-label" for="([^"]+)">Estado<\/label>/.test(select) && select.includes("<select"));
  const oculto = render("input", {}, { label: "Pesquisar", className: "field-oculta" });
  ok("o modificador field-oculta esconde o label so' para o ecra", /class="field field-oculta"/.test(oculto) && oculto.includes('class="field-label"'));
  const comLabelVazio = render("input", {}, { label: "", help: "So ajuda" });
  ok("label vazio nao desenha <label>", !/<label/.test(comLabelVazio) && comLabelVazio.includes("So ajuda"));
}

console.log("");
console.log("  4) Os formularios usam o Field e o guia esta actualizado");
{
  const p = problemasFormularios();
  ok("problemas nos formularios: nenhum", p.length === 0, p.join(", "));
  ok(
    "Login, Definicoes, Watch Party, Biblioteca, Diario, Comparador, Comentarios e Onboarding usam <Field",
    CONSUMIDORES.length >= 14 && CONSUMIDORES.every((f) => /<Field\b/.test(ler(f)))
  );
  const ps = problemasStyleguide(styleguide, styleguideCss);
  ok("problemas no guia: nenhum", ps.length === 0, ps.join(", "));
  ok("o guia tem uma demonstracao real de .field", /<Field label=\{t\("Utilizador"\)\}/.test(styleguide) && /<Field label=\{t\("Palavra-passe"\)\} error=/.test(styleguide));
  ok("o guia ja' nao tem a linha de campos sem componente", !/Campos sem componente/.test(styleguide));
}

console.log("");
console.log("  5) O teste apanha regressoes (mutacoes)");
{
  const mutCss = css.replace(
    /(\.field-com-erro input,\n\.field-com-erro select,\n\.field-com-erro textarea \{[^}]*?border-color: )var\(--danger\);/,
    "$1#ff0000;"
  );
  ok(
    "trocar a borda do erro por um hex cru e' apanhado",
    mutCss !== css && problemasCss(mutCss).some((x) => x.includes(".field-com-erro"))
  );
  const mutRaio = css.replace(
    /(\.field input,[\s\S]*?border-radius: )var\(--radius-sm\);/,
    "$14px;"
  );
  ok(
    "tirar o raio do token ao .field e' apanhado",
    mutRaio !== css && problemasCss(mutRaio).some((x) => x.includes("border-radius: var(--radius-sm)"))
  );
  const mutField = fieldSrc.replace('extra["aria-invalid"] = true', 'extra["aria-invalid"] = false');
  ok(
    "deixar de marcar aria-invalid no erro e' apanhado",
    mutField !== fieldSrc && problemasComponente(mutField).length > 0
  );
  const mutLogin = ler("web/src/pages/Login.jsx").replace(/<Field\b/g, "<label").replace(/<\/Field>/g, "</label>");
  ok(
    "trocar o Field do Login por um label cru e' apanhado",
    problemasFormularios({ "web/src/pages/Login.jsx": mutLogin }).some((x) => x.includes("Login.jsx"))
  );
  const mutGuia = styleguide.replace("O que falta", 'issue: t("Campos sem componente")');
  ok(
    "voltar a listar campos sem componente no guia e' apanhado",
    problemasStyleguide(mutGuia, styleguideCss).some((x) => x.includes("Campos sem componente"))
  );
}

console.log("");
console.log("  " + n + " ok, " + mau + " falha(s)");
process.exit(mau ? 1 : 0);
