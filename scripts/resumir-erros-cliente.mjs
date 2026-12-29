// Le o log JSONL do servidor e resume os erros de cliente (tag `cliente`).
//
// Uso:
//   node scripts/resumir-erros-cliente.mjs
//   node scripts/resumir-erros-cliente.mjs server/data/logs/2026-12-29.log
//   node scripts/resumir-erros-cliente.mjs server/data/logs --todos
//   node scripts/resumir-erros-cliente.mjs --json
//
// Sem caminho: usa `<DB_DIR>/logs` (ou `server/data/logs`) e o ultimo `.log`.
// Agrupa por tipo, rota e mensagem; mostra contagem, ultima hora, nome do erro
// e origem (quando existirem). Nao altera nem apaga nenhum ficheiro.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PADRAO = path.join(
  process.env.DB_DIR ? path.resolve(process.env.DB_DIR) : path.join(RAIZ, "server", "data"),
  "logs"
);

function textoOuVazio(v) {
  return typeof v === "string" ? v.trim() : "";
}

function horaCurta(iso) {
  // O log grava `YYYY-MM-DDTHH:MM:SS.mmm` em hora local; mostrar so' HH:MM:SS.
  const m = /T(\d{2}:\d{2}:\d{2})/.exec(String(iso || ""));
  return m ? m[1] : "";
}

/**
 * Texto JSONL -> resumo dos registos com `tag === "cliente"`.
 * Devolve `{ total, invalidas, grupos }`, com os grupos ordenados por contagem
 * (maior primeiro) e, em empate, por tipo/rota/mensagem.
 */
export function resumirErrosCliente(texto) {
  const grupos = new Map();
  let total = 0;
  let invalidas = 0;

  for (const linha of String(texto || "").split(/\r?\n/)) {
    if (!linha.trim()) continue;
    let entrada;
    try {
      entrada = JSON.parse(linha);
    } catch {
      invalidas++;
      continue;
    }
    if (!entrada || typeof entrada !== "object" || entrada.tag !== "cliente") continue;
    total++;

    const meta = entrada.meta && typeof entrada.meta === "object" ? entrada.meta : {};
    const tipo = textoOuVazio(meta.tipo) || "erro";
    const rota = textoOuVazio(meta.rota) || "/";
    const mensagem = textoOuVazio(meta.mensagem) || "(sem mensagem)";
    const nome = textoOuVazio(meta.nome) || "Error";
    const origem = textoOuVazio(meta.origem);
    const chave = JSON.stringify([tipo, rota, mensagem, nome]);
    let g = grupos.get(chave);
    if (!g) {
      g = { tipo, rota, mensagem, nome, origem: "", contagem: 0, ultima: "" };
      grupos.set(chave, g);
    }
    g.contagem++;
    if (origem) g.origem = origem; // guarda a origem mais recente
    const t = textoOuVazio(entrada.t) || textoOuVazio(entrada.time);
    if (t && t >= g.ultima) g.ultima = t;
  }

  const lista = [...grupos.values()].sort(
    (a, b) =>
      b.contagem - a.contagem ||
      a.tipo.localeCompare(b.tipo) ||
      a.rota.localeCompare(b.rota) ||
      a.mensagem.localeCompare(b.mensagem) ||
      a.nome.localeCompare(b.nome)
  );
  return { total, invalidas, grupos: lista };
}

