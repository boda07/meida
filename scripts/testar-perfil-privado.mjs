// Estatisticas do perfil: o publico e o privado separados.
//
// O usuario do perfil ve os numeros da biblioteca e as estatisticas publicas
// (generos, tipos, notas, melhores notas), mas o grafico de meses e a
// distribuicao por estado sao so' de quem e' dono. O teste le o UserProfile, o
// ProfileStats e o dicionario e confirma essa fronteira; duas mutacoes provam
// que o teste apanha a regressao.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (...partes) => fs.readFileSync(path.join(RAIZ, ...partes), "utf8");
const perfil = ler("web/src/pages/UserProfile.jsx");
const stats = ler("web/src/components/ProfileStats.jsx");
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

function bloco(texto, inicio, fim) {
  const m = texto.match(new RegExp(inicio + "([\\s\\S]*?)" + fim));
  return m ? m[1] : "";
}

function problemasNoPerfil(perfilTxt, statsTxt) {
  const p = [];
  if (!/<ProfileStats items=\{items\} dono=\{isMe\} \/>/.test(perfilTxt)) {
    p.push("UserProfile nao passa dono=isMe");
  }
  if (!/export default function ProfileStats\(\{ items, dono = false \}\)/.test(statsTxt)) {
    p.push("ProfileStats nao recebe dono");
  }
  if (!/const serie = dono \? serieMensal\(items\) : \[\];/.test(statsTxt)) {
    p.push("serie mensal calculada sem dono");
  }
  if (!/\{dono && serie\.length >= 3 && \(/.test(statsTxt)) {
    p.push("grafico de meses sem guarda de dono");
  }
  if (!/dono && serie\.length >= 3[\s\S]{0,220}<GraficoMensal serie=\{serie\} \/>/.test(statsTxt)) {
    p.push("GraficoMensal fora do bloco privado");
  }
  if (!/\{dono && estados\.length > 0 && \(/.test(statsTxt)) {
    p.push("distribuicao por estado sem guarda de dono");
  }
  if (!/titulo=\{t\("Por estado"\)\}/.test(statsTxt)) {
    p.push("bloco sem titulo Por estado");
  }
  const estados = bloco(statsTxt, "const estados = \\[", "\\]\\.filter");
  for (const campo of ["s.vistos", "s.aVer", "s.emPausa", "s.abandonados"]) {
    if (!estados.includes(campo)) p.push("distribuicao sem " + campo);
  }
  const cabecalho = bloco(statsTxt, '<dl className="st-cabecalho">', "<\\/dl>");
  if (/emPausa|abandonados/.test(cabecalho)) {
    p.push("cabecalho publico mostra em pausa/abandonados");
  }
  for (const publico of ["s.comNota", "s.mediana", "s.generos.length > 0", "s.tipos.length > 1", "s.maisBaixa !== null", "destaque.length > 0"]) {
    if (!statsTxt.includes(publico)) p.push("estatistica publica em falta: " + publico);
  }
  return p;
}

console.log("");
console.log("  1) So' o dono ve o grafico de meses e a distribuicao por estado");
{
  const p = problemasNoPerfil(perfil, stats);
  ok_("fronteira publico/privado no perfil: nenhum problema", p.length === 0, p.join(", "));
  ok_(
    "o perfil identifica o dono e passa-o ao ProfileStats",
    /const isMe = profile\.isMe;/.test(perfil) &&
      /<ProfileStats items=\{items\} dono=\{isMe\} \/>/.test(perfil)
  );
  ok_(
    "a serie mensal so' e' calculada para o dono",
    /const serie = dono \? serieMensal\(items\) : \[\];/.test(stats)
  );
  ok_(
    "o grafico de meses e' o GraficoMensal dentro da guarda de dono",
    /\{dono && serie\.length >= 3 && \([\s\S]{0,220}<GraficoMensal serie=\{serie\} \/>/.test(stats)
  );
  ok_(
    "a distribuicao por estado usa as quatro contagens e so' aparece ao dono",
    /\{dono && estados\.length > 0 && \([\s\S]{0,220}<Bloco[\s\S]{0,80}titulo=\{t\("Por estado"\)\}/.test(stats) &&
      ["s.vistos", "s.aVer", "s.emPausa", "s.abandonados"].every((c) =>
        bloco(stats, "const estados = \\[", "\\]\\.filter").includes(c)
      )
  );
  ok_(
    "o cabecalho publico deixa de mostrar em pausa e abandonados",
    !/emPausa|abandonados/.test(bloco(stats, '<dl className="st-cabecalho">', "<\\/dl>"))
  );
  ok_(
    "generos, tipos, notas e melhores notas continuam no publico",
    /s\.generos\.length > 0/.test(stats) &&
      /s\.tipos\.length > 1/.test(stats) &&
      /s\.maisBaixa !== null/.test(stats) &&
      /destaque\.length > 0/.test(stats)
  );
}

console.log("");
console.log("  2) O dicionario tem o titulo novo");
{
  ok_("Por estado existe em PT", "Por estado" in DICIONARIO.pt);
  ok_("Por estado existe em EN e e' diferente", DICIONARIO.en["Por estado"] === "By status");
}

console.log("");
console.log("  3) O teste ainda apanha a regressao (mutacao)");
{
  const mutGrafico = stats.replace(
    "{dono && serie.length >= 3 && (",
    "{serie.length >= 3 && ("
  );
  ok_(
    "tirar a guarda de dono do grafico e' apanhado",
    mutGrafico !== stats &&
      problemasNoPerfil(perfil, mutGrafico).includes("grafico de meses sem guarda de dono")
  );
  const mutEstados = stats.replace(
    "{dono && estados.length > 0 && (",
    "{estados.length > 0 && ("
  );
  ok_(
    "tirar a guarda de dono da distribuicao por estado e' apanhado",
    mutEstados !== stats &&
      problemasNoPerfil(perfil, mutEstados).includes("distribuicao por estado sem guarda de dono")
  );
  const mutPerfil = perfil.replace(
    "<ProfileStats items={items} dono={isMe} />",
    "<ProfileStats items={items} dono />"
  );
  ok_(
    "deixar de passar isMe ao ProfileStats e' apanhado",
    mutPerfil !== perfil &&
      problemasNoPerfil(mutPerfil, stats).includes("UserProfile nao passa dono=isMe")
  );
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
