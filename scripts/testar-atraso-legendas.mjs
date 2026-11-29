// O atraso das legendas tem de ser POR (fonte, titulo), com o global como
// fallback e um tecto.
//
// ---------------------------------------------------------------------------
// A ASSERCAO CENTRAL
// ---------------------------------------------------------------------------
// **Acertar a legenda de um episodio nao pode mexer nos outros.** O atraso era
// uma definicao unica (`settings.subDelay`) e o efeito era esse: quem corrigia
// a legenda de um filme ficava com todos os outros deslocados.
//
// O segundo ponto e' o tecto: `storage/settings.js` ja' avisa que uma entrada
// por titulo enche o `localStorage`. Um LRU pequeno nao e' um extra — sem ele a
// correcao de hoje e' a quota cheia de amanha.
//
// O modulo e' puro (funcoes de mapa) para se poder partir por mutacao. So'
// `lerMapa`/`gravar`/`usar` tocam no `localStorage`, e o teste da' um de mentira.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MOD = path.join(RAIZ, "web", "src", "storage", "atrasosLegenda.js");
const MOD_URL = "file:///" + MOD.replace(/\\/g, "/");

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

// localStorage de mentira, ANTES de qualquer funcao do modulo.
const VALORES = new Map();
globalThis.localStorage = {
  getItem: (k) => (VALORES.has(k) ? VALORES.get(k) : null),
  setItem: (k, v) => VALORES.set(k, String(v)),
  removeItem: (k) => VALORES.delete(k),
  clear: () => VALORES.clear(),
};

const M = await import(MOD_URL + "?v=" + Date.now());

console.log("");
console.log("  1) A chave: (fonte, titulo)");
{
  ok_("tipo e id dao movie:550", M.chaveTitulo("movie", 550) === "movie:550");
  ok_("o tipo vai em minusculas", M.chaveTitulo("MOVIE", 550) === "movie:550");
  ok_("sem id nao ha' chave", M.chaveTitulo("movie", "") === "");
  ok_("sem tipo tambem nao", M.chaveTitulo("", 550) === "");
  ok_("id 0 nao desaparece", M.chaveTitulo("tv", 0) === "tv:0");

  ok_("a fonte entra na chave", M.chaveAtraso("MoviesAPI", "movie:550") === "moviesapi|movie:550");
  ok_("maiusculas da fonte nao contam", M.chaveAtraso("MOVIESAPI", "movie:550") === M.chaveAtraso("moviesapi", "movie:550"));
  ok_("fontes diferentes = chaves diferentes", M.chaveAtraso("a", "x:1") !== M.chaveAtraso("b", "x:1"));
  ok_("titulos diferentes = chaves diferentes", M.chaveAtraso("a", "x:1") !== M.chaveAtraso("a", "x:2"));
  ok_("sem fonte nao ha' chave (usa o global)", M.chaveAtraso("", "movie:550") === "");
  ok_("sem titulo tambem nao", M.chaveAtraso("MoviesAPI", "") === "");
}

console.log("");
console.log("  2) O valor efetivo: o do titulo, senao o global");
{
  const mapa = { "moviesapi|movie:550": { v: 1.5, t: 1 } };
  ok_("o guardado ganha ao global", M.atrasoEfetivo(mapa, "moviesapi|movie:550", 0) === 1.5);
  ok_("outro titulo cai no global", M.atrasoEfetivo(mapa, "moviesapi|movie:551", 2) === 2);
  ok_("sem chave cai no global", M.atrasoEfetivo(mapa, "", 2) === 2);

  // O ponto que uma versao anterior deste desenho errava: 0 e' uma ESCOLHA
  // (\"esta' certo, sem atraso\") e nao a ausencia de valor. Se 0 caisse no
  // global, quem pusesse a legenda a zero ficava com o global por cima.
  ok_("um 0 guardado conta como valor", M.atrasoGuardado({ "a|b": { v: 0, t: 1 } }, "a|b") === 0);
  ok_("e ganha ao global", M.atrasoEfetivo({ "a|b": { v: 0 } }, "a|b", 3) === 0);

  ok_("sem entrada devolve null", M.atrasoGuardado({}, "a|b") === null);
  ok_("entrada estragada devolve null", M.atrasoGuardado({ "a|b": { v: "abc" } }, "a|b") === null);
  ok_("mapa invalido devolve null", M.atrasoGuardado(null, "a|b") === null);
  ok_("global invalido cai em 0", M.atrasoEfetivo({}, "a|b", "abc") === 0);
  ok_("sem nada devolve 0", M.atrasoEfetivo(undefined, "", undefined) === 0);
}

