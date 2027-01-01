function dataValida(valor) {
  if (!valor) return null;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function entradasDiario(items) {
  return items.flatMap((item) => {
    const inicio = item.type === "movie" ? null : dataValida(item.startedAt);
    const fim = item.status === "finished" ? dataValida(item.finishedAt) : null;
    const eventos = [];
    if (inicio) eventos.push({ item, data: inicio, evento: "inicio" });
    if (item.status === "finished") eventos.push({ item, data: fim, evento: "fim" });
    if (!eventos.length) eventos.push({ item, data: null, evento: "a-ver" });
    return eventos;
  }).sort((a, b) => (b.data?.getTime() ?? Number.MIN_SAFE_INTEGER) - (a.data?.getTime() ?? Number.MIN_SAFE_INTEGER));
}

export function agruparDiario(entradas) {
  const meses = new Map();
  for (const entrada of entradas) {
    const { data } = entrada;
    const mes = data ? `${data.getFullYear()}-${data.getMonth()}` : "sem-data";
    if (!meses.has(mes)) meses.set(mes, { mes, data, entradas: [] });
    meses.get(mes).entradas.push(entrada);
  }
  return [...meses.values()];
}
