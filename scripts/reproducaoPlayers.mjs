// Ponte entre a verificacao dos providers e o teste de reproducao real no
// Electron escondido com adblock (`scripts/verificar-reproducao.cjs`).
//
// O Node normal nao consegue criar uma BrowserWindow; por isso o Electron e'
// lancado como processo filho, recebe os alvos num JSON temporario e devolve
// as medicoes noutro JSON. Aqui ficam os alvos (filme 550 + serie 1399 S1E1
// dos iframes nao nativos, mais os leitores nativos Cinejoy e MegaPlay
// com One Piece 21 ep 1) e a aplicacao do veredito puro
// (`vereditoReproducao` em providerRegras.js).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { buildEmbedSources, buildAnimeEmbedSources } from "../server/src/services/providers.js";
import {
  vereditoReproducao,
  REPRODUCAO_MIN_DURACAO_S,
} from "../server/src/services/providerRegras.js";
import { extrairCinejoyNativo } from "../server/src/services/cinejoyNativo.js";
import { extrairMegaPlayNativo } from "../server/src/services/megaplayNativo.js";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_ELECTRON = path.join(RAIZ, "scripts", "verificar-reproducao.cjs");
const require = createRequire(import.meta.url);
const TENTATIVAS_REPRODUCAO = 2;
const PAUSA_REPETICAO_MS = 2000;
const TEMPO_MAX_ALVO_MS = 45000;
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const FILME_TESTE = { tmdb: "550" }; // Fight Club
export const SERIE_TESTE = { tmdb: "1399", season: 1, episode: 1 }; // Game of Thrones S1E1
export const ANIME_TESTE = { mal: "21", anilist: "21", episode: 1, audio: "sub" }; // One Piece ep 1

function normalizarIds(ids) {
  return ids instanceof Set ? ids : Array.isArray(ids) ? new Set(ids) : null;
}

// Alvos de reproducao dos providers de filmes/series que nao sao nativos
// (o nativo de filmes/series tem sonda propria no health-check do servidor).
// `ids` opcional: Set/array de ids para testar so' alguns.
export function alvosFilmesSeries({ ids = null } = {}) {
  const permitidos = ids instanceof Set ? ids : Array.isArray(ids) ? new Set(ids) : null;
  const filmes = buildEmbedSources({ type: "movie", tmdb: FILME_TESTE.tmdb });
  const series = buildEmbedSources({
    type: "tv",
    tmdb: SERIE_TESTE.tmdb,
    season: SERIE_TESTE.season,
    episode: SERIE_TESTE.episode,
  });
  const alvos = [];
  for (const f of filmes) {
    if (f.native) continue;
    if (permitidos && !permitidos.has(f.provider)) continue;
    alvos.push({ id: f.provider, nome: f.name, tipo: "filme", url: f.embedUrl });
    const s = series.find((e) => e.provider === f.provider && !e.native);
    if (s) alvos.push({ id: s.provider, nome: s.name, tipo: "serie", url: s.embedUrl });
  }
  return alvos;
}

// Alvos dos leitores NATIVOS: o mesmo caminho de `/api/nativo` (so' Cinejoy; o
// VidLink saiu do caminho padrao, D-47) e do MegaPlay nativo
// (`/api/anime/megaplay`). O motor Electron recebe o stream ja' extraido e
// toca-o numa pagina local com hls.js.
export function alvosNativos({ ids = null } = {}) {
  const permitidos = normalizarIds(ids);
  const alvos = [];
  const filme = buildEmbedSources({ type: "movie", tmdb: FILME_TESTE.tmdb }).find((f) => f.native);
  const serie = buildEmbedSources({
    type: "tv",
    tmdb: SERIE_TESTE.tmdb,
    season: SERIE_TESTE.season,
    episode: SERIE_TESTE.episode,
  }).find((f) => f.native);
  for (const [tipo, fonte] of [
    ["filme", filme],
    ["serie", serie],
  ]) {
    if (!fonte) continue;
    if (permitidos && !permitidos.has(fonte.provider)) continue;
    alvos.push({
      id: fonte.provider,
      nome: fonte.name,
      tipo,
      url: fonte.embedUrl,
      modo: "nativo",
      nativo: { tipo: "filmeNativo", params: { ...fonte.nativeParams } },
    });
  }
  const anime = buildAnimeEmbedSources(ANIME_TESTE).find((f) => f.native);
  if (anime && (!permitidos || permitidos.has(anime.provider))) {
    alvos.push({
      id: anime.provider,
      nome: anime.name,
      tipo: "anime",
      url: anime.embedUrl,
      modo: "nativo",
      nativo: { tipo: "megaplay", embedUrl: anime.embedUrl, audio: ANIME_TESTE.audio },
    });
  }
  return alvos;
}

