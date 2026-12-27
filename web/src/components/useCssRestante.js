import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useConteudoUtilPronto } from "./useConteudoUtilPronto.js";

// Rotas cujo primeiro ecra ja' e' coberto pelo CSS critico (inlinado no HTML).
// Nessas, o CSS restante espera pelo conteudo util para nao competir com o
// JS/API/fonte. Nas outras (definicoes, biblioteca, perfil...) o CSS restante
// e' preciso para pintar a pagina, por isso e' pedido logo.
function rotaCritica(pathname) {
  return pathname === "/" || pathname.startsWith("/details/");
}

/**
 * Pede o chunk `virtual:estilos-restantes.css` no momento certo. O import
 * dinamico e' criado pelo Vite como CSS a parte; o browser so' o aplica quando
 * chega, sem bloquear a primeira pintura.
 */
export function useCssRestante() {
  const { pathname } = useLocation();
  const pronto = useConteudoUtilPronto();

  useEffect(() => {
    if (!pronto && rotaCritica(pathname)) return;
    import("virtual:estilos-restantes.css").catch(() => {});
  }, [pronto, pathname]);
}
