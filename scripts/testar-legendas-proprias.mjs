// Testa a conversao das legendas do utilizador para VTT.
//
// A funcao e' pura: nao toca no IndexedDB nem no DOM. E' o que permite correr
// isto no Node. O que se prova aqui: SRT com virgula decimal, ASS com
// centesimos e virgulas no texto, VTT que ja' esta' certo, BOM/CRLF e ficheiros
// sem falas.
import { converterParaVtt } from "../web/src/lib/legendasProprias.js";

let falhas = 0;
let total = 0;

function ok_(rotulo, condicao) {
  total++;
  if (condicao) {
    console.log(`  OK  ${rotulo}`);
  } else {
    falhas++;
    console.log(`  FALHOU  ${rotulo}`);
  }
}

console.log("Legendas proprias: conversao para VTT");

const srt = [
  "1",
  "00:00:01,500 --> 00:00:04,000",
  "Ola, mundo.",
  "",
  "2",
  "00:01:02,250 --> 00:01:05,750",
  "<i>Duas</i> linhas",
  "aqui.",
].join("\r\n");

const vttSrt = converterParaVtt(srt);
ok_("SRT vira VTT", Boolean(vttSrt) && vttSrt.startsWith("WEBVTT"));
ok_("SRT: virgula vira ponto", vttSrt.includes("00:00:01.500 --> 00:00:04.000"));
ok_("SRT: mantem <i>", vttSrt.includes("<i>Duas</i> linhas"));
ok_("SRT: aceita CRLF", vttSrt.includes("00:01:02.250"));

const ass = [
  "[Script Info]",
  "ScriptType: v4.00+",
  "",
  "[Events]",
  "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  "Dialogue: 0,0:00:01.50,0:00:04.00,Default,,0,0,0,,{\\an8}Ola, mundo",
  "Dialogue: 0,0:00:05.00,0:00:07.25,Default,,0,0,0,,Primeira linha\\NSegunda",
].join("\n");

const vttAss = converterParaVtt(ass);
ok_("ASS vira VTT", Boolean(vttAss) && vttAss.startsWith("WEBVTT"));
ok_("ASS: centesimos viram milissegundos", vttAss.includes("00:00:01.500 --> 00:00:04.000"));
ok_("ASS: virgula do texto fica", vttAss.includes("Ola, mundo"));
ok_("ASS: \\N vira linha nova", vttAss.includes("Primeira linha\nSegunda"));

const vtt = "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nJa' pronto\n";
ok_("VTT fica igual", converterParaVtt(vtt) === vtt);

ok_(
  "texto que comeca com BOM e' lido",
  Boolean(converterParaVtt("\uFEFF" + srt))
);
ok_("ficheiro vazio devolve null", converterParaVtt("") === null);
ok_("sem falas devolve null", converterParaVtt("so' texto solto\nsem tempos") === null);

const comTag = converterParaVtt("1\n00:00:01,000 --> 00:00:02,000\n<scr<script>ipt>\n");
ok_("HTML desconhecido e' escapado", comTag.includes("&lt;scr&lt;script&gt;ipt&gt;"));

console.log("");
console.log(`${total - falhas}/${total} verificacoes passaram`);
if (falhas) process.exitCode = 1;