// Todos os alvos da reproducao real: iframes nao nativos + leitores nativos.
export function alvosReproducao({ ids = null } = {}) {
  return [...alvosFilmesSeries({ ids }), ...alvosNativos({ ids })];
}

// Caminho do binario do Electron: `MEIDA_ELECTRON` manda; depois o que o
// pacote `electron` instalou; por fim a pasta dist por omissao. Devolve null
// quando nao ha Electron (ex.: `npm ci --ignore-scripts`).
export function encontrarElectron() {
  const escolhido = String(process.env.MEIDA_ELECTRON || "").trim();
  if (escolhido) return fs.existsSync(escolhido) ? escolhido : null;
  const candidatos = [];
  try {
    const p = require("electron");
    if (typeof p === "string") candidatos.push(p);
  } catch {
    // electron sem binario instalado, ou fora do repo
  }
  candidatos.push(
    path.join(
      RAIZ,
      "node_modules",
      "electron",
      "dist",
      process.platform === "win32" ? "electron.exe" : "electron"
    )
  );
  return candidatos.find((p) => p && fs.existsSync(p)) || null;
}

function matarArvore(proc) {
  if (!proc || !proc.pid) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      proc.kill("SIGKILL");
    }
  } catch {
    // ja' morreu
  }
}

// Resumo curto da causa tecnica de uma falha de reproducao (para o motivo, o CLI
// e a sonda). O URL vai sem query string: os CDNs assinam o video com tokens que
// nao devem ir para o relatorio nem para a issue.
// Extrai o stream de um alvo nativo com as MESMAS funcoes do servidor
// (`handlers/play.js`): Cinejoy para filmes/series (sem reserva VidLink, D-47)
// e MegaPlay para anime. Devolve `{ ok, provedor, fonte, detalhe }`.
async function extrairNativo(alvo) {
  const n = alvo?.nativo || {};
  if (n.tipo === "megaplay") {
    let r;
    try {
      r = await extrairMegaPlayNativo({ embedUrl: n.embedUrl || alvo.url, audio: n.audio || "sub" });
    } catch (e) {
      return { ok: false, detalhe: `megaplay: ${e?.message || e}` };
    }
    if (!r?.ok || !r.m3u8) {
      return {
        ok: false,
        detalhe: `megaplay: ${r?.codigo || "sem_video"}${r?.detalhe ? ` (${r.detalhe})` : ""}`,
      };
    }
    return {
      ok: true,
      provedor: "megaplay",
      fonte: { url: r.m3u8, isM3U8: true, referer: "https://megaplay.buzz/" },
      legendas: (r.tracks || []).length,
    };
  }
  const p = n.params || {};
  const params = { type: p.type, tmdb: p.tmdb, season: p.season, episode: p.episode };
  let r;
  try {
    r = await extrairCinejoyNativo(params);
  } catch (e) {
    r = { ok: false, codigo: "sem_video", detalhe: e?.message || String(e) };
  }
  if (!r?.ok || !r.source?.url) {
    const erro = `cinejoy: ${r?.codigo || "sem_video"}${r?.detalhe ? ` (${r.detalhe})` : ""}`;
    return { ok: false, detalhe: erro };
  }
  return {
    ok: true,
    provedor: "cinejoy",
    fonte: { url: r.source.url, isM3U8: Boolean(r.source.isM3U8), referer: r.referer || "" },
    legendas: (r.subtitles || []).length,
  };
}

