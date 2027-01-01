// Runner dos testes do MEIDA, em tres camadas.
//
//   rapido   — verificacoes locais puras/estaticas: sem servidor, sem browser,
//              sem rede externa e sem build. Segundos, para iterar.
//   servidor — testes do servidor (`node --test`) e integracao local: SQLite
//              temporario, servidor real em porta livre, HTTP local.
//   lento    — rede externa (APIs reais) e browser (fumo Edge/Chrome).
//
// `completo` corre as tres camadas por esta ordem (e' o que o `npm test` e a
// CI correm). Todos os passos antigos continuam aqui, uma vez cada: 111.
//
// Uso:
//   node scripts/testar.mjs                 # completo (rapido + servidor + lento)
//   node scripts/testar.mjs rapido
//   node scripts/testar.mjs servidor
//   node scripts/testar.mjs lento
//   node scripts/testar.mjs servidor lento --continuar
//   node scripts/testar.mjs --lista
//
// Saida: uma linha por passo com o tempo; no fim o resumo por camada e so' as
// falhas, com o fim da saida do passo que falhou. A saida dos passos que passam
// fica escondida (para a ver, correr o script diretamente).
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TIMEOUT_PADRAO_MS = 5 * 60 * 1000;
const LIMITE_SAIDA = 80000;
const CAMADAS_COMPLETO = ["rapido", "servidor", "lento"];

/* ------------------------------------------------------------------------- */
/* Manifesto das camadas                                                     */
/* ------------------------------------------------------------------------- */

function passoScript(arquivo, extra = []) {
  const caminho = path.join(RAIZ, "scripts", arquivo);
  return {
    nome: arquivo,
    cmd: process.execPath,
    args: [caminho, ...extra],
    cwd: RAIZ,
    arquivo: caminho,
  };
}

const RAPIDOS = [
  "testar-adblock.cjs",
  "testar-vidlink-nativo.mjs",
  "testar-cinejoy-nativo.mjs",
  "testar-anilist-cache.mjs",
  "testar-anilist-meta-fallback.mjs",
  "testar-comentarios-fio.mjs",
  "testar-comentarios-render.mjs",
  "testar-atividade.mjs",
  "testar-calendario.mjs",
  "testar-grafico-mensal.mjs",
  "testar-autoplay.mjs",
  "testar-ciclo-electron.mjs",
  "testar-diagnostico-arranque.mjs",
  "testar-ganchos-deps.mjs",
  "testar-solid.mjs",
  "testar-i18n.mjs",
  "auditar-pt-por-traduzir.cjs",
  "testar-erros-servidor.mjs",
  "testar-erros-cliente.mjs",
  "testar-resumir-erros-cliente.mjs",
  "testar-gancho-commit.mjs",
  "testar-mencoes.mjs",
  "testar-presenca-discord.mjs",
  "testar-tempo.mjs",
  "testar-fundo.mjs",
  "testar-acento.mjs",
  "testar-tokens-css.mjs",
  "testar-faixa-perfil.mjs",
  "testar-perfil-privado.mjs",
  "testar-anel-foco.mjs",
  "testar-campo.mjs",
  "testar-botoes.mjs",
  "testar-revisao-apple.mjs",
  "testar-heatmap.mjs",
  "testar-histograma.mjs",
  "testar-serie-stats.mjs",
  "testar-pesquisa.mjs",
  "testar-metas.mjs",
  "testar-notas.mjs",
  "testar-cartao.mjs",
  "testar-timeline.mjs",
  "testar-library-url.mjs",
  "testar-paleta.mjs",
  "testar-creditos-anime.mjs",
  "testar-pessoa.mjs",
  "testar-nav-baixo.mjs",
  "testar-menu-conta.mjs",
  "testar-onboarding.mjs",
  "testar-svg.mjs",
  "testar-proximo-episodio.mjs",
  "testar-destaques.mjs",
  "testar-pular-intro.mjs",
  "testar-recap-player.mjs",
  "testar-legendas.mjs",
  "testar-atraso-legendas.mjs",
  "testar-legendas-proprias.mjs",
  "testar-p2p.mjs",
  "testar-p2p-metadados.mjs",
  "testar-auditor-i18n.mjs",
  "testar-web.mjs",
  "testar-ecra-arranque.mjs",
  "testar-player-fonte.mjs",
  "testar-barra-player.mjs",
  "testar-icone-velocidade.mjs",
  "testar-player-melhorias.mjs",
  "testar-progresso-fim.mjs",
  "testar-hls-attach.mjs",
  "testar-hls-attach-codigo.mjs",
  "testar-fonte-lembrada.mjs",
  "testar-health-nativo.mjs",
  "testar-provider-vidapi.mjs",
  "testar-nativo-motivo.mjs",
  "testar-colecao.mjs",
  "testar-contraste-acento.mjs",
  "testar-podias-gostar.mjs",
  "testar-do-dois.mjs",
  "testar-episodios-anime.mjs",
  "testar-publicar.mjs",
  "testar-idioma-titulos.mjs",
  "testar-ecra-inteiro.mjs",
  "testar-start-pwa.mjs",
  "testar-rows-paginacao.mjs",
  "testar-navegacao-embed.mjs",
  "testar-instancia-unica.mjs",
  "testar-fixtures-externas.mjs",
  "testar-reproducao.mjs",
];

