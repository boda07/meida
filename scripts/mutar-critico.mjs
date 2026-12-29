#!/usr/bin/env node
// Mutações automáticas no código crítico.
//
// Troca um sinal (`+`/`-`), um limite (número de uma constante ou comparação)
// ou uma condição (`>=`/`>`, `===`/`!==`, `&&`/`||`, ...) num ficheiro-chave e
// corre os testes que cobrem esse ficheiro. Se algum teste falhar, a mutação
// foi apanhada; se todos passarem, fica registada como buraco.
//
// Os alvos e os testes que os cobrem vivem em `ALVOS`. As mutações são geradas
// a partir do código (sem catálogo de linhas à mão): comentários, strings,
// templates e expressões regulares ficam de fora, para não partir a sintaxe.
//
// O ficheiro real é alterado durante cada mutação e restaurado no `finally`,
// nos sinais e no `exit`. O conteúdo original é guardado em `Buffer` e
// comparado no fim, para garantir que fica byte a byte igual.
//
// Uso:
//   node scripts/mutar-critico.mjs
//   node scripts/mutar-critico.mjs --alvos gostos,metas
//   node scripts/mutar-critico.mjs --max-por-alvo 2 --timeout 30000
//   node scripts/mutar-critico.mjs --lista
//
// Sai com código 1 se alguma mutação sobreviver ou se um ficheiro não ficar
// restaurado. Não entra no `npm test`: corre testes várias vezes e mexe nos
// ficheiros durante a execução.

import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TIMEOUT_PADRAO_MS = 60_000;
const MAX_POR_ALVO_PADRAO = 3;

const script = (arquivo) => ({
  nome: "node scripts/" + arquivo,
  cmd: process.execPath,
  args: [path.join(RAIZ, "scripts", arquivo)],
  cwd: RAIZ,
});

const testeServidor = (arquivo) => ({
  nome: "node --test " + arquivo,
  cmd: process.execPath,
  args: ["--test", arquivo],
  cwd: path.join(RAIZ, "server"),
});

const ALVOS = [
  {
    id: "gostos",
    nome: "Gostos / recomendações (regra pura)",
    ficheiro: "server/src/services/gostos.js",
    testes: [script("testar-podias-gostar.mjs"), testeServidor("test/recomendacoes-gostos.test.js")],
  },
  {
    id: "recomendacoes",
    nome: "Gostos / recomendações (serviço)",
    ficheiro: "server/src/services/recomendacoes.js",
    testes: [testeServidor("test/recomendacoes-gostos.test.js"), script("testar-podias-gostar.mjs")],
  },
  {
    id: "metas",
    nome: "Metas",
    ficheiro: "server/src/metas.js",
    testes: [script("testar-metas.mjs")],
  },
  {
    id: "watchparty",
    nome: "Watch Party",
    ficheiro: "server/src/routes/watchparty.js",
    max: 2,
    testes: [script("testar-watchparty-seguranca.mjs"), script("testar-wp-ip.mjs")],
  },
  {
    id: "proxy-handler",
    nome: "Proxy (handler)",
    ficheiro: "server/src/services/proxy/handler.js",
    max: 2,
    testes: [
      script("testar-proxy.mjs"),
      script("testar-proxy-redirect.mjs"),
      script("testar-atraso-legendas.mjs"),
    ],
  },
  {
    id: "proxy-redirecionamentos",
    nome: "Proxy (redirecionamentos)",
    ficheiro: "server/src/services/proxy/redirecionamentos.js",
    testes: [script("testar-proxy-redirect.mjs")],
  },
  {
    id: "proxy-assinatura",
    nome: "Proxy (assinatura)",
    ficheiro: "server/src/services/proxy/assinatura.js",
    max: 2,
    testes: [script("testar-validade-assinatura.mjs")],
  },
  {
    id: "proxy-ssrf",
    nome: "Proxy (filtro de alvos/SSRF)",
    ficheiro: "server/src/services/proxy/ssrf.js",
    max: 2,
    testes: [script("testar-proxy-redirect.mjs"), script("testar-filtro-alvos.mjs")],
  },
];

/* ------------------------------------------------------------------------- */
/* Argumentos                                                                 */
/* ------------------------------------------------------------------------- */

