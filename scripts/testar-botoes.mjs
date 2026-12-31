// Botoes: uma so' altura (`--btn-h`), um so' padding (`--btn-pad`) e os
// mesmos estados em todas as classes. As classes antigas mantem so' a cor, a
// borda e o peso que as distinguem; nao repetem medidas nem estados proprios.
// O teste e' estatico e as mutacoes confirmam que apanha regressoes.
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

const css = ler("web/src/styles.css");
const styleguide = ler("web/src/pages/Styleguide.jsx");
const login = ler("web/src/pages/Login.jsx");

const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const regrasDe = (texto) =>
  [...semComentarios(texto).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    sel: m[1].trim().replace(/\s+/g, " "),
    corpo: m[2],
  }));

const CLASSES = [
  ".btn",
  ".modal-btn",
  ".pick-btn",
  ".set-clear",
  ".set-choice",
  ".lib-watchlist",
  ".lib-watched",
  ".lib-estado",
  ".lib-trailer",
  ".lib-letterboxd",
  ".lib-pager-btn",
  ".scrobble-btn",
  ".cmp-btn",
  ".tf-chip",
  ".genre-chip",
  ".page-btn",
  ".mode-tabs button",
  ".icon-btn",
  ".diary-btn",
  ".lib-sort-dir",
];

const CLASSE_RE =
  /\.(?:btn|modal-btn|pick-btn|set-clear|set-choice|lib-watchlist|lib-watched|lib-estado|lib-trailer|lib-letterboxd|lib-pager-btn|scrobble-btn|cmp-btn|tf-chip|genre-chip|page-btn|icon-btn|diary-btn|lib-sort-dir)(?![\w-])|\.mode-tabs button/;

