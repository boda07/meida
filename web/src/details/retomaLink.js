// Abre o leitor no episódio e reaproveita a posição quando há tempo para retomar.
export function resumeLink(item) {
  const query = new URLSearchParams({ play: "1", resume: "1" });
  if (item.season != null) query.set("s", item.season);
  if (item.episode != null) query.set("e", item.episode);
  if (item.position > 20 && (!(item.duration > 0) || item.duration - item.position > 30)) {
    query.set("t", item.position);
  }
  return {
    pathname: `/details/${item.type}/${item.tmdbId}`,
    search: `?${query}`,
  };
}
