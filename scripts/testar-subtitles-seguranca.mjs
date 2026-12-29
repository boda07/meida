// Seguranca do `/api/subtitles/vtt`: assinatura e IP privado bloqueado.
// Arranca o servidor com `MEIDA_PROXY_SECRET` fixo e usa o mesmo segredo no
// teste para assinar URLs — igual ao que `buildSubtitleVttUrl` faz no servidor.
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import fs from "node:fs";

const RAIZ = path.join(process.cwd());
const SEGREDO = "teste-seguro-proxy-12345";

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) { ok++; console.log("  OK    " + nome); }
  else { falhou++; console.log("  FALHA " + nome + (extra ? "  ->  " + extra : "")); }
}

// A chave de assinatura e' derivada no arranque do modulo, por isso a env
// tem de estar posta ANTES deste import — e o servidor filho recebe a mesma.
process.env.MEIDA_PROXY_SECRET = SEGREDO;
const { assinar } = await import(
  pathToFileURL(path.join(RAIZ, "server", "src", "services", "proxy.js")).href
);

function vttUrl(targetUrl, adulterarSig = false, ts = String(Date.now())) {
  const p = new URLSearchParams({ url: targetUrl, ts });
  p.set("sig", adulterarSig ? "0".repeat(64) : assinar(targetUrl, ts));
  return `/api/subtitles/vtt?${p.toString()}`;
}

const { portaTemporaria } = await import("./porta-livre.mjs");
const PORTA = await portaTemporaria();
const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-test-subtitles-"));
const { spawn } = await import("node:child_process");
const filho = spawn(process.execPath, [path.join(RAIZ, "server", "src", "index.js")], {
  cwd: RAIZ,
  env: { ...process.env, PORT: String(PORTA), DB_DIR: dbDir, HOST: "127.0.0.1", MEIDA_PROXY_SECRET: SEGREDO },
  stdio: ["ignore", "pipe", "pipe"],
});
let servidorMorto = false;
filho.on("exit", (codigo) => { if (codigo !== 0) servidorMorto = codigo; });

try {
  let acordou = false;
  for (let n = 0; n < 60 && !acordou; n++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORTA}/api/health`, { signal: AbortSignal.timeout(1000) });
      acordou = r.ok;
    } catch { /* ainda nao esta' a la */ }
    if (!acordou) await new Promise((r) => setTimeout(r, 250));
  }
  ok_("o servidor arranca e responde a /api/health", acordou, servidorMorto ? "morreu com " + servidorMorto : "");

  if (acordou) {
    const pedir = (p, opcoes = {}) =>
      fetch(`http://127.0.0.1:${PORTA}${p}`, { signal: AbortSignal.timeout(10000), ...opcoes });

    console.log("");
    console.log("  1) sem assinatura -> 403");
    const semSig = await pedir("/api/subtitles/vtt?url=" + encodeURIComponent("https://example.com/legenda.vtt"));
    ok_("URL sem assinatura e' rejeitada com 403", semSig.status === 403, "status " + semSig.status);

    console.log("");
    console.log("  2) assinatura valida -> nao e' 403 (busca a legenda, ou falha de rede do alvo)");
    const valido = await pedir(vttUrl("https://example.com/legenda.vtt"));
    ok_("URL assinada nao e' bloqueada com 403", valido.status !== 403, "status " + valido.status);

    console.log("");
    console.log("  3) assinatura adulterada -> 403");
    const adulterada = await pedir(vttUrl("https://example.com/legenda.vtt", true));
    ok_("assinatura adulterada e' rejeitada com 403", adulterada.status === 403, "status " + adulterada.status);

    console.log("");
    console.log("  4) IP privado (127.0.0.1) com assinatura valida -> 403");
    const privado = await pedir(vttUrl("http://127.0.0.1/legenda.vtt"));
    ok_("IP privado e' rejeitado com 403", privado.status === 403, "status " + privado.status);

    console.log("");
    console.log("  5) o servidor nao morreu a meio do teste", !servidorMorto, servidorMorto ? "morreu com " + servidorMorto : "");
  }
} finally {
  // Matar, ESPERAR pela saida, e so' entao apagar. Com `process.exit()` logo a
  // seguir, o Windows por vezes aborta com `Assertion failed: !(handle->flags &
  // UV_HANDLE_CLOSING)` do libuv: o processo sai com handles do filho ainda a
  // fechar. Vi isto acontecer uma vez em cinco corridas.
  try { filho.kill(); } catch { /* ja parado */ }
  const jaSaiu = () => filho.exitCode !== null || filho.signalCode !== null;
  if (!jaSaiu()) {
    await Promise.race([
      new Promise((r) => filho.once("exit", r)),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
  }
  try { fs.rmSync(dbDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* ja foi */ }
  // Esperar pelo `exit` nao chega: os pipes do filho ainda estao a fechar e o
  // `process.exit()` a seguir faz o Windows abortar com `Assertion failed:
  // !(handle->flags & UV_HANDLE_CLOSING)` do libuv. Por isso: destruir os
  // pipes, largar o filho e sair com `exitCode`.
  try { filho.stdout?.destroy(); filho.stderr?.destroy(); filho.removeAllListeners(); filho.unref(); } catch { /* ja fechado */ }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;