function resultadoFalhaNativo(alvo, detalhe) {
  const erro = `extracao nativa falhou: ${detalhe}`;
  return {
    ...alvo,
    duracaoS: 0,
    prontoMax: 0,
    avancouS: 0,
    pausado: true,
    erro,
    desafioAntiBot: false,
    videoUrl: "",
    videoHost: "",
    videoHttpStatus: null,
    videoHttpContentType: "",
    videoErroRede: "",
    videoErroMidia: "",
    bloqueados: 0,
    ms: 0,
    ok: false,
    motivo: erro,
  };
}

export function detalheTecnico(r, motivo = "") {
  if (!r || typeof r !== "object") return "";
  const semQuery = (valor) => {
    const s = String(valor || "").trim();
    if (!s) return "";
    const i = s.indexOf("?");
    const j = s.indexOf("#");
    let fim = s.length;
    if (i >= 0) fim = Math.min(fim, i);
    if (j >= 0) fim = Math.min(fim, j);
    return s.slice(0, fim).slice(0, 200);
  };
  const partes = [];
  const url = semQuery(r.videoUrl);
  const host = String(r.videoHost || "").trim();
  if (url) partes.push(`video: ${url}`);
  else if (host) partes.push(`video: ${host}`);
  const status = Number(r.videoHttpStatus);
  const ct = String(r.videoHttpContentType || "").trim();
  if (Number.isFinite(status) && status > 0) {
    partes.push(`HTTP ${status}${ct ? ` (${ct})` : ""}`);
  }
  const rede = String(r.videoErroRede || "").trim();
  if (rede) partes.push(`rede: ${rede}`);
  const midia = String(r.videoErroMidia || "").trim();
  const base = String(motivo || "");
  if (midia && !base.includes(midia)) partes.push(`midia: ${midia}`);
  return partes.join("; ");
}

// Uma falha e' transitoria quando nao ha prova de que o provider mudou ou
// morreu: sem desafio anti-bot, sem resposta HTML/JSON/XML e sem HTTP >= 400
// definitivo (429 pode ser limite temporario). Estes alvos sao repetidos uma
// vez no fim, quando a carga em paralelo baixou.
export function falhaTransitoria(r) {
  if (!r || r.ok) return false;
  if (r.desafioAntiBot) return false;
  const erro = String(r.erro || "");
  if (/URL invalido|URL de video nativo invalido/i.test(erro)) return false;
  const status =
    r.videoHttpStatus === null || r.videoHttpStatus === undefined || r.videoHttpStatus === ""
      ? NaN
      : Number(r.videoHttpStatus);
  if (Number.isFinite(status) && status === 429) return true;
  const ct = String(r.videoHttpContentType || "").toLowerCase();
  if (
    Number.isFinite(status) &&
    status >= 200 &&
    /^(text\/html|application\/json|application\/xml|text\/xml)/.test(ct)
  ) {
    return false;
  }
  if (Number.isFinite(status) && status >= 400) return false;
  return true;
}

function limiteDoMotor(qtdAlvos) {
  return qtdAlvos * TEMPO_MAX_ALVO_MS + 25000;
}

