import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

// Mini-player global: quando se sai de uma ficha com o player nativo a dar, o
// video continua num canto em qualquer pagina. O estado vive no topo da app
// (dentro do Router) e o Details entrega o ultimo instante antes de sair.
const MiniPlayerContext = createContext(null);
const VAZIO = { mini: null, abrir: () => {}, fechar: () => {} };

export function MiniPlayerProvider({ children }) {
  const [mini, setMini] = useState(null);
  const seqRef = useRef(0);

  const abrir = useCallback((info) => {
    if (!info || !info.sources || !info.sources.length) return;
    seqRef.current += 1;
    setMini({ ...info, idUnico: seqRef.current });
  }, []);

  const fechar = useCallback(() => setMini(null), []);

  const value = useMemo(() => ({ mini, abrir, fechar }), [mini, abrir, fechar]);

  return <MiniPlayerContext.Provider value={value}>{children}</MiniPlayerContext.Provider>;
}

export function useMiniPlayer() {
  return useContext(MiniPlayerContext) || VAZIO;
}
