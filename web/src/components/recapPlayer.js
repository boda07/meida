import { criarStore } from "../storage/criarStore.js";
import { normalizarJanela } from "./pularIntro.js";

const registos = criarStore("meida:recap", { fallback: {} });

export function chaveDaRecap(tipo, id, season, episode) {
  if (!tipo || id == null || id === "") return null;
  return JSON.stringify([tipo, String(id), tipo === "tv" ? season : null, tipo === "movie" ? null : episode]);
}

export function lerRecap(chave) {
  return normalizarJanela(registos.get()?.[chave]);
}

export function guardarRecap(chave, intervalo) {
  const intervalos = { ...registos.get() };
  if (intervalo) intervalos[chave] = intervalo;
  else delete intervalos[chave];
  return registos.set(intervalos);
}

export function recapNoVideo(intervalo, duracao) {
  const janela = normalizarJanela(intervalo);
  return janela && Number.isFinite(duracao) && janela.end <= duracao ? janela : null;
}

export function destinoRecap(intervalo, tempo, duracao) {
  const janela = recapNoVideo(intervalo, duracao);
  return janela && tempo >= janela.start && tempo < janela.end ? janela.end : null;
}
