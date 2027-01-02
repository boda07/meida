// Paleta de comandos (Ctrl/Cmd+K).
//
// O que este teste protege:
//   1. O atalho nao pode roubar teclas do browser nem de outros atalhos
//      (so' Ctrl+K / Cmd+K, sem Alt).
//   2. A filtragem das paginas ignora acentos e caixa, e quem comeca pela
//      consulta vem primeiro.
//   3. As setas circulam pela lista (e uma lista que encolheu nao pode dar
//      um indice invalido).
//   4. Os resultados do `/api/search` so' geram opcoes com tipo e id validos —
//      uma entrada partida nao pode dar `/details/undefined/...`.
//   5. O store avisa quem subscreve uma vez por mudanca, e desligar a
//      subscricao para de avisar.
//   6. A paleta e' so' atalho (sem botao no cabecalho nem entrada no menu), o
//      App tem um boundary proprio para ela e o texto invalido nao rebenta o
//      render (o ecra em branco reportado a 2026-12-29).
import { lerEstilos } from "../web/lerEstilos.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  MAX_RESULTADOS,
  MIN_LETRAS_PESQUISA,
  PAGINAS,
  atalhoPaleta,
  filtrarPaginas,
  normalizar,
  podePesquisar,
  proximoIndice,
  resultadosParaOpcoes,
  rotaPesquisa,
} from "../web/src/components/paleta.js";
import {
  abrirPaleta,
  alternarPaleta,
  fecharPaleta,
  paletaAberta,
  subscreverPaleta,
} from "../web/src/components/paletaStore.js";
import { guardarPesquisa, lerPesquisasRecentes, limparPesquisasRecentes } from "../web/src/storage/pesquisasRecentes.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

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
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
{
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const dados = new Map([["meida:pesquisas-recentes", '["antiga"]']]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k) => dados.get(k), setItem: (k, v) => dados.set(k, v), removeItem: (k) => dados.delete(k) },
  });
  try {
    const uma = '["local",1]', outra = '["local",2]', visitante = '["local",null]';
    guardarPesquisa("privada", uma);
    guardarPesquisa("teste", outra);
    guardarPesquisa("sem sessão", visitante);
    guardarPesquisa("sem identidade", null);
    ok_("histórico por conta", igual(lerPesquisasRecentes(uma), ["privada"]));
    ok_("histórico do visitante", igual(lerPesquisasRecentes(visitante), ["sem sessão"]));
    ok_("sem histórico de outro servidor", igual(lerPesquisasRecentes('["remoto",1]'), []));
    ok_("aguarda autenticação", igual(lerPesquisasRecentes(null), []));
    limparPesquisasRecentes(uma);
    ok_("limpar afeta só a conta atual", !lerPesquisasRecentes(uma).length && igual(lerPesquisasRecentes(outra), ["teste"]));
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
}

console.log("");
console.log("  1) atalho: Ctrl+K / Cmd+K, e mais nada");
{
  ok_("Ctrl+K abre", atalhoPaleta({ ctrlKey: true, key: "k" }) === true);
  ok_("Ctrl+K maiusculo tambem", atalhoPaleta({ ctrlKey: true, key: "K" }) === true);
  ok_("Cmd+K (macOS) abre", atalhoPaleta({ metaKey: true, key: "k" }) === true);
  ok_("sem modificador nao", atalhoPaleta({ key: "k" }) === false);
  ok_("Ctrl+J nao", atalhoPaleta({ ctrlKey: true, key: "j" }) === false);
  ok_("Ctrl+Alt+K (AltGr) nao", atalhoPaleta({ ctrlKey: true, altKey: true, key: "k" }) === false);
  ok_("Shift+K sozinho nao", atalhoPaleta({ shiftKey: true, key: "K" }) === false);
  ok_("evento nulo nao rebenta", atalhoPaleta(null) === false);
}

