import { useCallback, useEffect, useRef, useState } from "react";

// Um aviso que aparece e desaparece sozinho, `ms` depois da ultima chamada.
//
// O temporizador reinicia a cada `mostrar`: carregar no `]` cinco vezes
// seguidas mostra o valor novo em cada uma e so' conta o silencio depois da
// ultima. O `0` e' um aviso valido, por isso o "sem aviso" e' `null` e nao um
// valor falsy.
export function useAvisoRapido(ms = 1400) {
  const [aviso, setAviso] = useState(null);
  const temporizador = useRef(null);

  const mostrar = useCallback(
    (valor) => {
      setAviso(valor);
      clearTimeout(temporizador.current);
      temporizador.current = setTimeout(() => setAviso(null), ms);
    },
    [ms]
  );

  useEffect(() => () => clearTimeout(temporizador.current), []);

  return [aviso, mostrar];
}