function lerArgumentos(argv) {
  const opcoes = {
    alvos: null,
    max: null,
    timeout: TIMEOUT_PADRAO_MS,
    lista: false,
    ajuda: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--alvos") {
      opcoes.alvos = String(argv[++i] || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === "--max-por-alvo") {
      opcoes.max = Number(argv[++i]);
    } else if (arg === "--timeout") {
      opcoes.timeout = Number(argv[++i]);
    } else if (arg === "--lista") {
      opcoes.lista = true;
    } else if (arg === "--ajuda" || arg === "-h") {
      opcoes.ajuda = true;
    } else {
      throw new Error("Opção desconhecida: " + arg);
    }
  }
  if (opcoes.max !== null && (!Number.isInteger(opcoes.max) || opcoes.max < 1)) {
    throw new Error("--max-por-alvo tem de ser um inteiro positivo.");
  }
  if (!Number.isFinite(opcoes.timeout) || opcoes.timeout <= 0) {
    throw new Error("--timeout tem de ser um número positivo de milissegundos.");
  }
  return opcoes;
}

function mostrarAjuda() {
  console.log(
    [
      "Mutações automáticas no código crítico.",
      "",
      "Uso:",
      "  node scripts/mutar-critico.mjs [opções]",
      "",
      "Opções:",
      "  --alvos a,b         só estes alvos (" + ALVOS.map((a) => a.id).join(", ") + ")",
      "  --max-por-alvo N    máximo de mutações por ficheiro (por omissão " + MAX_POR_ALVO_PADRAO + ")",
      "  --timeout MS        prazo de cada teste (por omissão " + TIMEOUT_PADRAO_MS + " ms)",
      "  --lista             mostrar as mutações geradas sem correr testes",
      "  --ajuda             esta mensagem",
    ].join("\n")
  );
}

/* ------------------------------------------------------------------------- */
/* Leitura do código: tokens sem comentários, strings, templates nem regex    */
/* ------------------------------------------------------------------------- */

const OPERADORES = [
  ">>>=", "===", "!==", "**=", "&&=", "||=", "??=", "<<=", ">>=", "...",
  "=>", "==", "!=", ">=", "<=", "&&", "||", "??", "?.", "++", "--", "+=", "-=",
  "*=", "/=", "%=", "**", "<<", ">>", ">>>", ">", "<", "=", "!", "+", "-", "*",
  "/", "%", "&", "|", "^", "~", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}",
];

const PALAVRAS_ANTES_DE_REGEX = new Set([
  "return", "throw", "case", "typeof", "instanceof", "in", "of", "new", "delete",
  "void", "yield", "await", "else", "do",
]);

const PALAVRAS_QUE_NAO_TERMINAM_VALOR = new Set([
  "return", "throw", "case", "typeof", "instanceof", "in", "of", "new", "delete",
  "void", "yield", "await", "else", "do", "const", "let", "var", "if", "while",
  "for", "switch", "export", "default", "extends", "function", "class",
]);

function podeSerRegex(tokens) {
  const anterior = tokens[tokens.length - 1];
  if (!anterior) return true;
  if (anterior.type === "op") return anterior.value !== ")" && anterior.value !== "]";
  if (anterior.type === "punct") return ["(", "[", "{", ",", ";", ":", "?"].includes(anterior.value);
  if (anterior.type === "ident") return PALAVRAS_ANTES_DE_REGEX.has(anterior.value);
  return false;
}