function problemasCss(texto) {
  const p = [];
  const limpo = semComentarios(texto);
  const regras = regrasDe(texto);

  if (!/--btn-h:\s*40px;/.test(limpo)) p.push("token --btn-h em falta");
  if (!/--btn-pad:\s*var\(--space-2\) var\(--space-5\);/.test(limpo)) {
    p.push("token --btn-pad em falta");
  }

  const base = regras.find(
    (r) =>
      r.corpo.includes("min-height: var(--btn-h);") &&
      r.corpo.includes("padding: var(--btn-pad);")
  );
  if (!base) {
    p.push("regra base dos botoes em falta");
  } else {
    for (const classe of CLASSES) {
      if (!base.sel.includes(classe)) p.push("base sem " + classe);
    }
    for (const pedaco of [
      "display: inline-flex;",
      "align-items: center;",
      "justify-content: center;",
      "gap: var(--space-2);",
      "min-height: var(--btn-h);",
      "padding: var(--btn-pad);",
      "border-radius: var(--radius-pill);",
      "font-size: var(--text-14);",
      "font-weight: 700;",
      "line-height: 1.2;",
      "cursor: pointer;",
      "opacity var(--dur-base) var(--ease-out),",
      "transform var(--dur-fast) var(--ease-out);",
    ]) {
      if (!base.corpo.includes(pedaco)) p.push("base sem " + pedaco);
    }
  }

  if (!/--btn-h/.test(base?.corpo || "")) p.push("base nao usa --btn-h");
  if (!/--btn-pad/.test(base?.corpo || "")) p.push("base nao usa --btn-pad");

  const ativo = regras.find(
    (r) =>
      r.sel.includes(":is(") &&
      r.sel.includes(":active:not(:disabled)") &&
      /transform:\s*translateY\(1px\);/.test(r.corpo)
  );
  if (!ativo) {
    p.push("estado :active comum em falta");
  } else {
    for (const classe of CLASSES) {
      if (!ativo.sel.includes(classe)) p.push(":active sem " + classe);
    }
  }

  const desativado = regras.find(
    (r) =>
      r.sel.includes(":is(") &&
      r.sel.includes(":disabled") &&
      /opacity:\s*0\.5;/.test(r.corpo) &&
      /cursor:\s*not-allowed;/.test(r.corpo)
  );
  if (!desativado) {
    p.push("estado :disabled comum em falta");
  } else {
    for (const classe of CLASSES) {
      if (!desativado.sel.includes(classe)) p.push(":disabled sem " + classe);
    }
  }

  const global = regras.find((r) => r.sel === ":focus-visible");
  if (
    !global ||
    !/outline:\s*var\(--focus-ring\);/.test(global.corpo) ||
    !/outline-offset:\s*2px;/.test(global.corpo)
  ) {
    p.push("anel de foco global em falta");
  }

  const icones = regras.find(
    (r) =>
      r.sel.includes(".btn.icon") &&
      r.sel.includes(".icon-btn") &&
      r.sel.includes(".diary-btn") &&
      r.sel.includes(".lib-sort-dir") &&
      /width:\s*var\(--btn-h\);/.test(r.corpo) &&
      /height:\s*var\(--btn-h\);/.test(r.corpo) &&
      /padding:\s*0;/.test(r.corpo)
  );
  if (!icones) p.push("grupo de botoes so' de icone em falta");

  const num = regras.find(
    (r) =>
      r.sel === ".page-btn" &&
      /min-width:\s*var\(--btn-h\);/.test(r.corpo) &&
      /padding:\s*0 var\(--space-2\);/.test(r.corpo)
  );
  if (!num) p.push(".page-btn sem excecao de numero com --btn-h");

  if (base && base.sel.split(",").some((s) => s.trim() === ".mode-tabs")) {
    p.push(".mode-tabs (contentor) entrou na base dos botoes");
  }
  const contentor = regras.find((r) => r.sel === ".mode-tabs");
  if (
    !contentor ||
    !/display:\s*inline-flex;/.test(contentor.corpo) ||
    !/border-radius:\s*var\(--radius-pill\);/.test(contentor.corpo)
  ) {
    p.push(".mode-tabs sem forma propria de contentor");
  }

  const auth = regras.find((r) => r.sel === '.auth-card button[type="submit"]');
  if (!auth) {
    p.push("regra do botao de login em falta");
  } else {
    for (const proibido of [/\bpadding:/, /\bborder-radius:/, /\bbackground:/, /\bfont-weight:/]) {
      if (proibido.test(auth.corpo)) p.push("botao de login repete aspeto do .btn");
    }
    if (!/width:\s*100%;/.test(auth.corpo)) p.push("botao de login sem largura total");
  }
  const authDisabled = regras.find(
    (r) => r.sel === '.auth-card button[type="submit"]:disabled'
  );
  if (!authDisabled || !/cursor:\s*wait;/.test(authDisabled.corpo)) {
    p.push("botao de login sem cursor de espera");
  }

  for (const r of regras) {
    if (!CLASSE_RE.test(r.sel) || r.sel.includes("::") || /\ssvg\b/.test(r.sel)) {
      continue;
    }
    if (r === base || r === ativo || r === desativado || r === icones) continue;

    if (/min-height:/.test(r.corpo)) {
      p.push("medida min-height propria em: " + r.sel);
    }
    if (/height:/.test(r.corpo)) {
      p.push("medida height propria em: " + r.sel);
    }
    if (/border-radius:/.test(r.corpo)) {
      p.push("raio proprio em: " + r.sel);
    }
    if (/padding:/.test(r.corpo)) {
      const compacta =
        r.sel === ".page-btn" ||
        r.sel === ".mode-tabs button" ||
        r.sel === ".anime-audio-bar .mode-tabs button";
      if (!compacta) p.push("padding proprio em: " + r.sel);
      else if (!/padding:\s*(0 var\(--space-2\)|var\(--space-2\) var\(--space-[234]\));/.test(r.corpo)) {
        p.push("padding compacto fora dos tokens em: " + r.sel);
      }
    }
    if (/:disabled(?!\))/.test(r.sel)) {
      p.push("estado :disabled proprio em: " + r.sel);
    }
    if (/opacity:/.test(r.corpo)) {
      p.push("opacity propria em: " + r.sel);
    }
    if (/:hover/.test(r.sel) && !r.sel.includes(":not(:disabled)")) {
      p.push("hover sem :not(:disabled) em: " + r.sel);
    }
    if (/outline:/.test(r.corpo) && !/outline:\s*(var\(--focus-ring\)|none);/.test(r.corpo)) {
      p.push("outline fora do token em: " + r.sel);
    }
  }

  return p;
}

function problemasGuia(jsx) {
  const p = [];
  if (/issue:\s*t\("Paddings de botão diferentes"\)/.test(jsx)) {
    p.push("auditoria ainda lista paddings de botao");
  }
  if (!/todos os botões partilham altura, padding e estados/.test(jsx)) {
    p.push("bullet dos botoes desactualizado");
  }
  if (!/Todos os botões — as classes antigas incluídas — partilham a altura \(`--btn-h`\), o padding \(`--btn-pad`\) e os estados\./.test(jsx)) {
    p.push("nota dos botoes desactualizada");
  }
  if (!/Reduzir os raios ad hoc com os tokens/.test(jsx)) {
    p.push("callout ainda pede paddings");
  }
  if (!/<strong>86<\/strong>/.test(jsx) || !/11 521 linhas/.test(jsx)) {
    p.push("contagens do guia desactualizadas");
  }
  for (const demo of [".btn", ".btn.ghost", ".btn.danger", ".btn.icon", ".modal-btn", ".pick-btn", ".set-clear.danger", ".tf-chip.active", ".mode-tabs"]) {
    if (!jsx.includes(`code="${demo}"`)) p.push("demo em falta: " + demo);
  }
  return p;
}