const SERVIDOR_SCRIPTS = [
  "testar-estados.mjs",
  "testar-notificacoes.mjs",
  "testar-cartao-fim.mjs",
  "testar-timeline-fim.mjs",
  "testar-onboarding-fim.mjs",
  "testar-proxy.mjs",
  "testar-stream-portao.mjs",
  "testar-rate-limit.mjs",
  "testar-proxy-seguranca.mjs",
  "testar-subtitles-seguranca.mjs",
  "testar-auth-seguranca.mjs",
  "testar-avatar-listas.mjs",
  "testar-watchparty-seguranca.mjs",
  "testar-rota-async.mjs",
  "testar-validade-assinatura.mjs",
  "testar-proxy-redirect.mjs",
  "testar-filtro-alvos.mjs",
  "testar-trust-proxy.mjs",
  "testar-avatar-etag.mjs",
  "testar-timing-login.mjs",
  "testar-wp-ip.mjs",
  "testar-dias-fuso.mjs",
];

const LENTOS = ["testar-megaplay.mjs", "testar-anikoto.mjs", "testar-fontes-anime.mjs", "testar-fumo-browser.mjs", "testar-pwa-atualizacao.mjs"];

const CAMADAS = {
  rapido: {
    titulo: "verificacoes locais puras/estaticas (sem servidor, browser, rede externa nem build)",
    passos: RAPIDOS.map((arquivo) =>
      arquivo === "testar-i18n.mjs" ? passoScript(arquivo, ["."]) : passoScript(arquivo)
    ),
  },
  servidor: {
    titulo: "node --test do servidor + integracao local (SQLite/HTTP temporarios)",
    passos: [
      {
        nome: "server (node --test)",
        cmd: process.execPath,
        args: ["--test"],
        cwd: path.join(RAIZ, "server"),
      },
      ...SERVIDOR_SCRIPTS.map((arquivo) => passoScript(arquivo)),
    ],
  },
  lento: {
    titulo: "rede externa (APIs reais) e browser (fumo Edge/Chrome)",
    passos: LENTOS.map((arquivo) => passoScript(arquivo)),
  },
};

/* ------------------------------------------------------------------------- */
/* Utilitarios                                                               */
/* ------------------------------------------------------------------------- */