console.log("");
console.log("  3) O tecto: um LRU pequeno");
{
  const vazio = {};
  const um = M.gravarNoMapa(vazio, "a|b", 1, 10);
  ok_("gravar devolve um mapa NOVO", um !== vazio && Object.keys(vazio).length === 0);
  ok_("com a chave e o valor", um["a|b"].v === 1 && um["a|b"].t === 10);

  const dois = M.gravarNoMapa(um, "c|d", 2, 11);
  ok_("duas chaves ficam duas", Object.keys(dois).length === 2);
  ok_("gravar a mesma chave nao duplica", Object.keys(M.gravarNoMapa(dois, "a|b", 3, 12)).length === 2);
  ok_("mas atualiza o valor", M.gravarNoMapa(dois, "a|b", 3, 12)["a|b"].v === 3);

  // 30 titulos -> so' ficam os 24 mais recentes.
  let mapa = {};
  for (let i = 0; i < 30; i++) mapa = M.gravarNoMapa(mapa, "k" + i, i, i);
  const chaves = Object.keys(mapa);
  ok_("nunca passa do tecto", chaves.length === M.MAX_ENTRADAS, "n=" + chaves.length);
  ok_("saem os mais antigos", !chaves.includes("k0") && !chaves.includes("k5"));
  ok_("ficam os mais recentes", chaves.includes("k6") && chaves.includes("k29"));
  ok_("o valor do mais recente esta' certo", mapa["k29"].v === 29);

  // Um mapa ja' com 30 entradas e um tecto pedido de 2: corta ate' 2.
  const pequeno = M.gravarNoMapa(mapa, "novo|x", 0, 100, 2);
  ok_("um tecto mais pequeno e' respeitado", Object.keys(pequeno).length === 2);
  ok_("e so' fica o mais recente e o novo", pequeno["novo|x"] && pequeno["k29"]);

  // LRU de uso: usar move para o fim sem mudar o valor e sem criar entradas.
  const base = { "a|b": { v: 1, t: 1 }, "c|d": { v: 2, t: 2 } };
  const usado = M.usarNoMapa(base, "a|b", 99);
  ok_("usar atualiza o instante", usado["a|b"].t === 99);
  ok_("usar nao muda o valor", usado["a|b"].v === 1);
  ok_("usar nao cria chaves", Object.keys(usado).length === 2);
  ok_("usar uma chave desconhecida nao escreve nada", M.usarNoMapa(base, "z|z", 99) === base);

  // "Repor" APAGA a entrada; nao e' gravar 0 (que fixava o titulo em 0).
  const apagado = M.apagarNoMapa(base, "a|b");
  ok_("apagar tira a chave", !("a|b" in apagado) && "c|d" in apagado);
  ok_("apagar nao mexe no mapa original", Object.keys(base).length === 2);
  ok_("apagar uma chave que nao existe nao rebenta", Object.keys(M.apagarNoMapa(base, "z|z")).length === 2);
  ok_("apagar sem chave devolve o mapa", M.apagarNoMapa(base, "") === base);
}

