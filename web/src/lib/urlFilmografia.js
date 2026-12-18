// Filtros de tipo e papel da filmografia de pessoa na URL.
//
// A URL é a fonte de verdade: uma página filtrada pode ser partilhada e volta
// igual quando se carrega em "voltar". Os valores na barra de endereço são em
// português (ex.: ?tipo=filme&papel=equipa); os ids internos ficam iguais aos
// que a página já usa.
export const FILTROS_FILMOGRAFIA_OMISSAO = Object.freeze({
  tipo: "todos",
  papel: "todos",
});

const TIPO_PARA_URL = {
  todos: "",
  movie: "filme",
  tv: "serie",
};

const PAPEL_PARA_URL = {
  todos: "",
  cast: "elenco",
  crew: "equipa",
};

function inverter(mapa) {
  const invertido = {};
  for (const [interno, url] of Object.entries(mapa)) {
    if (url) invertido[url] = interno;
  }
  return invertido;
}

const URL_PARA_TIPO = inverter(TIPO_PARA_URL);
const URL_PARA_PAPEL = inverter(PAPEL_PARA_URL);

const CHAVES = ["tipo", "papel"];

/** Lê os filtros da filmografia da URL; valores desconhecidos caem em "todos". */
export function lerFiltrosFilmografia(params) {
  const p = params instanceof URLSearchParams ? params : new URLSearchParams(params || "");
  return {
    tipo: URL_PARA_TIPO[p.get("tipo")] || FILTROS_FILMOGRAFIA_OMISSAO.tipo,
    papel: URL_PARA_PAPEL[p.get("papel")] || FILTROS_FILMOGRAFIA_OMISSAO.papel,
  };
}

/**
 * Reescreve só os parâmetros tipo e papel, preservando os restantes que já
 * estejam na URL. Os valores por omissão saem da URL para a manter limpa.
 */
export function escreverFiltrosFilmografia(paramsAnteriores, estado) {
  const p = new URLSearchParams(paramsAnteriores || "");
  for (const chave of CHAVES) p.delete(chave);

  const e = { ...FILTROS_FILMOGRAFIA_OMISSAO, ...estado };

  const tipo = TIPO_PARA_URL[e.tipo];
  if (tipo) p.set("tipo", tipo);
  const papel = PAPEL_PARA_URL[e.papel];
  if (papel) p.set("papel", papel);

  return p;
}
