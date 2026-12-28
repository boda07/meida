import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { escreverEstadoLibrary, lerEstadoLibrary } from "./urlLibrary.js";

/**
 * Filtros, ordenação e vista da Library guardados na URL.
 *
 * As mudanças usam `replace` para não encherem o histórico: o botão "voltar"
 * continua a sair da Library em vez de desfazer filtro a filtro. Ao voltar de
 * uma ficha, a URL traz os filtros de novo e a página lê-os daqui.
 */
export function useLibraryUrl() {
  const [params, setParams] = useSearchParams();
  const chave = params.toString();
  const estado = useMemo(
    () => lerEstadoLibrary(new URLSearchParams(chave)),
    [chave]
  );
  const genreSel = useMemo(() => new Set(estado.genres), [estado.genres]);

  const atualizar = useCallback(
    (mudancas) => {
      setParams(
        (prev) => {
          const atual = lerEstadoLibrary(prev);
          return escreverEstadoLibrary(prev, { ...atual, ...mudancas });
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const setFilter = useCallback((valor) => atualizar({ filter: valor }), [atualizar]);
  const setTypeFilter = useCallback((valor) => atualizar({ typeFilter: valor }), [atualizar]);
  const setSort = useCallback((valor) => atualizar({ sort: valor }), [atualizar]);
  const setDir = useCallback((valor) => atualizar({ dir: valor }), [atualizar]);
  const setVista = useCallback((valor) => atualizar({ vista: valor }), [atualizar]);
  const setMinScore = useCallback((valor) => atualizar({ minScore: valor }), [atualizar]);

  const toggleGenre = useCallback(
    (genero) => {
      setParams(
        (prev) => {
          const atual = lerEstadoLibrary(prev);
          const next = new Set(atual.genres);
          if (next.has(genero)) next.delete(genero);
          else next.add(genero);
          return escreverEstadoLibrary(prev, { ...atual, genres: [...next] });
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const limparGeneros = useCallback(() => atualizar({ genres: [] }), [atualizar]);

  return {
    filter: estado.filter,
    typeFilter: estado.typeFilter,
    sort: estado.sort,
    dir: estado.dir,
    vista: estado.vista,
    genreSel,
    minScore: estado.minScore,
    setFilter,
    setTypeFilter,
    setSort,
    setDir,
    setVista,
    setMinScore,
    toggleGenre,
    limparGeneros,
  };
}