function duracao(ms) {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${String(Math.round(s - m * 60)).padStart(2, "0")} s`;
}

const RE_CORES = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*[A-Za-z]", "g");

function semCores(texto) {
  return texto.replace(RE_CORES, "");
}

function ultimasLinhas(texto, maxLinhas = 45, maxChars = 6000) {
  let linhas = semCores(String(texto || "")).replace(/\r\n/g, "\n").trimEnd().split("\n");
  if (linhas.length > maxLinhas) linhas = linhas.slice(-maxLinhas);
  let saida = linhas.join("\n");
  if (saida.length > maxChars) saida = saida.slice(-maxChars);
  return saida;
}

function matarArvore(proc) {
  if (!proc || !proc.pid || proc.exitCode !== null) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      try {
        process.kill(-proc.pid, "SIGKILL");
      } catch {
        proc.kill("SIGKILL");
      }
    }
  } catch {
    // Ja' morreu.
  }
}

function validarManifesto() {
  const erros = [];
  const nomes = new Set();
  for (const [id, camada] of Object.entries(CAMADAS)) {
    for (const p of camada.passos) {
      if (nomes.has(p.nome)) erros.push(`passo repetido: ${p.nome} (${id})`);
      nomes.add(p.nome);
      if (p.arquivo && !fs.existsSync(p.arquivo)) erros.push(`script em falta: ${p.arquivo}`);
    }
  }
  return erros;
}

function mostrarAjuda() {
  console.log(`Uso: node scripts/testar.mjs [camadas...] [opcoes]

Camadas (omissao: completo):
  rapido     ${CAMADAS.rapido.titulo} — ${CAMADAS.rapido.passos.length} passos
  servidor   ${CAMADAS.servidor.titulo} — ${CAMADAS.servidor.passos.length} passos
  lento      ${CAMADAS.lento.titulo} — ${CAMADAS.lento.passos.length} passos
  completo   rapido + servidor + lento (${CAMADAS_COMPLETO.reduce((n, id) => n + CAMADAS[id].passos.length, 0)} passos)

Opcoes:
  --continuar  nao parar na primeira falha (por omissao para nela)
  --lista      listar os passos de cada camada
  --ajuda      mostrar esta ajuda

Exemplos:
  npm run test:rapido
  npm run test:servidor
  npm run test:completo
  npm test                              # = test:completo`);
}

function mostrarLista() {
  for (const id of CAMADAS_COMPLETO.concat("completo")) {
    const passos = id === "completo" ? CAMADAS_COMPLETO.flatMap((c) => CAMADAS[c].passos) : CAMADAS[id].passos;
    console.log(`${id} (${passos.length}):`);
    for (const p of passos) console.log(`  ${p.nome}`);
  }
}

/* ------------------------------------------------------------------------- */
/* Execucao                                                                  */
/* ------------------------------------------------------------------------- */

let filhoAtual = null;
let interrompido = false;

function aoSinal() {
  interrompido = true;
  if (filhoAtual) matarArvore(filhoAtual);
}

function correrPasso(passo) {
  return new Promise((resolve) => {
    const inicio = process.hrtime.bigint();
    let saida = "";
    let esgotou = false;
    let terminado = false;
    let filho;
    try {
      filho = spawn(passo.cmd, passo.args, {
        cwd: passo.cwd,
        env: { ...process.env },
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
        detached: process.platform !== "win32",
      });
    } catch (e) {
      resolve({ ok: false, codigo: null, sinal: null, ms: 0, saida: String(e?.message || e), erro: true });
      return;
    }
    filhoAtual = filho;
    const juntar = (d) => {
      saida += d.toString();
      if (saida.length > LIMITE_SAIDA) saida = saida.slice(-LIMITE_SAIDA);
    };
    filho.stdout.on("data", juntar);
    filho.stderr.on("data", juntar);
    const tempoLimite = passo.tempoLimiteMs || TIMEOUT_PADRAO_MS;
    const temporizador = setTimeout(() => {
      esgotou = true;
      matarArvore(filho);
    }, tempoLimite);
    const acabar = (codigo, sinal, erro) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(temporizador);
      if (filhoAtual === filho) filhoAtual = null;
      const ms = Number((process.hrtime.bigint() - inicio) / 1000000n);
      const extra = erro
        ? `\n[testar] falha ao arrancar: ${erro.message || erro}`
        : esgotou
          ? `\n[testar] tempo esgotado (${duracao(tempoLimite)}); processo terminado`
          : "";
      resolve({
        ok: !erro && !esgotou && !interrompido && codigo === 0,
        codigo,
        sinal,
        ms,
        saida: saida + extra,
        tempoEsgotado: esgotou,
        erro: Boolean(erro),
        interrompido,
      });
    };
    filho.on("error", (e) => acabar(null, null, e));
    filho.on("close", (codigo, sinal) => acabar(codigo, sinal));
  });
}

function motivoFalha(res) {
  if (res.tempoEsgotado) return "tempo esgotado";
  if (res.erro) return "nao arrancou";
  if (res.interrompido) return "interrompido";
  if (res.sinal) return `sinal ${res.sinal}`;
  return `exit ${res.codigo}`;
}

