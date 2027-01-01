import { appendFile } from "node:fs";
import { performance } from "node:perf_hooks";

const ficheiro = process.env.MEIDA_TEMPOS_ARRANQUE_FICHEIRO;
const origem = Number(process.env.MEIDA_TEMPOS_ARRANQUE_ORIGEM);
export const medirArranqueBackend = Boolean(ficheiro && Number.isFinite(origem));
const desvio = performance.timeOrigin - origem;
const pendentes = [];
let aEscrever = false;

function escrever() {
  if (aEscrever || !pendentes.length) return;
  aEscrever = true;
  appendFile(ficheiro, pendentes.splice(0).join(""), () => {
    aEscrever = false;
    escrever();
  });
}

export function marcarBackend(evento, extra) {
  if (!medirArranqueBackend) return;
  const ms = desvio + performance.now();
  if (ms < 0 || ms > 90_000) return;
  pendentes.push(JSON.stringify({ processo: "backend", evento, ms: Math.round(ms * 10) / 10, ...extra }) + "\n");
  escrever();
}

if (medirArranqueBackend) {
  const { user, system } = process.cpuUsage();
  marcarBackend("backend-js-inicio", {
    processo_ms: Math.round(performance.now() * 10) / 10,
    bootstrap_ms: Math.round(performance.nodeTiming.bootstrapComplete * 10) / 10,
    cpu_ms: Math.round((user + system) / 100) / 10,
  });
}