console.log("");
console.log("  2) normalizar e filtrar paginas");
{
  ok_("acentos e caixa saem", normalizar("  Definições ") === "definicoes", normalizar("  Definições "));
  ok_("nulo vira string vazia", normalizar(null) === "");
  ok_("numeros viram texto", normalizar(80) === "80");

  const paginas = [
    { id: "a", rotulo: "Início" },
    { id: "b", rotulo: "Filmes" },
    { id: "c", rotulo: "Definições" },
    { id: "d", rotulo: "Estatísticas" },
    { id: "e", rotulo: "A minha lista" },
  ];
  ok_("sem consulta voltam todas, por ordem", igual(filtrarPaginas(paginas, "").map((p) => p.id), ["a", "b", "c", "d", "e"]));
  ok_("com espacos tambem", igual(filtrarPaginas(paginas, "   ").map((p) => p.id), ["a", "b", "c", "d", "e"]));
  ok_("consulta sem acento encontra com acento", igual(filtrarPaginas(paginas, "definicoes").map((p) => p.id), ["c"]));
  ok_("consulta em minusculas encontra maiuscula", igual(filtrarPaginas(paginas, "inicio").map((p) => p.id), ["a"]));
  ok_("quem comeca pela consulta vem primeiro", igual(filtrarPaginas(paginas, "e").map((p) => p.id), ["d", "b", "c"]), JSON.stringify(filtrarPaginas(paginas, "e").map((p) => p.id)));
  ok_("quem so' tem no meio fica depois", igual(filtrarPaginas(paginas, "minha").map((p) => p.id), ["e"]));
  ok_("sem resultado devolve vazio", igual(filtrarPaginas(paginas, "zzz"), []));
  ok_("lista invalida nao rebenta", igual(filtrarPaginas(null, "x"), []));
  ok_("pagina sem rotulo nao rebenta", igual(filtrarPaginas([{}, { id: "x", rotulo: "Anime" }], "anime").map((p) => p.id), ["x"]));
}

console.log("");
console.log("  3) proximo indice (setas com volta)");
{
  ok_("desce 0 -> 1", proximoIndice(0, 1, 3) === 1);
  ok_("desce do fim volta ao inicio", proximoIndice(2, 1, 3) === 0);
  ok_("sobe do inicio vai ao fim", proximoIndice(0, -1, 3) === 2);
  ok_("sobe 1 -> 0", proximoIndice(1, -1, 3) === 0);
  ok_("indice -1 para baixo vai ao primeiro", proximoIndice(-1, 1, 3) === 0);
  ok_("indice -1 para cima vai ao ultimo", proximoIndice(-1, -1, 3) === 2);
  ok_("indice fora da lista para baixo vai ao primeiro", proximoIndice(9, 1, 3) === 0);
  ok_("indice fora da lista para cima vai ao ultimo", proximoIndice(9, -1, 3) === 2);
  ok_("lista vazia fica 0", proximoIndice(0, 1, 0) === 0);
  ok_("total invalido fica 0", proximoIndice(0, 1, NaN) === 0);
  ok_("lista de 1 item fica nele", proximoIndice(0, 1, 1) === 0 && proximoIndice(0, -1, 1) === 0);
}

console.log("");
console.log("  4) pesquisa: quando pedir e para onde ir");
{
  ok_("vazio nao pesquisa", podePesquisar("") === false);
  ok_("1 letra nao pesquisa", podePesquisar("a") === false);
  ok_("espacos nao contam", podePesquisar("  a  ") === false);
  ok_("2 letras ja' pesquisam", podePesquisar("ab") === true);
  ok_("MIN_LETRAS_PESQUISA e' 2", MIN_LETRAS_PESQUISA === 2);
  ok_("rota com espacos e' codificada", rotaPesquisa("a b") === "/search?q=a%20b", rotaPesquisa("a b"));
  ok_("rota normal", rotaPesquisa("matrix") === "/search?q=matrix");
  ok_("rota sem consulta vai para /search", rotaPesquisa("") === "/search" && rotaPesquisa(null) === "/search");
  // O ecra em branco: `encodeURIComponent` lancava `URIError` no render com um
  // substituto isolado (input "\uD800x"). A rota tem de sobreviver.
  ok_("substituto isolado no meio nao rebenta", rotaPesquisa("a\uD800b") === "/search?q=a%EF%BF%BDb", rotaPesquisa("a\uD800b"));
  ok_("substituto isolado no fim nao rebenta", rotaPesquisa("x\uDFFF") === "/search?q=x%EF%BF%BD", rotaPesquisa("x\uDFFF"));
  ok_("par valido (emoji) fica inteiro", rotaPesquisa("a😀") === "/search?q=a%F0%9F%98%80", rotaPesquisa("a😀"));
  ok_("por omissao e' /search, nao rebenta", rotaPesquisa(undefined) === "/search");
}