function analisar(fonte) {
  const tokens = [];
  let i = 0;
  const n = fonte.length;
  while (i < n) {
    const c = fonte[i];

    if (c === "/" && fonte[i + 1] === "/") {
      i += 2;
      while (i < n && fonte[i] !== "\n" && fonte[i] !== "\r") i++;
      continue;
    }
    if (c === "/" && fonte[i + 1] === "*") {
      i += 2;
      while (i < n && !(fonte[i] === "*" && fonte[i + 1] === "/")) i++;
      i = Math.min(n, i + 2);
      continue;
    }
    if (c === '"' || c === "'") {
      const inicio = i;
      i++;
      while (i < n) {
        if (fonte[i] === "\\") { i += 2; continue; }
        if (fonte[i] === c) { i++; break; }
        if (fonte[i] === "\n" || fonte[i] === "\r") break;
        i++;
      }
      tokens.push({ type: "lit", start: inicio, end: i });
      continue;
    }
    if (c === "`") {
      const inicio = i;
      i++;
      while (i < n) {
        if (fonte[i] === "\\") { i += 2; continue; }
        if (fonte[i] === "`") { i++; break; }
        i++;
      }
      tokens.push({ type: "lit", start: inicio, end: i });
      continue;
    }
    if (c === "/" && podeSerRegex(tokens)) {
      const inicio = i;
      let j = i + 1;
      let emClasse = false;
      let fechou = false;
      while (j < n) {
        const ch = fonte[j];
        if (ch === "\\") { j += 2; continue; }
        if (ch === "\n" || ch === "\r") break;
        if (ch === "[") emClasse = true;
        else if (ch === "]") emClasse = false;
        else if (ch === "/" && !emClasse) { j++; fechou = true; break; }
        j++;
      }
      if (fechou) {
        while (j < n && /[a-z]/i.test(fonte[j])) j++;
        tokens.push({ type: "lit", start: inicio, end: j });
        i = j;
        continue;
      }
      // Barra que não fechou uma regex: é o operador de divisão.
    }
    if (/\s/.test(c)) { i++; continue; }

    if (/[A-Za-z_$]/.test(c)) {
      const inicio = i;
      i++;
      while (i < n && /[A-Za-z0-9_$]/.test(fonte[i])) i++;
      tokens.push({ type: "ident", value: fonte.slice(inicio, i), start: inicio, end: i });
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(fonte[i + 1] || ""))) {
      const inicio = i;
      const resto = fonte.slice(i);
      const m = /^(?:0[xX][0-9a-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|(?:\d[\d_]*(?:\.\d[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?n?)/.exec(resto);
      const bruto = m ? m[0] : c;
      i += bruto.length;
      tokens.push({ type: "num", value: bruto, start: inicio, end: i });
      continue;
    }

    let op = null;
    for (const candidato of OPERADORES) {
      if (fonte.startsWith(candidato, i)) { op = candidato; break; }
    }
    if (op) {
      tokens.push({ type: "op", value: op, start: i, end: i + op.length });
      i += op.length;
    } else {
      tokens.push({ type: "punct", value: c, start: i, end: i + 1 });
      i++;
    }
  }
  return tokens;
}

/* ------------------------------------------------------------------------- */
/* Geração das mutações                                                       */
/* ------------------------------------------------------------------------- */

const COMPARACOES = {
  ">=": ">",
  ">": ">=",
  "<=": "<",
  "<": "<=",
  "===": "!==",
  "!==": "===",
  "==": "!=",
  "!=": "==",
  "&&": "||",
  "||": "&&",
};

const OPERADORES_RELACIONAIS = new Set([">=", ">", "<=", "<", "===", "!==", "==", "!="]);

// Nomes de constantes que são limites/boundaries (não códigos HTTP, status nem
// tempos/tamanhos de cache ou DNS, que uma mutação de ±1 não torna observável).
const NOME_DE_LIMITE =
  /(?:^|_)(?:MAX|MIN|LIMITE|LIMIT|NOTA|ALVO|VALIDADE|TOLERANCIA|PAGINAS|SALTOS|MAXIMO|MINIMO)(?:_|$)/i;

function eNomeDeLimite(nome) {
  if (!nome || /^(?:CACHE_|DNS_)/.test(nome)) return false;
  return NOME_DE_LIMITE.test(nome);
}

function podeTerminarValor(token) {
  if (!token) return false;
  if (token.type === "num" || token.type === "lit") return true;
  if (token.type === "ident") return !PALAVRAS_QUE_NAO_TERMINAM_VALOR.has(token.value);
  return [")", "]", "}", "++", "--"].includes(token.value);
}

function podeComecarValor(token) {
  if (!token) return false;
  if (token.type === "num" || token.type === "lit" || token.type === "ident") return true;
  return ["(", "[", "{", "!", "~"].includes(token.value);
}

function posicaoNaLinha(fonte, pos) {
  let linha = 1;
  let inicio = 0;
  for (let i = 0; i < pos; i++) {
    if (fonte[i] === "\n") { linha++; inicio = i + 1; }
  }
  let fim = fonte.indexOf("\n", pos);
  if (fim < 0) fim = fonte.length;
  return {
    linha,
    coluna: pos - inicio,
    inicio,
    fim,
    antes: fonte.slice(inicio, pos),
    trecho: fonte.slice(inicio, fim).replace(/\r$/, "").trim(),
  };
}

function nomeDaConstante(antes) {
  const m = [...antes.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)].pop();
  return m ? m[1] : null;
}

function gerarMutacoes(fonte) {
  const tokens = analisar(fonte);
  const grupos = { sinal: [], limite: [], condicao: [] };
  const limitesVistos = new Set();

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (token.type === "num") {
      const pos = posicaoNaLinha(fonte, token.start);
      const nome = nomeDaConstante(pos.antes);
      let eLimite = false;
      let chave = null;
      if (eNomeDeLimite(nome)) {
        eLimite = true;
        chave = nome;
      } else {
        const anterior = tokens[i - 1];
        const seguinte = tokens[i + 1];
        if (
          (anterior && anterior.type === "op" && OPERADORES_RELACIONAIS.has(anterior.value)) ||
          (seguinte && seguinte.type === "op" && OPERADORES_RELACIONAIS.has(seguinte.value))
        ) {
          eLimite = true;
        }
      }
      if (!eLimite) continue;
      if (chave) {
        if (limitesVistos.has(chave)) continue;
        limitesVistos.add(chave);
      }
      const valor = Number(String(token.value).replace(/_/g, ""));
      if (!Number.isFinite(valor)) continue;
      grupos.limite.push({
        tipo: "limite",
        inicio: token.start,
        fim: token.end,
        de: token.value,
        para: "(" + token.value + " + 1)",
        linha: pos.linha,
        coluna: pos.coluna,
        trecho: pos.trecho,
      });
      continue;
    }

    if (token.type !== "op") continue;

    if (COMPARACOES[token.value]) {
      const pos = posicaoNaLinha(fonte, token.start);
      grupos.condicao.push({
        tipo: "condicao",
        inicio: token.start,
        fim: token.end,
        de: token.value,
        para: COMPARACOES[token.value],
        linha: pos.linha,
        coluna: pos.coluna,
        trecho: pos.trecho,
      });
      continue;
    }

    if (token.value === "+" || token.value === "-") {
      const anterior = tokens[i - 1];
      const seguinte = tokens[i + 1];
      if (!podeTerminarValor(anterior) || !podeComecarValor(seguinte)) continue;
      const pos = posicaoNaLinha(fonte, token.start);
      grupos.sinal.push({
        tipo: "sinal",
        inicio: token.start,
        fim: token.end,
        de: token.value,
        para: token.value === "+" ? "-" : "+",
        linha: pos.linha,
        coluna: pos.coluna,
        trecho: pos.trecho,
      });
    }
  }

  return grupos;
}

function escolherMutacoes(grupos, maximo) {
  const escolhidas = [];
  const ordem = ["sinal", "limite", "condicao"];
  let volta = 0;
  while (escolhidas.length < maximo) {
    let acrescentou = false;
    for (const tipo of ordem) {
      if (escolhidas.length >= maximo) break;
      const lista = grupos[tipo];
      if (volta < lista.length) {
        escolhidas.push(lista[volta]);
        acrescentou = true;
      }
    }
    if (!acrescentou) break;
    volta++;
  }
  return escolhidas;
}

function descricaoMutacao(m) {
  return (
    m.tipo.padEnd(8) +
    " linha " +
    String(m.linha).padStart(4) +
    ": " +
    m.de +
    " -> " +
    m.para +
    "   | " +
    (m.trecho.length > 95 ? m.trecho.slice(0, 92) + "..." : m.trecho)
  );
}

/* ------------------------------------------------------------------------- */
/* Execução dos testes e restauro                                             */
/* ------------------------------------------------------------------------- */

let filhoAtual = null;
let pendente = null;

function matarArvore(proc) {
  if (!proc || !proc.pid || proc.exitCode !== null) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(proc.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } else {
      try { process.kill(-proc.pid, "SIGKILL"); }
      catch { proc.kill("SIGKILL"); }
    }
  } catch {
    // já morreu
  }
}

