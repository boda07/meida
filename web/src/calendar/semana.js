// Contas de calendario em dias LOCAIS.
//
// O TMDB da' uma data sem hora (`dateOnly`); o AniList da' um instante. Tratar
// os dois da mesma maneira mudava o dia em fusos a oeste: uma data do TMDB
// parseada como UTC cai no dia anterior em Nova Iorque, por exemplo. Por isso a
// chave de um evento sem hora e' o proprio `YYYY-MM-DD` que o servidor mandou.
const DIA_MS = 24 * 60 * 60 * 1000;
const dois = (n) => String(n).padStart(2, "0");

export function inicioDoDia(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Segunda-feira da semana de `d`, a' meia-noite local. */
export function inicioDaSemana(d = new Date()) {
  const x = inicioDoDia(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export function adicionarDias(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function chaveDia(d) {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** O dia local de um evento: `YYYY-MM-DD`. */
export function diaDoEvento(it) {
  if (it?.dateOnly && /^\d{4}-\d{2}-\d{2}$/.test(String(it.date || ""))) {
    return it.date;
  }
  if (!it?.at) return null;
  const d = new Date(it.at);
  return Number.isNaN(d.getTime()) ? null : chaveDia(d);
}

/** Hora local "HH:MM", ou null quando o evento so' tem data. */
export function horaDoEvento(it) {
  if (it?.dateOnly || !it?.at) return null;
  const d = new Date(it.at);
  if (Number.isNaN(d.getTime())) return null;
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

function momento(it) {
  if (it.dateOnly) return new Date(`${it.date}T00:00:00`).getTime();
  const t = new Date(it.at).getTime();
  return Number.isNaN(t) ? Infinity : t;
}

/** Os eventos entre segunda e domingo, por ordem do dia/hora. */
export function itensDaSemana(items, inicio) {
  const de = chaveDia(inicio);
  const ate = chaveDia(adicionarDias(inicio, 6));
  return (items || [])
    .filter((it) => {
      const d = diaDoEvento(it);
      return Boolean(d) && d >= de && d <= ate;
    })
    .sort((a, b) => momento(a) - momento(b));
}

/** Dias inteiros entre `d` e hoje (negativo = ja' passou). */
export function diasAteData(d, agora = new Date()) {
  const alvo = inicioDoDia(d);
  const hoje = inicioDoDia(agora);
  return Math.round((alvo.getTime() - hoje.getTime()) / DIA_MS);
}

export function diasAte(it, agora = new Date()) {
  if (it?.dateOnly && it.date) {
    const [a, m, d] = it.date.split("-").map(Number);
    return diasAteData(new Date(a, m - 1, d), agora);
  }
  if (!it?.at) return null;
  const d = new Date(it.at);
  return Number.isNaN(d.getTime()) ? null : diasAteData(d, agora);
}