console.log("");
console.log("  4) O localStorage: gravar, ler e o LRU a serio");
{
  VALORES.clear();
  ok_("sem nada guardado o mapa e' vazio", Object.keys(M.lerMapa()).length === 0);

  M.gravar("moviesapi|movie:550", 1.5, 100);
  ok_("o valor fica gravado", Object.keys(M.lerMapa()).length === 1);
  ok_("e le-se de volta", M.lerMapa()["moviesapi|movie:550"].v === 1.5);
  ok_(
    "numa chave propria, e nao dentro das definicoes",
    VALORES.has("streamapp_atraso_legendas") &&
      JSON.parse(VALORES.get("streamapp_atraso_legendas"))["moviesapi|movie:550"].v === 1.5
  );

  M.gravar("megapaly|anime:21", 0.5, 101);
  const depois = M.usar("moviesapi|movie:550", 200);
  ok_("usar volta a ler o mapa todo", Object.keys(depois).length === 2);
  ok_("e marca a chave como a mais recente", depois["moviesapi|movie:550"].t === 200);

  // Depois de "Repor", o titulo volta a seguir o global (2), nao 0.
  M.apagar("moviesapi|movie:550");
  ok_("apagar guarda a remocao", !("moviesapi|movie:550" in M.lerMapa()));
  ok_("e o titulo volta ao global", M.atrasoEfetivo(M.lerMapa(), "moviesapi|movie:550", 2) === 2);
  ok_("os outros titulos ficam", "megapaly|anime:21" in M.lerMapa());

  // Um valor estragado a mao nao pode rebentar a leitura.
  VALORES.set("streamapp_atraso_legendas", "isto nao e' json");
  ok_("JSON estragado devolve mapa vazio", Object.keys(M.lerMapa()).length === 0);
}

console.log("");
console.log("  5) Os players aplicam o atraso resolvido (e nao o global)");
{
  // Esta parte e' por TEXTO e vale a pena: o que pode voltar atras e' um dos
  // dois players continuar a ler `settings.subDelay` e o ajuste deixar de
  // chegar ao <track>. Um teste de comportamento exigia um browser a tocar.
  //
  // O <track> leva `atrasoAplicado` (o adiado por `useValorAdiado`, para nao
  // recarregar o .vtt a cada passo); o menu continua a levar `atraso`, o
  // imediato. As duas coisas sao de proposito.
  for (const f of ["web/src/components/HlsPlayer.jsx", "web/src/components/VideoPlayer.jsx"]) {
    const src = fs.readFileSync(path.join(RAIZ, f), "utf8");
    ok_(f.split("/").pop() + ": usa o atraso resolvido", /<SubtitleTracks[^>]*delay=\{atrasoAplicado\}/.test(src));
    ok_(f.split("/").pop() + ": ja nao le settings.subDelay", !/settings\.subDelay/.test(src));
    ok_(f.split("/").pop() + ": passa o atraso ao menu", /onDelay=\{definirAtraso\}/.test(src));
  }
  const menu = fs.readFileSync(path.join(RAIZ, "web/src/components/subtitles.jsx"), "utf8");
  ok_("o menu escreve no atraso do titulo", /onDelay\(Number\(e\.target\.value\)\)/.test(menu));
  ok_("o Repor apaga o atraso do titulo (nao grava 0)", /onDelay\(null\)/.test(menu));
  const prefs = fs.readFileSync(path.join(RAIZ, "web/src/components/useSubtitlePreferences.js"), "utf8");
  ok_("o subDelay saiu das preferencias globais", !/subDelay/.test(prefs));
}

/* ---------- MUTACOES ---------- */
console.log("");
console.log("  MUTACOES (partir o codigo de proposito)");

// Cada mutacao corre num filho que importa o modulo partido e repete as
// assercoes que o codigo certo passa. Se o filho sair com 0, a mutacao NAO foi
// apanhada - e isso e' uma falha do teste.
const FILHO = `
const M = await import(process.argv[2]);
let f = 0;
const ok = (n, c) => { if (!c) { f++; console.log("  FALHA " + n); } };
ok("minusculas", M.chaveAtraso("MoviesAPI", "movie:550") === "moviesapi|movie:550");
ok("zero conta", M.atrasoGuardado({ "a|b": { v: 0 } }, "a|b") === 0);
ok("guardado ganha", M.atrasoEfetivo({ "a|b": { v: 1.5 } }, "a|b", 0) === 1.5);
let m = {};
for (let i = 0; i < 30; i++) m = M.gravarNoMapa(m, "k" + i, i, i);
ok("tecto", Object.keys(m).length === M.MAX_ENTRADAS);
ok("o mais antigo saiu", !("k0" in m));
const u = M.usarNoMapa({ "a|b": { v: 1, t: 1 } }, "a|b", 9);
ok("usar marca", u["a|b"].t === 9 && u["a|b"].v === 1);
ok("apagar tira a chave", Object.keys(M.apagarNoMapa({ "a|b": { v: 1 } }, "a|b")).length === 0);
console.log(f ? "FALHOU" : "PASSOU");
process.exit(f ? 1 : 0);
`;

