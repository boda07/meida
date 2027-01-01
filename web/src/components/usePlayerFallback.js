import { useCallback, useEffect, useRef, useState } from "react";
import { indiceInicial, indiceSeguinte } from "../lib/fallbackFontes.js";

const TIMEOUT_MS = 15_000;
const TIMEOUT_MANUAL_MS = 45_000;

export function usePlayerFallback({ lista, deadIds, startIndex = 0, manual = false, arrancado = false }) {
  const [index, setIndex] = useState(() => indiceInicial(lista, startIndex, deadIds, manual));
  const [reloadKey, setReloadKey] = useState(0);
  const [pronta, setPronta] = useState(null);
  const [falhada, setFalhada] = useState(null);
  const tentadas = useRef(new Set());
  const tentativaFalhada = useRef(null);
  const carregouChaveRef = useRef(null);
  const mortosRef = useRef(deadIds);
  mortosRef.current = deadIds;
  const escolha = useRef({ lista, startIndex, manual });

  const active = lista[index];
  const chaveFonte = active ? `${active.provider}:${reloadKey}` : null;
  const chaveAtual = useRef(chaveFonte);
  chaveAtual.current = chaveFonte;

  useEffect(() => {
    const anterior = escolha.current;
    if (anterior.lista === lista && anterior.startIndex === startIndex && anterior.manual === manual) return;
    escolha.current = { lista, startIndex, manual };
    tentadas.current.clear();
    setIndex(indiceInicial(lista, startIndex, mortosRef.current, manual));
    setReloadKey((k) => k + 1);
  }, [lista, startIndex, manual]);

  const marcarCarregado = useCallback(() => {
    if (!chaveFonte || chaveAtual.current !== chaveFonte || tentativaFalhada.current === chaveFonte) return;
    carregouChaveRef.current = chaveFonte;
    setPronta(chaveFonte);
  }, [chaveFonte]);

  const mudarAposFalha = useCallback(() => {
    if (!active || chaveAtual.current !== chaveFonte || tentativaFalhada.current === chaveFonte) return;
    tentativaFalhada.current = chaveFonte;
    tentadas.current.add(active.provider);
    const proximo = manual ? -1 : indiceSeguinte(lista, index, mortosRef.current, tentadas.current);
    if (proximo === -1) {
      setFalhada(chaveFonte);
    } else {
      setIndex(proximo);
      setReloadKey((k) => k + 1);
    }
  }, [active, chaveFonte, index, lista, manual]);

  const tentarDeNovo = useCallback(() => {
    tentadas.current.clear();
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!arrancado || manual || !active || carregouChaveRef.current === chaveFonte) return;
    if (deadIds?.has(active.provider) && indiceSeguinte(lista, index, deadIds, tentadas.current) !== -1) {
      mudarAposFalha();
    }
  }, [active, arrancado, chaveFonte, deadIds, index, lista, manual, mudarAposFalha]);

  useEffect(() => {
    if (!chaveFonte || !arrancado) return;
    const timer = setTimeout(() => {
      if (carregouChaveRef.current !== chaveFonte) mudarAposFalha();
    }, manual ? TIMEOUT_MANUAL_MS : TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [arrancado, chaveFonte, manual, mudarAposFalha]);

  return {
    active, index, reloadKey,
    loaded: Boolean(chaveFonte && pronta === chaveFonte),
    erro: Boolean(chaveFonte && falhada === chaveFonte),
    marcarCarregado, mudarAposFalha, tentarDeNovo,
  };
}