console.log("");
console.log("  5) resultados do /api/search -> opcoes");
{
  const results = [
    { type: "movie", id: 603, title: "Matrix", year: 1999, poster: "/abc.jpg" },
    { type: "tv", id: 1396, title: "Breaking Bad", year: 2008 },
    { type: "anime", id: 1, title: "Cowboy Bebop", year: 1998 },
    { type: "movie", id: 603, title: "Matrix repetido" },
    { type: "livro", id: 9, title: "Invalido" },
    { type: "movie", id: null, title: "Sem id" },
    null,
  ];
  const op = resultadosParaOpcoes(results);
  ok_("tres opcoes validas (dedupe + tipos + id)", igual(op.map((o) => o.chave), ["t:movie:603", "t:tv:1396", "t:anime:1"]), JSON.stringify(op.map((o) => o.chave)));
  ok_("rota do filme", op[0].to === "/details/movie/603");
  ok_("rota da serie", op[1].to === "/details/tv/1396");
  ok_("rota do anime", op[2].to === "/details/anime/1");
  ok_("titulo e ano guardados", op[0].rotulo === "Matrix" && op[0].ano === "1999");
  ok_("poster em falta fica null", op[1].poster === null && op[0].poster === "/abc.jpg");
  ok_("o tipo fica cru para o JSX traduzir", op[0].tipo === "movie" && op[2].tipo === "anime");
  ok_("sem id nem titulo fica a chave", resultadosParaOpcoes([{ type: "tv", tmdbId: 5, name: "" }])[0].rotulo === "tv:5");
  ok_("aceita tmdbId/malId como id", resultadosParaOpcoes([{ type: "tv", tmdbId: 77, title: "X" }])[0].to === "/details/tv/77");
  const idMau = resultadosParaOpcoes([{ type: "movie", id: "a\uD800b", title: "X" }]);
  ok_("id com substituto isolado nao rebenta no render", idMau.length === 1 && idMau[0].to === "/details/movie/a%EF%BF%BDb", JSON.stringify(idMau));

  const muitos = Array.from({ length: 12 }, (_, i) => ({ type: "movie", id: i + 1, title: "T" + i }));
  ok_("no maximo MAX_RESULTADOS", resultadosParaOpcoes(muitos).length === MAX_RESULTADOS, String(resultadosParaOpcoes(muitos).length));
  ok_("MAX_RESULTADOS e' 6", MAX_RESULTADOS === 6);
  ok_("entrada invalida nao rebenta", igual(resultadosParaOpcoes(null), []) && igual(resultadosParaOpcoes("x"), []));
}

console.log("");
console.log("  6) store: abrir/fechar avisa uma vez");
{
  fecharPaleta();
  let avisos = 0;
  const desligar = subscreverPaleta(() => {
    avisos++;
  });
  ok_("comeca fechada", paletaAberta() === false);
  abrirPaleta();
  ok_("abrir avisa", avisos === 1 && paletaAberta() === true);
  abrirPaleta();
  ok_("abrir outra vez nao avisa", avisos === 1);
  fecharPaleta();
  ok_("fechar avisa", avisos === 2 && paletaAberta() === false);
  fecharPaleta();
  ok_("fechar outra vez nao avisa", avisos === 2);
  alternarPaleta();
  ok_("alternar abre", paletaAberta() === true && avisos === 3);
  alternarPaleta();
  ok_("alternar fecha", paletaAberta() === false && avisos === 4);
  desligar();
  abrirPaleta();
  ok_("depois de desligar ja' nao avisa", avisos === 4);
  fecharPaleta();
}