function restaurarPendente() {
  if (!pendente) return true;
  const { arquivo, original } = pendente;
  pendente = null;
  try {
    fs.writeFileSync(arquivo, original);
    if (Buffer.compare(fs.readFileSync(arquivo), original) !== 0) {
      throw new Error("o ficheiro não ficou igual depois do restauro");
    }
    return true;
  } catch (e) {
    console.error("ERRO a restaurar " + arquivo + ": " + e.message);
    process.exitCode = 2;
    return false;
  }
}

for (const sinal of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) {
  try {
    process.on(sinal, () => {
      if (filhoAtual) matarArvore(filhoAtual);
      restaurarPendente();
      process.exit(130);
    });
  } catch {
    // SIGHUP/SIGBREAK não existem em todas as plataformas.
  }
}
process.on("exit", () => {
  if (filhoAtual) matarArvore(filhoAtual);
  restaurarPendente();
});
process.on("uncaughtException", (e) => {
  if (filhoAtual) matarArvore(filhoAtual);
  restaurarPendente();
  console.error(e);
  process.exit(1);
});
process.on("unhandledRejection", (e) => {
  if (filhoAtual) matarArvore(filhoAtual);
  restaurarPendente();
  console.error(e);
  process.exit(1);
});

function correrTeste(teste, timeoutMs) {
  return new Promise((resolve) => {
    const filho = spawn(teste.cmd, teste.args, {
      cwd: teste.cwd,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      detached: process.platform !== "win32",
    });
    filhoAtual = filho;
    let saida = "";
    let cortou = false;
    const juntar = (d) => {
      if (saida.length < 20_000) saida += d.toString();
    };
    filho.stdout.on("data", juntar);
    filho.stderr.on("data", juntar);
    const temporizador = setTimeout(() => {
      cortou = true;
      matarArvore(filho);
    }, timeoutMs);
    let terminado = false;
    const acabar = (codigo, sinal) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(temporizador);
      if (filhoAtual === filho) filhoAtual = null;
      resolve({
        ok: !cortou && codigo === 0,
        codigo,
        sinal,
        cortou,
        saida,
      });
    };
    filho.on("error", (e) => {
      juntar(e.message);
      acabar(-1, null);
    });
    filho.on("close", (codigo, sinal) => acabar(codigo, sinal));
  });
}