function problemasLogin(jsx) {
  const p = [];
  if (!/<button type="submit" className="btn" disabled=\{busy\}>/.test(jsx)) {
    p.push("botao de login nao usa .btn");
  }
  return p;
}

console.log("");
console.log("  1) Tokens, base e estados comuns");
{
  const p = problemasCss(css);
  ok("problemas nos botoes: nenhum", p.length === 0, p.join(", "));
  ok("o :root define --btn-h: 40px", /--btn-h:\s*40px;/.test(semComentarios(css)));
  ok(
    "o :root define --btn-pad: var(--space-2) var(--space-5)",
    /--btn-pad:\s*var\(--space-2\) var\(--space-5\);/.test(semComentarios(css))
  );
  ok(
    "a base usa os dois tokens e a pilula",
    /min-height: var\(--btn-h\);\s*padding: var\(--btn-pad\);/.test(semComentarios(css))
  );
  ok(
    "as classes antigas entram na base e nao repetem medidas",
    (semComentarios(css).match(/padding:\s*var\(--btn-pad\);/g) || []).length === 1 &&
      (semComentarios(css).match(/min-height:\s*var\(--btn-h\);/g) || []).length === 1
  );
  ok("o contentor .mode-tabs fica fora da base", problemasCss(css).length === 0);
  ok("o botao de login usa .btn", problemasLogin(login).length === 0, problemasLogin(login).join(", "));
  ok("o botao de login nao repete padding nem raio", problemasCss(css).length === 0);
}

console.log("");
console.log("  2) O guia de estilo deixa de listar os paddings como pendentes");
{
  const p = problemasGuia(styleguide);
  ok("problemas no guia: nenhum", p.length === 0, p.join(", "));
  ok(
    "o guia mostra 86 tokens e 11 521 linhas",
    /<strong>86<\/strong>/.test(styleguide) && /11 521 linhas/.test(styleguide)
  );
  ok(
    "o guia diz que todos os botoes partilham altura, padding e estados",
    /todos os botões partilham altura, padding e estados/.test(styleguide)
  );
  ok(
    "o proximo passo e' so' reduzir os raios ad hoc",
    /Reduzir os raios ad hoc com os tokens/.test(styleguide) &&
      !/Unificar os raios e o padding dos botões/.test(styleguide)
  );
}

console.log("");
console.log("  3) O teste ainda apanha a regressao (mutacao)");
{
  const mutToken = css.replace("--btn-h: 40px;", "--btn-h: 36px;");
  ok(
    "mudar --btn-h e' apanhado",
    problemasCss(mutToken).some((x) => x.includes("--btn-h"))
  );
  const mutBase = css.replace(
    "min-height: var(--btn-h);\n  padding: var(--btn-pad);",
    "min-height: 36px;\n  padding: var(--space-3) var(--space-5);"
  );
  ok(
    "tirar a altura/padding da base e' apanhado",
    problemasCss(mutBase).some((x) => x.includes("regra base"))
  );
  const mutPadding = css.replace(
    ".modal-btn {\n  background: var(--text);",
    ".modal-btn {\n  padding: var(--space-3) var(--space-5);\n  background: var(--text);"
  );
  ok(
    "voltar a dar padding proprio ao .modal-btn e' apanhado",
    problemasCss(mutPadding).some((x) => x.includes("padding proprio"))
  );
  const mutDisabled = css + "\n.scrobble-btn:disabled { opacity: 0.6; cursor: default; }\n";
  ok(
    "voltar a dar estado desativado proprio e' apanhado",
    problemasCss(mutDisabled).some((x) => x.includes(":disabled proprio"))
  );
  const mutGuia = styleguide.replace(
    "todos os botões partilham altura, padding e estados",
    "as classes antigas já partilham a forma"
  );
  ok(
    "voltar a dizer que falta unificar o padding e' apanhado",
    problemasGuia(mutGuia).some((x) => x.includes("bullet"))
  );
}

console.log("");
if (mau) {
  console.log(`FALHOU: ${mau} falha(s), ${n} OK`);
  process.exit(1);
}
console.log(`OK: ${n} verificacoes`);
