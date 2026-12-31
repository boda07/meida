// Anel de foco unico: o mesmo contorno em todos os controlos.
//
// Antes, os campos (`.set-input`, `.wp-input`, etc.) desligavam o `outline` e
// so' mudavam a borda; quem navega pelo teclado perdia o sitio. Agora o anel
// vive num token (`--focus-ring`) e numa so' regra global `:focus-visible`; os
// campos (o `.field` unico e os restantes controlos) nao o desligam. A pesquisa
// e' a unica excecao: o anel e' desenhado pela pilula, com offset negativo.
// Duas mutacoes provam que o teste apanha a regressao.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (...partes) => fs.readFileSync(path.join(RAIZ, ...partes), "utf8");
const cssBruto = ler("web/src/styles.css");
const styleguide = ler("web/src/pages/Styleguide.jsx");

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

const CAMPOS = [
  ".field",
  ".comment-at input",
  ".users-search",
  ".paleta-topo input",
];

function problemas(texto) {
  const p = [];
  const limpo = texto.replace(/\/\*[\s\S]*?\*\//g, "");
  const regras = [...limpo.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    sel: m[1].trim().replace(/\s+/g, " "),
    corpo: m[2],
  }));

  if (!/--focus-ring:\s*2px solid var\(--accent\);/.test(limpo)) {
    p.push("token --focus-ring em falta");
  }

  const valores = [...limpo.matchAll(/outline:\s*([^;]+);/g)].map((m) => m[1].trim());
  const maus = valores.filter((v) => v !== "var(--focus-ring)" && v !== "none");
  if (maus.length) p.push("valor de outline fora do token: " + maus.join(" | "));

  const escondem = regras
    .filter((r) => /outline:\s*(none|0)\s*;/.test(r.corpo))
    .map((r) => r.sel);
  if (escondem.length !== 1 || escondem[0] !== ".search input") {
    p.push("controlo esconde o outline: " + escondem.join(" | "));
  }

  const global = regras.find((r) => r.sel === ":focus-visible");
  if (
    !global ||
    !/outline:\s*var\(--focus-ring\);/.test(global.corpo) ||
    !/outline-offset:\s*2px;/.test(global.corpo)
  ) {
    p.push("regra global :focus-visible sem o anel");
  }
  if (global && /border-radius:/.test(global.corpo)) {
    p.push(":focus-visible muda o raio da caixa");
  }

  const pilula = regras.find((r) => r.sel === ".search:focus-within");
  if (
    !pilula ||
    !/outline:\s*var\(--focus-ring\);/.test(pilula.corpo) ||
    !/outline-offset:\s*-2px;/.test(pilula.corpo)
  ) {
    p.push("pesquisa sem o anel na pilula");
  }

  for (const campo of CAMPOS) {
    const rules = regras.filter((r) => r.sel === campo || r.sel === campo + ":focus");
    if (rules.some((r) => /outline:\s*(none|0)\b/.test(r.corpo))) {
      p.push("campo esconde o outline: " + campo);
    }
  }
  return p;
}

console.log("");
console.log("  1) Um so' anel de foco, no token e na regra global");
{
  const p = problemas(cssBruto);
  ok_("problemas no anel de foco: nenhum", p.length === 0, p.join(", "));
  ok_(
    "o `:root` define `--focus-ring` como 2px no acento",
    /--focus-ring:\s*2px solid var\(--accent\);/.test(cssBruto)
  );
  ok_(
    "a regra global `:focus-visible` usa o token e nao muda o raio da caixa",
    /:focus-visible \{\s*outline: var\(--focus-ring\);\s*outline-offset: 2px;\s*\}/.test(
      cssBruto.replace(/\/\*[\s\S]*?\*\//g, "")
    )
  );
  ok_(
    "todos os `outline` do CSS usam o token (ou `none` na pesquisa)",
    [...cssBruto.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/outline:\s*([^;]+);/g)]
      .map((m) => m[1].trim())
      .every((v) => v === "var(--focus-ring)" || v === "none")
  );
  ok_(
    "so' o input da pesquisa esconde o outline (a pilula desenha o anel)",
    [...cssBruto.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((m) => /outline:\s*(none|0)\s*;/.test(m[2]))
      .map((m) => m[1].trim().replace(/\s+/g, " "))
      .join(" | ") === ".search input"
  );
  ok_(
    "os campos (`.field`, textareas, comentarios, pesquisa de pessoas) nao desligam o anel",
    CAMPOS.every((campo) => {
      const corpo = [...cssBruto.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((m) => {
          const sel = m[1].trim().replace(/\s+/g, " ");
          return sel === campo || sel === campo + ":focus";
        })
        .map((m) => m[2])
        .join("\n");
      return !/outline:\s*(none|0)\b/.test(corpo);
    })
  );
  ok_(
    "a pilula da pesquisa usa o mesmo anel, por dentro",
    /\.search:focus-within \{\s*outline: var\(--focus-ring\);\s*outline-offset: -2px;\s*\}/.test(
      cssBruto.replace(/\/\*[\s\S]*?\*\//g, "")
    )
  );
}

console.log("");
console.log("  2) O guia de estilo deixa de listar o foco como pendente");
{
  ok_(
    "o guia mostra 86 tokens e 11 053 linhas",
    /<strong>86<\/strong>/.test(styleguide) && /11 053 linhas/.test(styleguide)
  );
  ok_(
    "a auditoria ja' nao tem a linha \"Foco inconsistente\"",
    !/issue: t\("Foco inconsistente"\)/.test(styleguide)
  );
  ok_(
    "o guia passa a dizer que ha' um so' anel de foco",
    /Um só anel de foco \(`--focus-ring`\) em todos os controlos/.test(styleguide)
  );
  ok_(
    "o proximo passo ja' nao pede o anel de foco",
    !/o padding dos botões e o anel de foco/.test(styleguide) &&
      /Reduzir os raios ad hoc com os tokens/.test(styleguide)
  );
}

console.log("");
console.log("  3) O teste ainda apanha a regressao (mutacao)");
{
  const mutCampo = cssBruto.replace(
    /(\.field \{[^}]*?)(\n\})/,
    "$1\n  outline: none;$2"
  );
  ok_(
    "voltar a pôr `outline: none` no `.field` e' apanhado",
    mutCampo !== cssBruto &&
      problemas(mutCampo).some((x) => x.includes("controlo esconde o outline") || x.includes("campo esconde o outline"))
  );
  const mutToken = cssBruto.replace(
    "outline: var(--focus-ring);",
    "outline: 2px solid var(--accent);"
  );
  ok_(
    "um `outline` cru fora do token e' apanhado",
    mutToken !== cssBruto &&
      problemas(mutToken).some((x) => x.includes("valor de outline fora do token"))
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