// Corre uma passagem do motor Electron com um perfil temporario proprio. Cada
// passagem escreve ficheiros distintos (trabalho/saida-<sufixo>) e o perfil
// fica dentro da pasta temporaria da chamada.
async function correrElectron(bin, alvosEngine, tmp, sufixo, limite, env) {
  const fTrabalho = path.join(tmp, `trabalho-${sufixo}.json`);
  const fSaida = path.join(tmp, `saida-${sufixo}.json`);
  const perfil = path.join(tmp, `perfil-${sufixo}`);
  fs.mkdirSync(perfil, { recursive: true });
  fs.writeFileSync(
    fTrabalho,
    JSON.stringify(
      { alvos: alvosEngine, duracaoMinimaS: REPRODUCAO_MIN_DURACAO_S },
      null,
      2
    ),
    "utf8"
  );
  const args = [
    SCRIPT_ELECTRON,
    `--trabalho=${fTrabalho}`,
    `--saida=${fSaida}`,
    `--perfil=${perfil}`,
  ];
  const r = await new Promise((resolve) => {
    const proc = spawn(bin, args, {
      cwd: RAIZ,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let saidaPadrao = "";
    let saidaErro = "";
    let esgotou = false;
    let terminado = false;
    const acabar = (codigo, sinal, erro) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(temporizador);
      resolve({ codigo, sinal, erro, esgotou, saidaPadrao, saidaErro });
    };
    const temporizador = setTimeout(() => {
      esgotou = true;
      matarArvore(proc);
    }, limite);
    proc.stdout.on("data", (d) => {
      if (saidaPadrao.length < 8000) saidaPadrao += d.toString();
    });
    proc.stderr.on("data", (d) => {
      if (saidaErro.length < 4000) saidaErro += d.toString();
    });
    proc.on("error", (e) => acabar(null, null, e));
    proc.on("close", (codigo, sinal) => acabar(codigo, sinal, null));
  });
  if (r.esgotou) {
    throw new Error(`tempo esgotado (${Math.round(limite / 1000)}s) a verificar reproducao`);
  }
  if (r.erro) throw new Error(`Electron nao arrancou: ${r.erro.message || r.erro}`);
  if (r.codigo !== 0) {
    const pista = (r.saidaErro || r.saidaPadrao || "").trim().slice(-300);
    throw new Error(`Electron saiu com codigo ${r.codigo}${pista ? `: ${pista}` : ""}`);
  }
  let dados;
  try {
    dados = JSON.parse(fs.readFileSync(fSaida, "utf8"));
  } catch {
    const pista = (r.saidaErro || r.saidaPadrao || "").trim().slice(-300);
    throw new Error(`sem resultado valido do Electron${pista ? `: ${pista}` : ""}`);
  }
  return Array.isArray(dados?.resultados) ? dados.resultados : [];
}

// Corre os alvos no Electron escondido e aplica `vereditoReproducao`.
// Devolve { ok, resultados: [{ ...alvo, duracaoS, prontoMax, avancouS,
// pausado, erro, videoUrl, videoHost, videoHttpStatus, videoHttpContentType,
// videoErroRede, videoErroMidia, ok, motivo, ... }], ms }. Em falha, `motivo`
// leva a causa tecnica de `detalheTecnico`. Lanca erro com `codigo:
// "SEM_ELECTRON"` quando o Electron nao esta instalado.
export async function executarReproducao(alvos, { electron = null, timeoutMs = 0, env = {} } = {}) {
  const lista = Array.isArray(alvos) ? alvos.filter((a) => a && a.url) : [];
  if (!lista.length) return { ok: true, resultados: [], ms: 0 };

  const bin = electron || encontrarElectron();
  if (!bin) {
    const erro = new Error(
      "Electron nao instalado (npm ci na raiz, ou node node_modules/electron/install.js)"
    );
    erro.codigo = "SEM_ELECTRON";
    throw erro;
  }
  if (!fs.existsSync(SCRIPT_ELECTRON)) {
    throw new Error("script do Electron em falta: " + SCRIPT_ELECTRON);
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "meida-reproducao-"));
  const inicio = Date.now();
  try {
    // Extrai primeiro os alvos nativos (a rede/API pode falhar sem Electron).
    // `ordem` mantem o indice original para juntar as medicoes aos alvos.
    const falhasExtracao = new Map();
    const alvosEngine = [];
    for (let i = 0; i < lista.length; i++) {
      const alvo = lista[i];
      if (alvo.modo === "nativo") {
        const ext = await extrairNativo(alvo);
        if (!ext.ok) {
          falhasExtracao.set(i, ext.detalhe);
          continue;
        }
        alvosEngine.push({
          ...alvo,
          ordem: i,
          nativo: { ...alvo.nativo, ...ext.fonte },
          provedor: ext.provedor,
          legendas: ext.legendas,
        });
      } else {
        alvosEngine.push({ ...alvo, ordem: i });
      }
    }
    if (!alvosEngine.length) {
      return {
        ok: false,
        resultados: lista.map((alvo, i) =>
          resultadoFalhaNativo(alvo, falhasExtracao.get(i) || "sem stream")
        ),
        ms: Date.now() - inicio,
      };
    }
    const resultadoDe = (alvo, ordem, bruto, tentativas) => {
      const medicao = bruto
        ? {
            duracaoS: bruto.duracaoS,
            prontoMax: bruto.prontoMax,
            avancouS: bruto.avancouS,
            pausado: bruto.pausado,
            erro: bruto.erro || null,
          }
        : { erro: "o Electron nao devolveu medicao para este alvo" };
      const veredito = vereditoReproducao(medicao);
      const tecnico = veredito.ok ? "" : detalheTecnico(bruto, veredito.motivo);
      const motivo = veredito.ok
        ? null
        : tecnico
          ? `${veredito.motivo || "falha"} — ${tecnico}`
          : veredito.motivo;
      const engineAlvo = alvosEngine.find((x) => Number(x.ordem) === ordem) || null;
      return {
        ...alvo,
        ...(bruto || {}),
        id: alvo.id,
        nome: alvo.nome,
        tipo: alvo.tipo,
        url: alvo.url,
        ...(alvo.modo === "nativo" && engineAlvo?.provedor
          ? { provedor: engineAlvo.provedor, legendas: engineAlvo.legendas }
          : {}),
        ok: veredito.ok,
        motivo,
        tentativas,
      };
    };

    const limitePrimeira = timeoutMs > 0 ? timeoutMs : limiteDoMotor(alvosEngine.length);
    const primeira = await correrElectron(bin, alvosEngine, tmp, "1", limitePrimeira, env);
    const brutosPorOrdem = new Map();
    for (const bruto of primeira) {
      if (bruto && Number.isInteger(bruto.ordem)) brutosPorOrdem.set(bruto.ordem, bruto);
    }
    const resultadosPorOrdem = new Map();
    for (let ordem = 0; ordem < lista.length; ordem++) {
      if (falhasExtracao.has(ordem)) continue;
      resultadosPorOrdem.set(
        ordem,
        resultadoDe(lista[ordem], ordem, brutosPorOrdem.get(ordem) || null, 1)
      );
    }

    // Repete no fim uma vez as falhas transitorias (ex.: pagina lenta ou video
    // que ainda nao tinha carregado quando a sonda correu em paralelo). As
    // falhas definitivas (HTML, HTTP >= 400, desafio anti-bot) nao repetem.
    for (let tentativa = 2; tentativa <= TENTATIVAS_REPRODUCAO; tentativa++) {
      const pendentes = alvosEngine.filter((a) =>
        falhaTransitoria(resultadosPorOrdem.get(a.ordem))
      );
      if (!pendentes.length) break;
      try {
        await esperar(PAUSA_REPETICAO_MS * (tentativa - 1));
        const limite =
          timeoutMs > 0 ? timeoutMs : limiteDoMotor(pendentes.length);
        const extras = await correrElectron(
          bin,
          pendentes,
          tmp,
          `t${tentativa}`,
          limite,
          env
        );
        for (const bruto of extras) {
          if (!bruto || !Number.isInteger(bruto.ordem)) continue;
          const alvo = lista[bruto.ordem];
          if (!alvo) continue;
          resultadosPorOrdem.set(
            bruto.ordem,
            resultadoDe(alvo, bruto.ordem, bruto, tentativa)
          );
        }
      } catch {
        // A repeticao e' uma segunda oportunidade: se o Electron falhar agora,
        // fica o resultado da primeira passagem.
        break;
      }
    }

    const resultados = lista.map((alvo, ordem) => {
      if (falhasExtracao.has(ordem)) {
        return resultadoFalhaNativo(alvo, falhasExtracao.get(ordem));
      }
      return resultadosPorOrdem.get(ordem) || resultadoDe(alvo, ordem, null, 1);
    });
    return {
      ok: resultados.every((x) => x.ok),
      resultados,
      ms: Date.now() - inicio,
    };
  } finally {
    try {
      fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
    } catch {
      // pasta temporaria presa no Windows; o sistema limpa mais tarde
    }
  }
}
