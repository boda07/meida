import { useEffect, useState } from "react";

// Um valor que so' acompanha o de entrada depois de `ms` sem mudancas.
//
// PORQUE EXISTE: o atraso das legendas vai como `&atraso=N` no URL da faixa
// (`urlComAtraso`), por isso cada valor novo recarrega o `.vtt` no servidor e
// recria o `<track>`. Ajustar com o slider ou a martelar no `]` faria um pedido
// por passo; com 250 ms de silencio e' um pedido so'.
//
// O numero no ecra (menu e aviso) vem do valor de ENTRADA, nao deste: o que se
// ve mexe-se logo, o que se carrega espera.
export function useValorAdiado(valor, ms = 250) {
  const [adiado, setAdiado] = useState(valor);

  useEffect(() => {
    const id = setTimeout(() => setAdiado(valor), ms);
    return () => clearTimeout(id);
  }, [valor, ms]);

  return adiado;
}
