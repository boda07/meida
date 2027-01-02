// Faixa de numeros do perfil: tokens do sistema visual, seguidores e a seguir
// como numeros clicaveis que abrem a lista num modal.
//
// O teste le o UserProfile.jsx, o styles.css e o dicionario e confirma:
//  - a faixa e' um <dl> sempre desenhado, com seguidores e a seguir no fim;
//  - os dois tem um botao que chama openPeople (api.userFollowers/userFollowing)
//    e nao switchTab; o modal mostra a lista e fecha com Esc;
//  - o CSS usa os tokens (--accent-text, --line, --text-11, --space-*) e o
//    rotulo em maiusculas com linha vertical de 1px;
//  - as chaves novas existem em PT e EN.
// Duas mutacoes provam que o teste apanha a regressao.
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (...partes) => fs.readFileSync(path.join(RAIZ, ...partes), "utf8");
const jsx = ler("web/src/pages/UserProfile.jsx");
const css = lerEstilos().replace(/\/\*[\s\S]*?\*\//g, "");
const { DICIONARIO } = await import(
  "file://" + path.join(RAIZ, "web/src/i18n/traducoes.js").replace(/\\/g, "/")
);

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

function bloco(texto, seletor) {
  const m = texto.match(new RegExp(seletor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\{([\\s\\S]*?)\\n\\}"));
  return m ? m[1] : "";
}

function problemasNoCss(texto) {
  const p = [];
  const stat = bloco(texto, ".profile-stat");
  if (!/border-left:\s*1px solid var\(--line\);/.test(stat)) p.push("linha vertical sem --line");
  if (!/padding:\s*0 var\(--space-5\);/.test(stat)) p.push("espaco sem token");
  const dt = bloco(texto, ".profile-stat dt");
  if (!/text-transform:\s*uppercase;/.test(dt)) p.push("rotulo sem maiusculas");
  if (!/font-size:\s*var\(--text-11\);/.test(dt)) p.push("rotulo sem --text-11");
  const dd = bloco(texto, ".profile-stat dd");
  if (!/color:\s*var\(--accent-text\);/.test(dd)) p.push("numero sem --accent-text");
  if (!/\.profile-stat:first-child \{[\s\S]*?border-left:\s*none;/.test(texto)) {
    p.push("primeiro numero ainda com linha");
  }
  const botao = bloco(texto, ".profile-connections button");
  if (!/min-height:\s*36px;/.test(botao)) p.push("alvo demasiado pequeno");
  if (!/\.profile-connections button:hover \{ text-decoration: underline;/.test(texto)) {
    p.push("sem sublinhado no hover");
  }
  if (/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,/.test(texto)) p.push("branco cru");
  return p;
}

function problemasNoJsx(texto) {
  const p = [];
  if (!/<dl className="profile-stats">/.test(texto)) p.push("sem faixa dl");
  if (!/onClick=\{\(\) => openPeople\("followers"\)\}/.test(texto)) p.push("seguidores nao abre modal");
  if (!/onClick=\{\(\) => openPeople\("following"\)\}/.test(texto)) p.push("a seguir nao abre modal");
  if (!/const fn = tipo === "followers" \? api\.userFollowers : api\.userFollowing;/.test(texto)) {
    p.push("nao usa a API das listas");
  }
  if (!/role="dialog"/.test(texto) || !/pessoas-modal-titulo/.test(texto)) p.push("modal sem dialogo");
  if (!/useTeclaEsc\(\(\) => setPeopleModal\(null\), \{ active: Boolean\(peopleModal\) \}\)/.test(texto)) {
    p.push("modal nao fecha com Esc");
  }
  if (/profile-social-link/.test(texto)) p.push("links antigos no cabecalho");
  if (!/<strong>\{profile\.followers\}<\/strong> \{profile\.followers === 1 \? t\("Seguidor"\) : t\("Seguidores"\)\}/.test(texto)) p.push("rotulo seguidores");
  if (/<dl className="profile-stats">(?:(?!<\/dl>)[^])*<button/.test(texto)) p.push("botão dentro da lista de estatísticas");
  return p;
}

console.log("");
console.log("  1) O perfil desenha a faixa e abre a lista num modal");
{
  const p = problemasNoJsx(jsx);
  ok_("problemas no JSX da faixa: nenhum", p.length === 0, p.join(", "));
  ok_(
    "seguidores e a seguir tem numero, botao e nome acessivel",
    /<strong>\{profile\.following\}<\/strong> \{t\("A seguir"\)\}/.test(jsx) &&
      /className="profile-connections"/.test(jsx) &&
      /openPeople\("followers"\)/.test(jsx) && /openPeople\("following"\)/.test(jsx)
  );
  ok_(
    "o modal mostra a lista com avatar e link para o perfil",
    /modalPeople\.map\(\(p\) =>/.test(jsx) &&
      /className="people-link"/.test(jsx) &&
      /to=\{`\/u\/\$\{encodeURIComponent\(p\.username\)\}`\}/.test(jsx) &&
      /t\("Ninguém por aqui\."\)/.test(jsx) &&
      /t\("A carregar\.\.\."\)/.test(jsx)
  );
  ok_(
    "os controlos sociais aparecem mesmo sem biblioteca",
    /className="profile-connections"[^]*?<\/header>\s*\{stats && temDados && \(\s*<dl className="profile-stats">/.test(jsx)
  );
}

console.log("");
console.log("  2) O CSS da faixa usa os tokens existentes");
{
  const p = problemasNoCss(css);
  ok_("problemas no CSS da faixa: nenhum", p.length === 0, p.join(", "));
  ok_(
    "o numero grande usa `--accent-text` e o rotulo `--text-11` em maiusculas",
    /\.profile-stat dd \{[\s\S]*?color:\s*var\(--accent-text\);/.test(css) &&
      /\.profile-stat dt \{[\s\S]*?text-transform:\s*uppercase;/.test(css)
  );
  ok_(
    "a linha vertical e o espaco usam `--line` e `--space-5`",
    /\.profile-stat \{[\s\S]*?border-left:\s*1px solid var\(--line\);/.test(css) &&
      /\.profile-stat \{[\s\S]*?padding:\s*0 var\(--space-5\);/.test(css)
  );
}

console.log("");
console.log("  3) O dicionario tem as chaves novas em PT e EN");
{
  const chaves = ["Seguidores", "A seguir", "Ver seguidores", "Ver a seguir"];
  const faltamPt = chaves.filter((k) => !(k in DICIONARIO.pt));
  const faltamEn = chaves.filter((k) => !(k in DICIONARIO.en));
  const iguais = chaves.filter((k) => DICIONARIO.en[k] === k);
  ok_("as quatro chaves existem em PT", faltamPt.length === 0, faltamPt.join(", "));
  ok_("as quatro chaves existem em EN", faltamEn.length === 0, faltamEn.join(", "));
  ok_("o EN traduz as chaves novas", iguais.length === 0, iguais.join(", "));
}

console.log("");
console.log("  4) O teste ainda apanha a regressao (mutacao)");
{
  const mutCss = css.replace(
    /(\.profile-stat dd \{[\s\S]*?)color:\s*var\(--accent-text\);/, 
    "$1color: var(--text);"
  );
  ok_(
    "trocar o acento por `--text` e' apanhado",
    mutCss !== css && problemasNoCss(mutCss).includes("numero sem --accent-text")
  );
  const mutJsx = jsx.replace(
    'onClick={() => openPeople("followers")}',
    'onClick={() => switchTab("followers")}'
  );
  ok_(
    "voltar a abrir a aba em vez do modal e' apanhado",
    mutJsx !== jsx && problemasNoJsx(mutJsx).includes("seguidores nao abre modal")
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
