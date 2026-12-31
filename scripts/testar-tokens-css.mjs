// Tokens visuais do CSS: superficies, tracos, raios e cores de estado.
//
// A ideia era substituir os valores crus por referencias sem mudar o aspeto.
// Um `border-radius: 6px` novo, ou um `rgb(var(--overlay) / var(--alpha-10))`
// fora do `:root`, volta a prender o aspeto a numeros repetidos e a obrigar a
// procurar todos os sitios para mudar uma cor ou um raio.
//
// O teste le o CSS sem comentarios (um comentario nao e' CSS), confirma os
// tokens no `:root`, a sua utilizacao no corpo e que nenhum valor substituido
// reapareceu. Tambem muta o corpo de proposito para provar que ainda apanha a
// regressao.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const cssBruto = fs.readFileSync(path.join(RAIZ, "web/src/styles.css"), "utf8");
const css = cssBruto.replace(/\/\*[\s\S]*?\*\//g, "");
const mRoot = css.match(/:root\s*\{([\s\S]*?)\n\}/);
const root = mRoot ? mRoot[1] : "";
const corpo = mRoot ? css.slice(mRoot.index + mRoot[0].length) : css;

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

const contar = (txt, re) => (txt.match(re) || []).length;
const valor = (nome) => {
  const m = root.match(new RegExp(`--${nome}:\\s*([^;]+);`));
  return m ? m[1].trim() : null;
};

function problemas(corpoCss) {
  const p = [];
  if (/border-radius:\s*6px\b/.test(corpoCss)) p.push("border-radius: 6px");
  if (/rgb\(var\(--overlay\)\s*\/\s*var\(--alpha-10\)\)/.test(corpoCss)) {
    p.push("branco alpha-10 cru");
  }
  if (/rgb\(var\(--overlay\)\s*\/\s*var\(--alpha-06\)\)/.test(corpoCss)) {
    p.push("branco alpha-06 cru");
  }
  if (/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,/.test(corpoCss)) p.push("rgba branco cru");
  if (/(?<![\w-])#[0-9a-fA-F]{3,8}\b/.test(corpoCss)) p.push("hex cru");
  if (/rgba\(\s*29\s*,\s*185\s*,\s*84\s*,/.test(corpoCss)) p.push("verde de sucesso cru");
  if (/rgba\(\s*255\s*,\s*107\s*,\s*107\s*,/.test(corpoCss)) p.push("vermelho de perigo cru");
  return p;
}

console.log("");
console.log("  1) O `:root` declara os tokens com os valores exatos");
{
  ok_(
    "`--line` usa overlay alpha-10",
    valor("line") === "rgb(var(--overlay) / var(--alpha-10))",
    String(valor("line"))
  );
  ok_(
    "`--line-soft` usa overlay alpha-06",
    valor("line-soft") === "rgb(var(--overlay) / var(--alpha-06))",
    String(valor("line-soft"))
  );
  ok_("`--alpha-10` e' 0.1", valor("alpha-10") === "0.1", String(valor("alpha-10")));
  ok_("`--alpha-06` e' 0.06", valor("alpha-06") === "0.06", String(valor("alpha-06")));
  ok_("`--bg-surface3` e' #1b1b22", (valor("bg-surface3") || "").toLowerCase() === "#1b1b22");
  ok_("`--radius-sm` e' 6px", valor("radius-sm") === "6px", String(valor("radius-sm")));
  ok_("`--danger` e' #ff6b6b", (valor("danger") || "").toLowerCase() === "#ff6b6b");
  ok_("`--success` e' #1db954", (valor("success") || "").toLowerCase() === "#1db954");
  ok_("`--warning` e' #f5a623", (valor("warning") || "").toLowerCase() === "#f5a623");
}

console.log("");
console.log("  2) O corpo do CSS usa os tokens e nao os valores crus");
{
  const usosLine = contar(corpo, /var\(--line\)/g);
  const usosSoft = contar(corpo, /var\(--line-soft\)/g);
  const usosRaio = contar(corpo, /var\(--radius-sm\)/g);
  ok_("`var(--line)` e' usado (>= 20)", usosLine >= 20, usosLine + " usos");
  ok_("`var(--line-soft)` e' usado (>= 25)", usosSoft >= 25, usosSoft + " usos");
  ok_("`var(--radius-sm)` e' usado (>= 14)", usosRaio >= 14, usosRaio + " usos");
  ok_(
    "`--bg-surface3` e' usado",
    contar(corpo, /var\(--bg-surface3\)/g) >= 1,
    contar(corpo, /var\(--bg-surface3\)/g) + " usos"
  );
  for (const nome of ["danger", "success", "warning"]) {
    const n = contar(corpo, new RegExp(`var\\(--${nome}\\)`, "g"));
    ok_(`\`--${nome}\` e' usado`, n >= 1, n + " usos");
  }
  ok_(
    "o sucesso translucido usa `--success`",
    /color-mix\(in srgb, var\(--success\) 16%, transparent\)/.test(corpo)
  );
  ok_(
    "o perigo translucido usa `--danger`",
    [12, 14, 40].every((p) =>
      new RegExp(`color-mix\\(in srgb, var\\(--danger\\) ${p}%, transparent\\)`).test(corpo)
    )
  );
  ok_("o gosto translucido usa `--like`", /color-mix\(in srgb, var\(--like\) 35%, transparent\)/.test(corpo));
  const listaLimpa = problemas(corpo);
  ok_("nao ha valores crus substituidos fora do `:root`", listaLimpa.length === 0, listaLimpa.join(", "));
  ok_("0 brancos `rgba(255, 255, 255, …)` fora do `:root`", !/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,/.test(corpo));
  ok_("0 hex de cor fora do `:root`", !/(?<![\w-])#[0-9a-fA-F]{3,8}\b/.test(corpo));
}

console.log("");
console.log("  3) O teste ainda apanha a regressao (mutacao)");
{
  const mutRaio = corpo.replace("border-radius: var(--radius-sm);", "border-radius: 6px;");
  ok_(
    "um `border-radius: 6px` novo e' apanhado",
    mutRaio !== corpo && problemas(mutRaio).includes("border-radius: 6px")
  );
  const mutLinha = corpo.replace("var(--line-soft)", "rgb(var(--overlay) / var(--alpha-06))");
  ok_(
    "um branco alpha-06 novo e' apanhado",
    mutLinha !== corpo && problemas(mutLinha).includes("branco alpha-06 cru")
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
