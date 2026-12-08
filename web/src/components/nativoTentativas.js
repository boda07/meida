// Regras da nova tentativa do player nativo.
//
// O nativo depende de servidores externos que caem e voltam: um erro de rede
// nao e' definitivo, e a app deve voltar a tentar em vez de ficar no iframe
// para sempre. Ja' um titulo que o extractor nao conhece (`sem_data_id`) ou um
// URL invalido nao mudam com o tempo — repetir so' gasta pedidos.
//
// Fica num ficheiro proprio (e nao dentro do gancho) para ser testavel sem
// React e para o gancho ter uma so' responsabilidade: pedir e guardar estado.

export const ESPERAS_MS = [2000, 5000, 10000, 20000, 30000];

const PERMANENTES = new Set(["sem_data_id", "url_invalido"]);

export function deveRetentar(codigo) {
  return !PERMANENTES.has(String(codigo || ""));
}

export function esperaTentativa(n) {
  const i = Math.max(0, Number(n) | 0);
  return ESPERAS_MS[Math.min(i, ESPERAS_MS.length - 1)];
}
