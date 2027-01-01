const fs = require("node:fs");
const path = require("node:path");
const { performance } = require("node:perf_hooks");

const LIMITE_MS = 90_000;
const EVENTOS_WEB = new Set(["frontend-inicio", "frontend-react", "home-filas", "home-capas", "home-erro"]);
const PEDIDOS_WEB = new Set([
  "catalog", "discover", "logo", "season", "health", "auth/me",
  "library", "library/suggestions", "progress", "notifications/unread",
]);

function diagnosticoArranque(pasta) {
  const inicio = performance.timeOrigin;
  const pendentes = [];
  let aEscrever = false;
  let ficheiro;

  function escrever() {
    if (aEscrever || !pendentes.length) return;
    aEscrever = true;
    fs.appendFile(ficheiro, pendentes.splice(0).join(""), () => {
      aEscrever = false;
      escrever();
    });
  }

  function abrir() {
    try {
      fs.mkdirSync(pasta, { recursive: true });
      ficheiro = path.join(pasta, `tempos-arranque-${Math.round(inicio)}-${process.pid}.jsonl`);
      return {
        MEIDA_TEMPOS_ARRANQUE_FICHEIRO: ficheiro,
        MEIDA_TEMPOS_ARRANQUE_ORIGEM: String(inicio),
      };
    } catch {
      return {};
    }
  }

  function registar(processo, evento, ms, extra) {
    if (!ficheiro || ms < 0 || ms > LIMITE_MS || performance.now() > LIMITE_MS) return;
    pendentes.push(JSON.stringify({ processo, evento, ms: Math.round(ms * 10) / 10, ...extra }) + "\n");
    escrever();
  }

  function marcar(evento, extra) {
    registar("electron", evento, performance.now(), extra);
  }

  // O renderer apenas pode enviar nomes fixos e valores numéricos. Nunca
  // persistir URLs, parâmetros, headers, mensagens de erro ou conteúdo.
  let pedidos = 0;
  const eventosWebRegistados = new Set();
  function receberWeb({ evento, epoch, pedido, destino, duracao, status } = {}) {
    if (typeof epoch !== "number" || !Number.isFinite(epoch)) return;
    const ms = epoch - inicio;
    if (ms < 0 || ms > performance.now() + 10) return;
    if (EVENTOS_WEB.has(evento) && !eventosWebRegistados.has(evento)) {
      eventosWebRegistados.add(evento);
      registar("frontend", evento, ms);
    }
    if (evento !== "pedido" || pedidos >= 150 || !PEDIDOS_WEB.has(pedido) ||
        (destino !== "local" && destino !== "remoto") || !Number.isFinite(duracao) ||
        duracao < 0 || duracao > ms || !Number.isInteger(status) || status < 0 || status > 599) return;
    pedidos++;
    registar("frontend", evento, ms, { pedido, destino, duracao_ms: Math.round(duracao * 10) / 10, status });
  }

  return { abrir, marcar, receberWeb };
}

module.exports = { diagnosticoArranque };