/** Imprime o resumo em arvore: tipo -> rota -> mensagem. */
export function formatarResumo(resumo, ficheiros = []) {
  const linhas = [];
  if (ficheiros.length) {
    linhas.push(`Log: ${ficheiros.join(", ")}`);
  }
  if (!resumo.total) {
    linhas.push("Sem erros de cliente no log.");
    if (resumo.invalidas) linhas.push(`(${resumo.invalidas} linha(s) invalida(s) ignorada(s))`);
    return linhas.join("\n");
  }
  linhas.push(`${resumo.total} erro(s) de cliente em ${resumo.grupos.length} grupo(s):`);
  const tipos = new Map();
  for (const g of resumo.grupos) {
    if (!tipos.has(g.tipo)) tipos.set(g.tipo, new Map());
    const rotas = tipos.get(g.tipo);
    if (!rotas.has(g.rota)) rotas.set(g.rota, []);
    rotas.get(g.rota).push(g);
  }
  for (const [tipo, rotas] of tipos) {
    const nTipo = [...rotas.values()].flat().reduce((n, g) => n + g.contagem, 0);
    linhas.push("");
    linhas.push(`  ${tipo} — ${nTipo}`);
    for (const [rota, lista] of rotas) {
      const nRota = lista.reduce((n, g) => n + g.contagem, 0);
      linhas.push(`    ${rota} — ${nRota}`);
      for (const g of lista) {
        const extra = [];
        const hora = horaCurta(g.ultima);
        if (hora) extra.push(`ultima ${hora}`);
        if (g.origem) extra.push(g.origem);
        linhas.push(`      ${g.contagem}x  ${g.nome}: ${g.mensagem}`);
        if (extra.length) linhas.push(`           ${extra.join(" · ")}`);
      }
    }
  }
  if (resumo.invalidas) linhas.push("", `(${resumo.invalidas} linha(s) invalida(s) ignorada(s))`);
  return linhas.join("\n");
}

function listarLogs(dir, todos) {
  const nomes = fs
    .readdirSync(dir)
    .filter((n) => n.endsWith(".log"))
    .sort();
  if (!nomes.length) return [];
  const escolhidos = todos ? nomes : [nomes[nomes.length - 1]];
  return escolhidos.map((n) => path.join(dir, n));
}

function ajuda() {
  console.log(`Uso: node scripts/resumir-erros-cliente.mjs [caminho] [--todos] [--json]

  caminho   ficheiro .log ou pasta de logs (omissao: ${path.relative(RAIZ, PADRAO)} ou <DB_DIR>/logs)
  --todos   numa pasta, ler todos os .log em vez de so' o mais recente
  --json    imprimir o resumo em JSON (para scripts)
  --ajuda   mostrar esta ajuda`);
}

function principal() {
  const args = process.argv.slice(2);
  if (args.includes("--ajuda") || args.includes("-h")) {
    ajuda();
    return;
  }
  const todos = args.includes("--todos");
  const comoJson = args.includes("--json");
  const conhecidas = new Set(["--todos", "--json", "--ajuda", "-h"]);
  const posicionais = args.filter((a) => !a.startsWith("-"));
  const desconhecidas = args.filter((a) => a.startsWith("-") && !conhecidas.has(a));
  if (desconhecidas.length || posicionais.length > 1) {
    console.error("Opcao/caminho invalido. Usa --ajuda.");
    process.exitCode = 2;
    return;
  }

  const alvo = posicionais[0] ? path.resolve(process.cwd(), posicionais[0]) : PADRAO;
  let ficheiros;
  try {
    const stat = fs.statSync(alvo);
    if (stat.isDirectory()) ficheiros = listarLogs(alvo, todos);
    else ficheiros = [alvo];
  } catch {
    console.error(`Nao encontrei o log: ${alvo}`);
    process.exitCode = 1;
    return;
  }
  if (!ficheiros.length) {
    console.error(`Sem ficheiros .log em: ${alvo}`);
    process.exitCode = 1;
    return;
  }

  let texto = "";
  for (const f of ficheiros) texto += fs.readFileSync(f, "utf8").replace(/\s*$/, "") + "\n";
  const resumo = resumirErrosCliente(texto);
  if (comoJson) {
    console.log(JSON.stringify({ ficheiros, ...resumo }, null, 2));
  } else {
    console.log(formatarResumo(resumo, ficheiros.map((f) => path.relative(RAIZ, f) || f)));
  }
}

const executadoDiretamente =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (executadoDiretamente) principal();