async function principal() {
  const argv = process.argv.slice(2);
  const opcoesValidas = new Set(["--ajuda", "-h", "--lista", "--continuar"]);
  const idsValidos = new Set([...CAMADAS_COMPLETO, "completo"]);
  const desconhecidos = argv.filter((a) => (a.startsWith("-") ? !opcoesValidas.has(a) : !idsValidos.has(a)));
  if (desconhecidos.length) {
    console.error(`[testar] opcao/camada desconhecida: ${desconhecidos.join(", ")}`);
    console.error("[testar] usar --ajuda para ver as camadas e opcoes.");
    process.exitCode = 2;
    return;
  }
  if (argv.includes("--ajuda") || argv.includes("-h")) {
    mostrarAjuda();
    return;
  }
  if (argv.includes("--lista")) {
    mostrarLista();
    return;
  }
  const continuar = argv.includes("--continuar");
  const erros = validarManifesto();
  if (erros.length) {
    console.error("[testar] manifesto invalido:");
    for (const e of erros) console.error("  - " + e);
    process.exitCode = 2;
    return;
  }

  let pedidas = argv.filter((a) => !a.startsWith("-"));
  if (pedidas.length === 0 || pedidas.includes("completo")) pedidas = [...CAMADAS_COMPLETO];
  pedidas = [...new Set(pedidas)];

  const totalPedido = pedidas.reduce((n, id) => n + CAMADAS[id].passos.length, 0);
  console.log(`[testar] ${totalPedido} passos em ${pedidas.length} camada(s): ${pedidas.join(" + ")}`);

  process.on("SIGINT", aoSinal);
  process.on("SIGTERM", aoSinal);

  const resumos = [];
  const falhas = [];
  let totalOk = 0;
  let totalMs = 0;

  try {
    for (const id of pedidas) {
      const camada = CAMADAS[id];
      const largura = Math.max(20, ...camada.passos.map((p) => p.nome.length));
      console.log("");
      console.log(`== ${id}: ${camada.passos.length} passos — ${camada.titulo} ==`);
      const resumo = { id, ok: 0, falhas: 0, ms: 0, parou: false };
      resumos.push(resumo);
      for (const passo of camada.passos) {
        const res = await correrPasso(passo);
        resumo.ms += res.ms;
        totalMs += res.ms;
        if (res.ok) {
          resumo.ok++;
          totalOk++;
          console.log(`  OK    ${passo.nome.padEnd(largura)}  ${duracao(res.ms)}`);
        } else {
          resumo.falhas++;
          falhas.push({ camada: id, passo: passo.nome, ...res });
          console.log(
            `  FALHA ${passo.nome.padEnd(largura)}  ${duracao(res.ms)}  (${motivoFalha(res)})`
          );
          if (interrompido || !continuar) {
            resumo.parou = true;
            break;
          }
        }
      }
      if (resumo.parou && !continuar) break;
      if (interrompido) break;
    }
  } finally {
    process.removeListener("SIGINT", aoSinal);
    process.removeListener("SIGTERM", aoSinal);
  }

  if (falhas.length) {
    console.log("");
    console.log(`Falhas (${falhas.length}):`);
    falhas.forEach((f, i) => {
      console.log("");
      console.log(`[${i + 1}] ${f.passo} — ${f.camada}, ${motivoFalha(f)}, ${duracao(f.ms)}`);
      const cauda = ultimasLinhas(f.saida);
      if (cauda) {
        for (const linha of cauda.split("\n")) console.log("    " + linha);
      } else {
        console.log("    (sem saida)");
      }
    });
  }

  console.log("");
  console.log("Resumo:");
  for (const r of resumos) {
    const nota = r.falhas ? (r.parou ? "  (parou nesta camada)" : "") : "";
    console.log(
      `  ${r.id.padEnd(9)} ${String(r.ok).padStart(2)} OK  ${String(r.falhas).padStart(2)} falha(s)  ${duracao(r.ms).padStart(10)}${nota}`
    );
  }
  const executados = totalOk + falhas.length;
  if (executados < totalPedido) {
    console.log(`  Nao corridos: ${totalPedido - executados} (parou na primeira falha; usar --continuar para correr o resto)`);
  }
  const verbo = falhas.length === 1 ? "falha" : "falhas";
  console.log(`  Total: ${totalOk} OK, ${falhas.length} ${verbo} em ${duracao(totalMs)}`);
  if (interrompido) {
    console.log("  Interrompido por sinal.");
    process.exitCode = 130;
  } else {
    process.exitCode = falhas.length ? 1 : 0;
  }
}

principal().catch((e) => {
  console.error("[testar] erro inesperado: " + (e?.stack || e));
  process.exitCode = 1;
});
