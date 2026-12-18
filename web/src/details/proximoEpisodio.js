// Qual e' o episodio seguinte de uma serie/anime?
//
// Tres respostas, e a diferenca entre as duas ultimas e' o que interessa:
//   { season, episode }  ha' um proximo episodio;
//   { fim: true }        e' mesmo o ultimo episodio da ultima temporada;
//   null                 ainda NAO SE SABE (lista por carregar).
//
// O `null` nasceu de um bug: o botao "Terminei o episodio" ficava clicavel
// antes de a lista de episodios chegar. Com a lista vazia nao havia proximo,
// o servidor marcava a serie como "finished" e o titulo desaparecia do
// "Continua a ver". Nao saber NAO e' ter acabado — quem chama tem de manter a
// serie a ver no mesmo episodio, e nao fechar.
export function proximoEpisodio({
  type,
  season,
  episode,
  episodes = [],
  animeSeasons = [],
  seasons = [],
}) {
  const n = Number(episode);
  if (!Number.isFinite(n)) return null;

  if (type === "anime") {
    // Os episodios do anime sao globais (1..N) e vem agrupados por temporada.
    const ultima = animeSeasons[animeSeasons.length - 1];
    const ultimoDaUltima = ultima?.episodes?.[ultima.episodes.length - 1]?.episodeNumber;
    const ultimoEp = Number.isFinite(Number(ultimoDaUltima))
      ? Number(ultimoDaUltima)
      : episodes.length;
    // Sem numero conhecido a lista ainda esta a chegar (ou falhou).
    if (!(ultimoEp >= 1)) return null;
    return n < ultimoEp ? { season: null, episode: n + 1 } : { fim: true };
  }

  if (type === "tv") {
    if (!episodes.length) return null;
    // O numero do ultimo episodio da temporada, e nao o tamanho da lista: uma
    // temporada pode ter um episodio 0 ou um especial, e `length` mentiria.
    const ultimo = Number(episodes[episodes.length - 1]?.episodeNumber);
    const fimDaTemporada = Number.isFinite(ultimo) ? ultimo : episodes.length;
    if (n < fimDaTemporada) return { season, episode: n + 1 };
    const i = seasons.findIndex((s) => s.seasonNumber === season);
    // A temporada nao esta na lista (dados de outra fonte): nao se pode dizer
    // que a serie acabou.
    if (i < 0) return null;
    const seguinte = seasons[i + 1];
    return seguinte ? { season: seguinte.seasonNumber, episode: 1 } : { fim: true };
  }

  // Filme (ou tipo desconhecido): nao ha proximo episodio.
  return { fim: true };
}