const MUTACOES = [
  [
    "o valor guardado deixa de ganhar ao global (volta o atraso unico)",
    "  const guardado = atrasoGuardado(mapa, chave);\n  if (guardado !== null) return guardado;\n",
    "  const guardado = null;\n  if (guardado !== null) return guardado;\n",
  ],
  [
    "o tecto desaparece (uma entrada por titulo enche o localStorage)",
    "  if (chaves.length <= max) return mapa;",
    "  return mapa;",
  ],
  [
    "a fonte deixa de ser normalizada (\"MoviesAPI\" e \"moviesapi\" passam a ser fontes diferentes)",
    '  const f = String(fonte || "").trim().toLowerCase();',
    '  const f = String(fonte || "").trim();',
  ],
  [
    "o 0 passa a valer como \"nao guardado\" (o global sobrepoe-se a uma escolha)",
    "  if (!entrada) return null;",
    "  if (!entrada || !entrada.v) return null;",
  ],
  [
    "o Repor deixa de apagar (gravar 0 passaria a fixar o titulo)",
    "  const base = { ...mapa };\n  delete base[chave];\n",
    "  const base = { ...mapa };\n  base[chave] = base[chave];\n",
  ],
  [
    "usar deixa de mudar o instante (o LRU passa a ser por ordem de ajuste)",
    "  base[chave] = { v: base[chave].v, t: Number(agora) || 0 };",
    "  base[chave] = { v: base[chave].v, t: base[chave].t };",
  ],
];

const original = fs.readFileSync(MOD, "utf8");
const lf = (s) => s.replace(/\r\n/g, "\n");
const originalLf = lf(original);

for (const [nome, de, para] of MUTACOES) {
  if (!originalLf.includes(de)) {
    ok_("MUTACAO " + nome + " (o codigo mudou, a mutacao nao aplica)", false);
    continue;
  }
  // A pasta tem de ficar AO LADO do original: o modulo importa `./criarStore.js`.
  const pasta = path.join(RAIZ, "web", "src", "storage");
  const dir = fs.mkdtempSync(path.join(pasta, ".mutatraso-"));
  const modMut = path.join(dir, "atrasosLegenda.js");
  fs.writeFileSync(modMut, originalLf.replace(de, para));
  fs.copyFileSync(path.join(pasta, "criarStore.js"), path.join(dir, "criarStore.js"));

  const filho = path.join(dir, "t.mjs");
  fs.writeFileSync(filho, FILHO);
  const url = "file:///" + modMut.replace(/\\/g, "/");

  const r = spawnSync(process.execPath, [filho, url], { encoding: "utf8" });
  const saida = (r.stdout || "") + (r.stderr || "");
  const apanhou = r.status !== 0 && /FALHA/.test(saida);
  ok_("MUTACAO apanhada: " + nome, apanhou);
  if (!apanhou) console.log("        (status " + r.status + ") " + saida.split(/\r?\n/).slice(0, 3).join(" | ").slice(0, 160));
  fs.rmSync(dir, { recursive: true, force: true });
}
fs.writeFileSync(MOD, original);

console.log("");
console.log("  6) Higiene");
{
  const src = fs.readFileSync(MOD, "utf8");
  ok_("sem caracteres CJK", !/[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]/.test(src));
  ok_("sem caractere de substituicao", !/\uFFFD/.test(src));
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
