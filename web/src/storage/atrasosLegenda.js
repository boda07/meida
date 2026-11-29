// Atraso das legendas POR (fonte, titulo), com fallback no global e um tecto.
//
// PORQUE EXISTE: o atraso era uma definicao unica (`settings.subDelay`). Acertar
// a legenda num episodio estragava todos os outros, e o atraso depende da
// legenda e de quem a serve, nao da pessoa.
//
// O TECTO NAO E' UM EXTRA: o proprio `storage/settings.js` avisa que "uma
// entrada por titulo enche o localStorage". Ficam as ultimas MAX_ENTRADAS
// usadas; o que sai volta ao valor global (0 quando nunca se mexeu).
//
// As funcoes de mapa sao PURAS (testadas em Node, sem browser); so' `lerMapa`,
// `gravar` e `usar` tocam no `localStorage`.
import { criarStore } from "./criarStore.js";

const CHAVE = "streamapp_atraso_legendas";
export const MAX_ENTRADAS = 24;

const store = criarStore(CHAVE, { fallback: {} });

/** "movie:550". Sem tipo ou sem id devolve "" (nao ha' chave). */
export function chaveTitulo(tipo, id) {
  const t = String(tipo || "").trim().toLowerCase();
  const i = String(id ?? "").trim();
  if (!t || !i) return "";
  return t + ":" + i;
}

/**
 * "moviesapi|movie:550". Sem fonte ou sem titulo devolve "" — e' o sinal para
 * usar o valor global, o comportamento que existia antes.
 *
 * A fonte em minusculas porque o nome vem do provider e nao e' um identificador
 * estavel: "MoviesAPI" e "moviesapi" sao a mesma fonte.
 */
export function chaveAtraso(fonte, titulo) {
  const f = String(fonte || "").trim().toLowerCase();
  const t = String(titulo || "").trim();
  if (!f || !t) return "";
  return f + "|" + t;
}

/** O atraso guardado para a chave, ou null se nao houver. O 0 conta. */
export function atrasoGuardado(mapa, chave) {
  if (!chave || !mapa || typeof mapa !== "object") return null;
  const entrada = mapa[chave];
  if (!entrada) return null;
  const v = Number(entrada.v);
  return Number.isFinite(v) ? v : null;
}

/** O atraso a usar: o do titulo se houver, senao o global. */
export function atrasoEfetivo(mapa, chave, global) {
  const guardado = atrasoGuardado(mapa, chave);
  if (guardado !== null) return guardado;
  const n = Number(global);
  return Number.isFinite(n) ? n : 0;
}

// Tira as entradas mais antigas ate' caberem `max`. O `t` (quando foi usada) e'
// o criterio; a ordem de insercao desempata mapas escritos a mao sem `t`.
function cortar(mapa, max) {
  const chaves = Object.keys(mapa);
  if (chaves.length <= max) return mapa;
  const velhas = chaves
    .map((k, i) => ({ k, t: Number(mapa[k] && mapa[k].t) || 0, i }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .slice(0, chaves.length - max);
  const novo = { ...mapa };
  for (const v of velhas) delete novo[v.k];
  return novo;
}

/** Mapa NOVO com a chave gravada e no fim (a mais recente). Nao altera o original. */
export function gravarNoMapa(mapa, chave, valor, agora, max = MAX_ENTRADAS) {
  const base = mapa && typeof mapa === "object" ? { ...mapa } : {};
  if (!chave) return base;
  delete base[chave];
  base[chave] = { v: Number(valor) || 0, t: Number(agora) || 0 };
  return cortar(base, max);
}

/**
 * Mapa NOVO com a chave marcada como usada agora — e' o "R" do LRU. Chave que
 * nao esta' no mapa nao entra: abrir um titulo nunca cria entradas.
 */
export function usarNoMapa(mapa, chave, agora, max = MAX_ENTRADAS) {
  if (atrasoGuardado(mapa, chave) === null) return mapa || {};
  const base = { ...mapa };
  base[chave] = { v: base[chave].v, t: Number(agora) || 0 };
  return cortar(base, max);
}

export function lerMapa() {
  const m = store.get();
  return m && typeof m === "object" ? m : {};
}

/** Mapa NOVO sem a chave (o valor volta a ser o global). */
export function apagarNoMapa(mapa, chave) {
  if (!chave || !mapa || typeof mapa !== "object") return mapa || {};
  const base = { ...mapa };
  delete base[chave];
  return base;
}

/** Grava o atraso de uma chave e devolve o mapa que ficou guardado. */
export function gravar(chave, valor, agora = Date.now()) {
  const mapa = gravarNoMapa(lerMapa(), chave, valor, agora);
  store.set(mapa);
  return mapa;
}

/**
 * Esquece o atraso de uma chave ("Repor"). A entrada sai e o titulo volta a
 * seguir o global — apagar e' diferente de gravar 0, que seria uma escolha.
 */
export function apagar(chave) {
  const mapa = apagarNoMapa(lerMapa(), chave);
  store.set(mapa);
  return mapa;
}

/** Marca a chave como usada agora (LRU). Devolve o mapa a ler. */
export function usar(chave, agora = Date.now()) {
  const antes = lerMapa();
  const mapa = usarNoMapa(antes, chave, agora);
  if (mapa !== antes) store.set(mapa);
  return mapa;
}
