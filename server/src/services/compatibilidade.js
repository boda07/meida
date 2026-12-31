// Compatibilidade de gosto e watchlist em comum entre duas pessoas.
//
// Tudo aqui e' puro (sem base de dados nem rede) para ser testado sem
// servidor. A guarda mais importante: so' contam titulos que OS DOIS viram
// (`watched` verdadeiro). Sem ela, uma nota num titulo que o outro nunca viu
// entrava na percentagem e media uma coisa que nao e' gosto em comum.

export const LIMITE_DIVERGENCIAS = 5;

function chave(it) {
  return `${it?.type}:${it?.tmdbId}`;
}

function notaValida(v) {
  return v != null && v !== "" && Number.isFinite(Number(v));
}

// Mapa dos titulos vistos de uma pessoa. So' entram os marcados como vistos;
// um item da watchlist que a outra pessoa nao viu fica de fora logo aqui.
function vistos(itens) {
  const mapa = new Map();
  for (const it of itens || []) {
    if (!it || !it.watched) continue;
    if (!it.type || it.tmdbId == null) continue;
    mapa.set(chave(it), it);
  }
  return mapa;
}

function itemDivergencia(a, b) {
  return {
    tmdbId: a.tmdbId ?? b.tmdbId,
    type: a.type ?? b.type,
    title: a.title ?? b.title ?? null,
    titleEn: a.titleEn ?? b.titleEn ?? null,
    titleRomaji: a.titleRomaji ?? b.titleRomaji ?? null,
    poster: a.poster ?? b.poster ?? null,
    myScore: Number(a.score),
    theirScore: Number(b.score),
    diff: Math.abs(Number(a.score) - Number(b.score)),
  };
}

/**
 * Compara as notas dos titulos que os dois viram.
 *
 * `percent` e' 100 menos a diferenca media absoluta das notas (0 a 100), ou
 * `null` quando ainda nao ha' nenhum titulo visto e avaliado pelos dois.
 * `common` conta todos os titulos vistos pelos dois (mesmo sem nota);
 * `compared` conta so' os que os dois avaliaram e entraram na percentagem.
 * `divergences` traz as maiores diferencas (so' > 0), no maximo 5.
 */
export function compararGostos(minha = [], outra = []) {
  const mapaMinha = vistos(minha);
  const mapaOutra = vistos(outra);
  let common = 0;
  let compared = 0;
  let somaDiferencas = 0;
  const divergencias = [];

  for (const [k, a] of mapaMinha) {
    const b = mapaOutra.get(k);
    if (!b) continue;
    common++;
    if (!notaValida(a.score) || !notaValida(b.score)) continue;
    compared++;
    const diff = Math.abs(Number(a.score) - Number(b.score));
    somaDiferencas += diff;
    if (diff > 0) divergencias.push(itemDivergencia(a, b));
  }

  divergencias.sort(
    (x, y) => y.diff - x.diff || x.type.localeCompare(y.type) || x.tmdbId - y.tmdbId
  );

  const percent =
    compared > 0 ? Math.max(0, Math.min(100, Math.round(100 - somaDiferencas / compared))) : null;

  return {
    percent,
    common,
    compared,
    divergences: divergencias.slice(0, LIMITE_DIVERGENCIAS),
  };
}

/**
 * Titulos que os dois tem na watchlist sem os ter visto.
 *
 * A ordem e' a da watchlist de quem esta' a ver (`minha`), que ja' vem
 * ordenada por atividade recente da biblioteca. O resultado usa o item de
 * `minha` (titulo/cartaz atuais) e mantem `watchlist: true` para o frontend.
 */
export function watchlistEmComum(minha = [], outra = []) {
  const porChave = new Map();
  for (const it of outra || []) {
    if (!it || !it.watchlist || it.watched) continue;
    if (!it.type || it.tmdbId == null) continue;
    porChave.set(chave(it), it);
  }
  const comuns = [];
  const vistosChave = new Set();
  for (const it of minha || []) {
    if (!it || !it.watchlist || it.watched) continue;
    if (!it.type || it.tmdbId == null) continue;
    const k = chave(it);
    if (!porChave.has(k) || vistosChave.has(k)) continue;
    vistosChave.add(k);
    comuns.push({ ...it, watchlist: true, watched: false });
  }
  return comuns;
}
