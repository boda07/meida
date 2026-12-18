// Guarda o caminho e o titulo da ficha atual para os links dos creditos.
// Assim a pagina de pessoa sabe mostrar "Voltar a [titulo]".
import { useLocation } from "react-router-dom";
import { origemDaFicha } from "../lib/origemPessoa.js";

export function useOrigemFicha(details) {
  const { pathname, search } = useLocation();
  return origemDaFicha(details, `${pathname}${search}`);
}
