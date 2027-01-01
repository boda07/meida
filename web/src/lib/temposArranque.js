const PEDIDOS = new Set([
  "catalog", "discover", "logo", "season", "health", "auth/me",
  "library", "library/suggestions", "progress", "notifications/unread",
]);

export function diagnosticoArranqueAtivo() {
  return typeof window !== "undefined" && window.location.pathname === "/" &&
    typeof window.electronAPI?.registarArranque === "function" && performance.now() < 90_000;
}

export function marcarArranque(evento, dados) {
  if (!diagnosticoArranqueAtivo()) return;
  try {
    window.electronAPI.registarArranque({ evento, epoch: performance.timeOrigin + performance.now(), ...dados });
  } catch {
    // O diagnóstico não deve afetar a aplicação se o IPC estiver indisponível.
  }
}

export function medirPedidoArranque(path, url) {
  if (!diagnosticoArranqueAtivo()) return null;
  const pedido = path.slice("/api/".length);
  if (!PEDIDOS.has(pedido)) return null;
  const inicio = performance.now();
  const local = window.MEIDA_API_BASE || window.location.origin;
  const destino = url.origin === URL.parse(local, window.location.origin)?.origin ? "local" : "remoto";
  return (status) => marcarArranque("pedido", { pedido, destino, status, duracao: performance.now() - inicio });
}
