// O estado do calendario de estreias.
//
// Mostra a cache local primeiro e pede a lista nova a seguir. Assim o ecra nao
// fica preso enquanto o servidor acorda, e a cache de 6 h do servidor faz o
// pedido seguinte ser rapido.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";
import { calendarStore } from "../storage/calendar.js";

export function useCalendario({ userId, langKey, enabled = true }) {
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stale, setStale] = useState(false);
  // Um pedido antigo (mudanca de idioma, refresh repetido) nao pode escrever por
  // cima do mais recente.
  const pedidoRef = useRef(0);

  const buscar = useCallback(async () => {
    if (!userId) return;
    const pedido = ++pedidoRef.current;
    setLoading(true);
    setError(null);
    try {
      const d = await api.calendar();
      if (pedido !== pedidoRef.current) return;
      const lista = Array.isArray(d?.items) ? d.items : [];
      setItems(lista);
      setStale(false);
      calendarStore.set(userId, langKey, lista);
    } catch (e) {
      if (pedido === pedidoRef.current) setError(e.message);
    } finally {
      if (pedido === pedidoRef.current) setLoading(false);
    }
  }, [userId, langKey]);

  useEffect(() => {
    if (!enabled || !userId) {
      pedidoRef.current++;
      setItems(null);
      setError(null);
      setLoading(false);
      return undefined;
    }

    const cache = calendarStore.get(userId, langKey);
    if (cache) {
      setItems(cache.items);
      setStale(Boolean(cache.stale));
    } else {
      setItems(null);
      setStale(false);
    }
    setError(null);
    buscar();

    return () => {
      // Invalida o pedido desta execucao. O proximo efeito pede outra vez.
      // (O alias evita o aviso do react-hooks/exhaustive-deps sobre ler um ref
      // no cleanup; e' o mesmo contador, mutado de proposito.)
      const contador = pedidoRef;
      contador.current++;
    };
  }, [enabled, userId, langKey, buscar]);

  return { items, loading, error, stale, recarregar: buscar };
}