function ultimasLinhas(texto, max = 8) {
  return String(texto || "")
    .replace(/\r\n/g, "\n")
    .trimEnd()
    .split("\n")
    .slice(-max)
    .join("\n");
}

function duracao(ms) {
  if (ms < 1000) return Math.round(ms) + " ms";
  const s = ms / 1000;
  return s < 60 ? s.toFixed(1) + " s" : Math.floor(s / 60) + " min " + String(Math.round(s % 60)).padStart(2, "0") + " s";
}

async function principal() {
  const opcoes = lerArgumentos(process.argv.slice(2));
  if (opcoes.ajuda) {
    mostrarAjuda();
    return;
  }

  const alvos = opcoes.alvos
    ? opcoes.alvos.map((id) => {
        const alvo = ALVOS.find((a) => a.id === id);
        if (!alvo) throw new Error("Alvo desconhecido: " + id + " (vê --ajuda)");
        return alvo;
      })
    : ALVOS;

  const originais = new Map();
  for (const alvo of alvos) {
    const arquivo = path.join(RAIZ, alvo.ficheiro);
    if (!fs.existsSync(arquivo)) throw new Error("Ficheiro do alvo não existe: " + alvo.ficheiro);
    originais.set(arquivo, fs.readFileSync(arquivo));
  }

  if (opcoes.lista) {
    let total = 0;
    for (const alvo of alvos) {
      const arquivo = path.join(RAIZ, alvo.ficheiro);
      const fonte = originais.get(arquivo).toString("utf8");
      const grupos = gerarMutacoes(fonte);
      const mutacoes = escolherMutacoes(grupos, opcoes.max ?? alvo.max ?? MAX_POR_ALVO_PADRAO);
      console.log("");
      console.log(alvo.nome + "  (" + alvo.ficheiro + ")  [" + alvo.id + "]");
      const totalGrupos = Object.fromEntries(
        Object.entries(grupos).map(([tipo, lista]) => [tipo, lista.length])
      );
      console.log(
        "  candidatos: " +
          Object.entries(totalGrupos)
            .map(([tipo, n]) => tipo + "=" + n)
            .join(", ") +
          "  | escolhidas: " +
          mutacoes.length
      );
      for (const m of mutacoes) console.log("  " + descricaoMutacao(m));
      total += mutacoes.length;
    }
    console.log("");
    console.log("Total: " + total + " mutação(ões) em " + alvos.length + " alvo(s).");
    return;
  }

  const inicio = Date.now();
  console.log("");
  console.log("MUTAÇÕES AUTOMÁTICAS NO CÓDIGO CRÍTICO");
  console.log("  " + alvos.length + " alvo(s), testes de base primeiro");
  console.log("");

  const basePorTeste = new Map();
  for (const alvo of alvos) {
    for (const teste of alvo.testes) {
      const chave = teste.cmd + " " + teste.args.join(" ") + " @ " + teste.cwd;
      if (basePorTeste.has(chave)) continue;
      const t0 = Date.now();
      const r = await correrTeste(teste, opcoes.timeout);
      basePorTeste.set(chave, r);
      console.log(
        "  BASE " + (r.ok ? "OK   " : "FALHA") + " " + teste.nome + " (" + duracao(Date.now() - t0) + ")"
      );
      if (!r.ok) {
        console.log(ultimasLinhas(r.saida));
        console.log("");
        console.log("Testes de base falharam; nenhuma mutação foi aplicada.");
        process.exitCode = 1;
        return;
      }
    }
  }

  console.log("");
  let total = 0;
  let mortas = 0;
  const sobreviventes = [];

  for (const alvo of alvos) {
    const arquivo = path.join(RAIZ, alvo.ficheiro);
    const original = originais.get(arquivo);
    const fonte = original.toString("utf8");
    const grupos = gerarMutacoes(fonte);
    const mutacoes = escolherMutacoes(grupos, opcoes.max ?? alvo.max ?? MAX_POR_ALVO_PADRAO);

    console.log(
      alvo.nome +
        "  (" +
        alvo.ficheiro +
        ")  — " +
        mutacoes.length +
        " mutação(ões): sinal=" +
        grupos.sinal.length +
        ", limite=" +
        grupos.limite.length +
        ", condicao=" +
        grupos.condicao.length
    );

    if (!mutacoes.length) {
      console.log("  (sem mutações aplicáveis)");
      console.log("");
      continue;
    }

    for (const m of mutacoes) {
      total++;
      const mutado = fonte.slice(0, m.inicio) + m.para + fonte.slice(m.fim);
      if (mutado === fonte) {
        console.log("  IGNORADA (não alterou nada)  " + descricaoMutacao(m));
        continue;
      }
      const t0 = Date.now();
      let falha = null;
      let testesPassados = 0;
      let restaurado;
      pendente = { arquivo, original };
      try {
        fs.writeFileSync(arquivo, mutado, "utf8");
        for (const teste of alvo.testes) {
          const r = await correrTeste(teste, opcoes.timeout);
          if (!r.ok) {
            falha = { teste, r };
            break;
          }
          testesPassados++;
        }
      } finally {
        restaurado = restaurarPendente();
      }
      if (!restaurado) throw new Error("restauro falhou em " + alvo.ficheiro);

      if (falha) {
        mortas++;
        const como = falha.r.cortou
          ? "tempo esgotado"
          : "código " + falha.r.codigo;
        console.log(
          "  MORTA     " +
            descricaoMutacao(m) +
            "  [" +
            falha.teste.nome +
            ", " +
            como +
            ", " +
            duracao(Date.now() - t0) +
            "]"
        );
      } else {
        sobreviventes.push({ alvo, m });
        console.log(
          "  SOBREVIVEU " +
            descricaoMutacao(m) +
            "  [" +
            testesPassados +
            " teste(s) passaram, " +
            duracao(Date.now() - t0) +
            "]"
        );
      }
    }
    console.log("");
  }

  let restaurados = true;
  for (const [arquivo, original] of originais) {
    const atual = fs.readFileSync(arquivo);
    if (Buffer.compare(atual, original) !== 0) {
      restaurados = false;
      console.error("ERRO: " + path.relative(RAIZ, arquivo) + " não ficou igual ao original.");
    }
  }

  console.log("RESUMO");
  console.log(
    "  " +
      total +
      " mutação(ões): " +
      mortas +
      " apanhada(s), " +
      sobreviventes.length +
      " sobrevivente(s)  em " +
      duracao(Date.now() - inicio)
  );
  if (sobreviventes.length) {
    console.log("  Buracos (a mutação passou e os testes não a apanharam):");
    for (const { alvo, m } of sobreviventes) {
      console.log("    - [" + alvo.id + "] " + descricaoMutacao(m));
    }
  }
  if (!restaurados) {
    console.log("  ERRO: nem todos os ficheiros foram restaurados.");
    process.exitCode = 2;
  } else {
    console.log("  Todos os ficheiros restaurados byte a byte.");
    if (sobreviventes.length) process.exitCode = 1;
  }
}

principal().catch((e) => {
  restaurarPendente();
  console.error(e);
  process.exitCode = 1;
});
