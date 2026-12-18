// Carrega os lotes seguintes da filmografia AniList.
//
// O servidor devolve `filmographyNextPage`; quando o "Ver mais" esgota a lista
// carregada, este gancho pede o lote seguinte e junta-o sem duplicar títulos.
import { useCallback, useState } from "react";
import { api } from "../api/client.js";
import { juntarFilmografia } from "../lib/filmografia.js";

export function useFilmografiaPessoa({
  source,
  id,
  iniciais = [],
  paginaSeguinte = null,
}) {
  const [itens, setItens] = useState(iniciais);
  const [proximaPagina, setProximaPagina] = useState(paginaSeguinte);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregarMais = useCallback(async () => {
    if (carregando || source !== "anilist" || !id || !proximaPagina) return false;
    setCarregando(true);
    setErro(null);
    try {
      const dados = await api.person(source, id, { page: proximaPagina });
      const novos = Array.isArray(dados?.filmography) ? dados.filmography : [];
      setItens((atuais) => juntarFilmografia(atuais, novos));
      setProximaPagina(
        Number.isInteger(dados?.filmographyNextPage) && dados.filmographyNextPage > 0
          ? dados.filmographyNextPage
          : null
      );
      return true;
    } catch (e) {
      setErro(e?.message || "erro");
      return false;
    } finally {
      setCarregando(false);
    }
  }, [source, id, proximaPagina, carregando]);

  return { itens, temMaisPaginas: Boolean(proximaPagina), carregando, erro, carregarMais };
}
