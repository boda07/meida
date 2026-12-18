// Guarda os filtros de tipo e papel da filmografia no URL.
//
// As mudanças usam `replace` para não encherem o histórico: o "voltar" sai da
// pessoa em vez de desfazer filtro a filtro. Ao voltar de uma ficha, a URL
// traz os filtros de novo e a página lê-os daqui.
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  escreverFiltrosFilmografia,
  lerFiltrosFilmografia,
} from "../lib/urlFilmografia.js";

export function useFiltrosFilmografia() {
  const [params, setParams] = useSearchParams();
  const chave = params.toString();
  const filtros = useMemo(
    () => lerFiltrosFilmografia(new URLSearchParams(chave)),
    [chave]
  );

  const atualizar = useCallback(
    (mudancas) => {
      setParams(
        (prev) => {
          const atual = lerFiltrosFilmografia(prev);
          return escreverFiltrosFilmografia(prev, { ...atual, ...mudancas });
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const setTipo = useCallback((valor) => atualizar({ tipo: valor }), [atualizar]);
  const setPapel = useCallback((valor) => atualizar({ papel: valor }), [atualizar]);

  return { tipo: filtros.tipo, papel: filtros.papel, setTipo, setPapel };
}
