// A ultima lista do calendario, guardada no browser.
//
// Existe por causa da hibernacao do servidor: abrir `/calendar` mostra logo o
// que ja' se sabe, enquanto o pedido acorda o backend. A cache do servidor
// (6 h) torna esse pedido barato; esta torna o ecra imediato.
import { criarStore } from "./criarStore.js";

const store = criarStore("meida:calendario", { fallback: null });
export const CALENDAR_TTL = 6 * 60 * 60 * 1000;

export const calendarStore = {
  /**
   * `{ items, fetchedAt, stale }`, ou null se a cache for de outra pessoa,
   * de outro idioma, ou estiver corrompida. `stale` nao apaga os dados: uma
   * lista antiga e' melhor do que um ecra vazio quando o servidor nao responde.
   */
  get(userId, langKey) {
    const v = store.get();
    if (!v || v.v !== 1 || v.userId !== userId || v.langKey !== langKey) return null;
    if (!Array.isArray(v.items)) return null;
    const idade = Date.now() - Number(v.fetchedAt || 0);
    return {
      items: v.items,
      fetchedAt: v.fetchedAt,
      stale: !Number.isFinite(idade) || idade > CALENDAR_TTL,
    };
  },

  set(userId, langKey, items) {
    if (!userId || !Array.isArray(items)) return false;
    return store.set({
      v: 1,
      userId,
      langKey,
      fetchedAt: Date.now(),
      items,
    });
  },

  remove() {
    store.remove();
  },
};
