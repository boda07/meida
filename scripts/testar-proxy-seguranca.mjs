// Seguranca do `/api/proxy`: assinatura, IP privado bloqueado, redirect manual.
// Arranca o servidor com `MEIDA_PROXY_SECRET` fixo e assina os URLs com o
// `assinar` do proprio servidor — nao com uma copia do HMAC (quando a chave
// passou a ser derivada, os dois testes que a reimplementavam partiram ao
// mesmo tempo sem dar erro).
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

function proxyUrl(targetUrl, adulterarSig = false, ts = String(Date.now())) {
  const p = new URLSearchParams({ url: targetUrl, ts });
  p.set("sig", adulterarSig ? "0".repeat(64) : assinar(targetUrl, ts));
  return `/api/proxy?${p.toString()}`;
}

const { portaTemporaria } = await import("./porta-livre.mjs");
const PORTA = await portaTemporaria();
const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), "meida-test-proxy-"));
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
    const semSig = await pedir("/api/proxy?url=" + encodeURIComponent("https://example.com/"));
    ok_("URL sem assinatura e' rejeitada com 403", semSig.status === 403, "status " + semSig.status);

    console.log("");
    console.log("  2) assinatura valida -> busca o alvo");
    const valido = await pedir(proxyUrl("https://example.com/"));
    const corpo = await valido.text();
    ok_("URL assinada devolve o conteudo (200)", valido.status === 200 && corpo.includes("example"), "status " + valido.status + " corpo=" + JSON.stringify(corpo.slice(0, 40)));

    console.log("");
    console.log("  3) assinatura adulterada -> 403");
    const adulterada = await pedir(proxyUrl("https://example.com/", true));
    ok_("assinatura adulterada e' rejeitada com 403", adulterada.status === 403, "status " + adulterada.status);

    console.log("");
    console.log("  4) assinatura antiga ainda dentro da validade -> 200");
    // `rewritePlaylist` assina os segmentos uma vez, quando a playlist e'
    // lida, e um leitor de VOD nao a volta a ler. Por isso a validade tem de
    // ser uma SESSAO INTEIRA e nao um pedido: com 10 minutos, um filme de 3
    // horas partia a meio. Este teste afirmava o contrario (20 min -> 403) e
    // por isso fixava o bug.
    const onzeMin = await pedir(proxyUrl("https://example.com/", false, String(Date.now() - 11 * 60 * 1000)));
    ok_("assinatura de ha 11 min ainda e' aceite", onzeMin.status === 200, "status " + onzeMin.status);
    const tresHoras = await pedir(proxyUrl("https://example.com/", false, String(Date.now() - 3 * 60 * 60 * 1000)));
    ok_("assinatura de ha 3 horas ainda e' aceite", tresHoras.status === 200, "status " + tresHoras.status);

    console.log("");
    console.log("  4b) assinatura fora da validade (13 h) -> 403");
    const expirado = await pedir(proxyUrl("https://example.com/", false, String(Date.now() - 13 * 60 * 60 * 1000)));
    ok_("assinatura expirada e' rejeitada com 403", expirado.status === 403, "status " + expirado.status);

    console.log("");
    console.log("  4c) assinatura com ts no futuro -> 403");
    const futuro = await pedir(proxyUrl("https://example.com/", false, String(Date.now() + 60 * 60 * 1000)));
    ok_("ts no futuro e' rejeitado com 403", futuro.status === 403, "status " + futuro.status);

    console.log("");
    console.log("  5) IP privado (127.0.0.1) com assinatura valida -> 403");
    const privado = await pedir(proxyUrl("http://127.0.0.1/"));
    ok_("IP privado e' rejeitado com 403", privado.status === 403, "status " + privado.status);
    const corpoPrivado = await privado.text().catch(() => "");
    ok_("motivo menciona endereco interno", /endereco interno/.test(corpoPrivado), corpoPrivado);

    console.log("");
    console.log("  6) outros IPs privados tambem bloqueados");
    for (const alvo of ["http://10.0.0.1/", "http://192.168.1.1/", "http://172.16.0.1/", "http://169.254.169.254/"]) {
      const r = await pedir(proxyUrl(alvo));
      ok_("bloqueia " + alvo, r.status === 403, "status " + r.status);
    }

    console.log("");
    console.log("  7) host externo nao e' bloqueado (solta por diante)");
    const externo = await pedir(proxyUrl("https://example.com/"));
    ok_("host externo funciona", externo.status === 200, "status " + externo.status);

    ok_("o servidor nao morreu a meio do teste", !servidorMorto, servidorMorto ? "morreu com " + servidorMorto : "");
  }
} finally {
  try { filho.kill(); } catch { /* ja parado */ }
  // Matar, esperar pela saida, destruir os pipes e so' entao apagar. Sair com
  // `process.exit()` enquanto o filho/pipes fecham aborta o Windows com
  // `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` do libuv.
  const jaSaiu = () => filho.exitCode !== null || filho.signalCode !== null;
  if (!jaSaiu()) {
    await Promise.race([
      new Promise((r) => filho.once("exit", r)),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
  }
  try { filho.stdout?.destroy(); filho.stderr?.destroy(); filho.removeAllListeners(); filho.unref(); } catch { /* ja fechado */ }
  try { fs.rmSync(dbDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* ja foi */ }
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exitCode = falhou ? 1 : 0;