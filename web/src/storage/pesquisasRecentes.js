import { criarStore } from "./criarStore.js";

const LIMITE = 8;
const store = criarStore("meida:pesquisas-recentes", { fallback: [] });

export function lerPesquisasRecentes() {
  const termos = store.get();
  return Array.isArray(termos)
    ? termos.filter((termo) => typeof termo === "string" && termo.trim()).slice(0, LIMITE)
    : [];
}

export function guardarPesquisa(termo, anteriores = lerPesquisasRecentes()) {
  const consulta = termo.trim();
  if (!consulta) return anteriores;
  const chave = consulta.toLowerCase();
  const recentes = [
    consulta,
    ...anteriores.filter((anterior) => anterior.toLowerCase() !== chave),
  ].slice(0, LIMITE);
  store.set(recentes);
  return recentes;
}

export function limparPesquisasRecentes() {
  store.remove();
}
