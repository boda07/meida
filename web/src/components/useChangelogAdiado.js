import { useConteudoUtilPronto } from "./useConteudoUtilPronto.js";

// A changelog (chunk ~40 KB br) so' e' montada depois de o conteudo util da
// pagina estar visivel — o `load` sozinho chegava antes da API do catalogo em
// 3G lento. A espera vive em `useConteudoUtilPronto`, partilhada com o CSS
// nao critico.
export function useChangelogAdiado({ limiteMs = 10000 } = {}) {
  return useConteudoUtilPronto({ limiteMs });
}