console.log("");
console.log("  7) a componente, o atalho e o App");
{
  const ler = (...p) => fs.readFileSync(path.join(RAIZ, ...p), "utf8");
  const comp = ler("web", "src", "components", "PaletaComandos.jsx");
  const gancho = ler("web", "src", "components", "usePaletaComandos.js");
  const header = ler("web", "src", "components", "Header.jsx");
  const nav = ler("web", "src", "components", "NavBaixo.jsx");
  const app = ler("web", "src", "App.jsx");
  const css = lerEstilos();
  const boundary = ler("web", "src", "components", "ErrorBoundary.jsx");

  ok_("a componente e' um dialog com aria-modal", /role="dialog"/.test(comp) && /aria-modal="true"/.test(comp));
  ok_("o campo e' uma combobox ligada a lista", /role="combobox"/.test(comp) && /aria-controls="paleta-lista"/.test(comp) && /role="listbox"/.test(comp));
  ok_("as opcoes dizem se estao seleccionadas", /role="option"/.test(comp) && /aria-selected=\{i === indice\}/.test(comp));
  ok_("setas usam proximoIndice", /proximoIndice\(i, 1, itens\.length\)/.test(comp) && /proximoIndice\(i, -1, itens\.length\)/.test(comp));
  ok_("Enter escolhe a opcao actual", /escolher\(itens\[indice\]\)/.test(comp));
  ok_("Esc e Tab ficam no diálogo", /useFocoDialogo\(aberta, caixaRef, fechar\)/.test(comp) && /ref=\{caixaRef\}/.test(comp));
  ok_("o campo recebe o foco ao abrir", /if \(aberta\) inputRef\.current\?\.focus\(\)/.test(comp));
  ok_("clicar fora fecha", /<div className="paleta-overlay" onClick=\{fechar\}>/.test(comp));
  ok_("o resultado mostra cartaz, ano e tipo", /imageUrl\(o\.poster, "w92"\)/.test(comp) && /rotuloTipo\[o\.tipo\]/.test(comp));
  ok_("a componente nao fala com fetch/localStorage", !/\bfetch\s*\(/.test(comp) && !/localStorage/.test(comp));

  ok_("o gancho le o store com useSyncExternalStore", /useSyncExternalStore\(subscreverPaleta, paletaAberta, paletaAberta\)/.test(gancho));
  ok_("o gancho liga o atalho na window", /atalhoPaleta\(e\)/.test(gancho) && /window\.addEventListener\("keydown", aoTeclar\)/.test(gancho));
  ok_("o gancho desliga o ouvinte", /window\.removeEventListener\("keydown", aoTeclar\)/.test(gancho));
  ok_("o gancho pesquisa no /api/search com atraso", /api\s*\n?\s*\.search\(consulta\.trim\(\)\)/.test(gancho) && /ATRASO_PESQUISA_MS = \d+/.test(gancho));
  ok_("respostas fora de ordem sao ignoradas", /pedidoRef\.current !== meu/.test(gancho));
  ok_("fechar limpa a consulta e devolve o foco", /setConsultaState\(""\)/.test(gancho) && /anterior\.focus\(\)/.test(gancho));

  const rotulos = new Map(
    [...gancho.matchAll(/(\w+):\s*t\(\s*"([^"]+)"/g)].map((m) => [m[1], m[2]])
  );
  const semRotulo = PAGINAS.filter((p) => !rotulos.has(p.id)).map((p) => p.id);
  ok_("cada pagina de PAGINAS tem t() no gancho", PAGINAS.length >= 12 && semRotulo.length === 0, semRotulo.join(","));
  ok_("cada pagina leva para uma rota com /", PAGINAS.every((p) => typeof p.to === "string" && p.to.startsWith("/")));
  ok_("nenhum id de pagina se repete", new Set(PAGINAS.map((p) => p.id)).size === PAGINAS.length);
  ok_("nenhuma rota se repete", new Set(PAGINAS.map((p) => p.to)).size === PAGINAS.length);

  ok_("o Header ja nao tem gatilho da paleta (so' atalho)", !/abrirPaleta/.test(header) && !/paleta-gatilho/.test(header) && !/CommandIcon/.test(header));
  ok_("o Header usa rotaPesquisa para nao rebentar com texto invalido", /import \{ rotaPesquisa \} from "\.\/paleta\.js"/.test(header) && /navigate\(rotaPesquisa\(q\)/.test(header) && !/encodeURIComponent/.test(header));
  ok_("a folha Mais do telefone ja nao tem Comandos", !/abrirPaleta/.test(nav) && !/rotulo\.comandos/.test(nav) && !/t\("Comandos"\)/.test(nav));
  ok_("o App monta a paleta", /import PaletaComandos from "\.\/components\/PaletaComandos\.jsx"/.test(app) && /<PaletaComandos \/>/.test(app));
  ok_("o App protege a paleta com um boundary proprio (fallback nulo)", /<ErrorBoundary fallback=\{null\}>\s*<PaletaComandos \/>\s*<\/ErrorBoundary>/.test(app));
  ok_("o ErrorBoundary aceita fallback", /this\.props\.fallback !== undefined/.test(boundary));
  const iPaleta = app.indexOf("<PaletaComandos />");
  const iBoundary = app.indexOf("<ErrorBoundary>");
  ok_("e fica fora do ErrorBoundary das paginas (navegacao)", iPaleta > 0 && iPaleta < iBoundary, "paleta=" + iPaleta + " boundary=" + iBoundary);

  ok_("o CSS tem o overlay por cima dos modais", /\.paleta-overlay\s*\{[^}]*z-index:\s*200/.test(css));
  ok_("o CSS destaca a opcao com --accent na barra lateral", /\.paleta-op\.on\s*\{[^}]*var\(--accent\)/.test(css));
  ok_("o CSS ja nao tem o gatilho do cabecalho", !/\.paleta-gatilho/.test(css));
}

console.log("");
console.log("  8) traducoes: os textos novos existem em PT e EN");
{
  const dic = await import(
    "file://" + path.join(RAIZ, "web/src/i18n/traducoes.js").replace(/\\/g, "/")
  );
  const chaves = [
    "Paleta de comandos",
    "Abrir a paleta de comandos",
    "Paleta de comandos (Ctrl+K)",
    "Pesquisar títulos ou páginas…",
    "Páginas",
    "Títulos",
    "A pesquisar…",
    'Sem resultados para "{q}".',
    'Ver todos os resultados para "{q}"',
    "Nenhuma página encontrada.",
    "navegar",
    "abrir",
    "fechar",
    "Comandos",
    "Ver o meu perfil",
    "Nota mínima",
    "Qualquer nota",
    "{n} ou mais",
    "Ctrl K",
    "Esc",
    "Enter",
  ];
  const faltam = chaves.filter((k) => !(k in dic.DICIONARIO.pt) || !(k in dic.DICIONARIO.en));
  ok_("todas as chaves da paleta/filtro/perfil estao nos dois idiomas", faltam.length === 0, faltam.join(" | "));
  const rotulosPaginas = ["Início", "Filmes", "Séries", "Anime", "Feed", "Calendário", "Biblioteca", "Histórico", "Diário", "Estatísticas", "Conquistas", "Escolhe algo para mim", "Comparar notas", "Pessoas", "Definições"];
  const semTraducao = rotulosPaginas.filter((k) => !(k in dic.DICIONARIO.en));
  ok_("os rotulos das paginas tem ingles", semTraducao.length === 0, semTraducao.join(" | "));
}

console.log("");
console.log("  9) mutacoes (o teste tem de falhar com o codigo partido)");
{
  const modulo = path.join(RAIZ, "web", "src", "components", "paleta.js");
  const fonte = fs.readFileSync(modulo, "utf8").replace(/\r\n/g, "\n");
  const paginasTeste = [
    { id: "a", rotulo: "Início" },
    { id: "b", rotulo: "Filmes" },
    { id: "c", rotulo: "Definições" },
    { id: "d", rotulo: "Estatísticas" },
  ];
  const resultadosTeste = [
    { type: "movie", id: 603, title: "Matrix" },
    { type: "tv", id: 1396, title: "Breaking Bad" },
    { type: "anime", id: 1, title: "Cowboy Bebop" },
    { type: "livro", id: 9, title: "Invalido" },
  ];
  const casos = (m) => [
    m.proximoIndice(2, 1, 3) === 0,
    m.proximoIndice(0, -1, 3) === 2,
    igual(m.filtrarPaginas(paginasTeste, "e").map((p) => p.id), ["d", "b", "c"]),
    m.resultadosParaOpcoes(resultadosTeste).length === 3,
    m.podePesquisar("a") === false,
    m.atalhoPaleta({ key: "k" }) === false,
    m.rotaPesquisa("a\uD800b") === "/search?q=a%EF%BF%BDb",
  ];
  const mutacoes = [
    ["as setas deixam de dar a volta", "return (((base + passo) % total) + total) % total;", "return Math.min(total - 1, Math.max(0, base + passo));"],
    ["quem comeca pela consulta deixa de vir primeiro", "if (nome.startsWith(q)) comeca.push(p);", "if (nome.startsWith(q)) contem.push(p);"],
    ["resultados com tipo invalido voltam a entrar", "if (!r || !TIPOS.has(r.type)) continue;", "if (!r) continue;"],
    ["a pesquisa comeca com uma letra", "return normalizar(consulta).length >= MIN_LETRAS_PESQUISA;", "return normalizar(consulta).length >= 1;"],
    ["o atalho dispara sem Ctrl/Cmd", "if (!e || !(e.ctrlKey || e.metaKey) || e.altKey) return false;", "if (!e || e.altKey) return false;"],
    ["o encode volta a rebentar com substituto isolado", "return encodeURIComponent(seguro);", "return encodeURIComponent(s);"],
  ];
  for (const [nome, de, para] of mutacoes) {
    if (!fonte.includes(de)) {
      falhou++;
      console.log("  FALHA MUTACAO IMPOSSIVEL (o codigo mudou): " + nome);
      continue;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-paleta-mut-"));
    const ficheiro = path.join(dir, "paleta.js");
    fs.writeFileSync(ficheiro, fonte.replace(de, para));
    let apanhada;
    try {
      const mut = await import(pathToFileURL(ficheiro).href + "?m=" + Date.now());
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
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;
