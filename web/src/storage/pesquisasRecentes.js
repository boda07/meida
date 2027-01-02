import { criarStore } from "./criarStore.js";

const LIMITE = 8;
// O histórico antigo não identifica o dono. Nunca o atribuir ao próximo login.
function storeDe(conta) {
  return criarStore("meida:pesquisas-recentes:" + conta, { fallback: [] });
}

export function lerPesquisasRecentes(conta) {
  if (!conta) return [];
  const termos = storeDe(conta).get();
  return Array.isArray(termos)
    ? termos.filter((termo) => typeof termo === "string" && termo.trim()).slice(0, LIMITE)
    : [];
}

export function guardarPesquisa(termo, conta) {
  const anteriores = lerPesquisasRecentes(conta);
  if (!conta) return anteriores;
  const consulta = termo.trim();
  if (!consulta) return anteriores;
  const chave = consulta.toLowerCase();
  const recentes = [
    consulta,
    ...anteriores.filter((anterior) => anterior.toLowerCase() !== chave),
  ].slice(0, LIMITE);
  storeDe(conta).set(recentes);
  return recentes;
}

export function limparPesquisasRecentes(conta) {
  if (conta) storeDe(conta).remove();
}
