// Estado dos filtros e da ordenação da Library na URL.
//
// A URL é a fonte de verdade: uma vista filtrada pode ser partilhada, guardada
// nos favoritos e volta igual quando se carrega em "voltar". Os valores que
// aparecem na barra de endereço são em português (ex.: ?filtro=vistos&ordem=nota);
// os ids internos ficam iguais aos que a página já usa.
export const ESTADO_LIBRARY_OMISSAO = Object.freeze({
  filter: "all",
  typeFilter: "all",
  sort: "recent",
  dir: "desc",
  vista: "grade",
  genres: [],
  minScore: 0,
});

//
// Notas minimas que o filtro aceita (a nota e' a pessoal, 0-100). Sao poucas
// e fixas de proposito: uma barra de 0 a 100 nao se escolhe bem em chips, e um
// valor livre na URL (`?nota=83`) e' uma vista que ninguem sabe partilhar.
export const NOTAS_MINIMAS = Object.freeze([60, 70, 80, 90]);

const FILTRO_PARA_URL = {
  all: "",
  watchlist: "watchlist",
  watched: "vistos",
  paused: "pausa",
  dropped: "abandonados",
};

const TIPO_PARA_URL = {
  all: "",
  movie: "filme",
  tv: "serie",
  anime: "anime",
};

const ORDEM_PARA_URL = {
  recent: "",
  title: "titulo",
  rating: "nota",
};

const DIRECAO_PARA_URL = {
  desc: "",
  asc: "asc",
};

const VISTA_PARA_URL = {
  grade: "",
  timeline: "timeline",
};

function inverter(mapa) {
  const invertido = {};
  for (const [interno, url] of Object.entries(mapa)) {
    if (url) invertido[url] = interno;
  }
  return invertido;
}

const URL_PARA_FILTRO = inverter(FILTRO_PARA_URL);
const URL_PARA_TIPO = inverter(TIPO_PARA_URL);
const URL_PARA_ORDEM = inverter(ORDEM_PARA_URL);
const URL_PARA_DIRECAO = inverter(DIRECAO_PARA_URL);
const URL_PARA_VISTA = inverter(VISTA_PARA_URL);

const CHAVES = ["filtro", "tipo", "ordem", "direcao", "vista", "genero", "nota"];

/** Lê o estado da Library de parâmetros de URL; valores desconhecidos caem no que está por omissão. */
export function lerEstadoLibrary(params) {
  const p = params instanceof URLSearchParams ? params : new URLSearchParams(params || "");
  const generos = [];
  const vistos = new Set();
  for (const bruto of p.getAll("genero")) {
    const nome = bruto.trim();
    if (!nome || vistos.has(nome)) continue;
    vistos.add(nome);
    generos.push(nome);
  }
  const nota = Number(p.get("nota"));
  return {
    filter: URL_PARA_FILTRO[p.get("filtro")] || ESTADO_LIBRARY_OMISSAO.filter,
    typeFilter: URL_PARA_TIPO[p.get("tipo")] || ESTADO_LIBRARY_OMISSAO.typeFilter,
    sort: URL_PARA_ORDEM[p.get("ordem")] || ESTADO_LIBRARY_OMISSAO.sort,
    dir: URL_PARA_DIRECAO[p.get("direcao")] || ESTADO_LIBRARY_OMISSAO.dir,
    vista: URL_PARA_VISTA[p.get("vista")] || ESTADO_LIBRARY_OMISSAO.vista,
    genres: generos,
    minScore: NOTAS_MINIMAS.includes(nota) ? nota : ESTADO_LIBRARY_OMISSAO.minScore,
  };
}

/**
 * Reescreve só os parâmetros da Library, preservando os restantes que já
 * estejam na URL. Os valores por omissão saem da URL para a manter limpa.
 */
export function escreverEstadoLibrary(paramsAnteriores, estado) {
  const p = new URLSearchParams(paramsAnteriores || "");
  for (const chave of CHAVES) p.delete(chave);

  const e = { ...ESTADO_LIBRARY_OMISSAO, ...estado };

  const filtro = FILTRO_PARA_URL[e.filter];
  if (filtro) p.set("filtro", filtro);
  const tipo = TIPO_PARA_URL[e.typeFilter];
  if (tipo) p.set("tipo", tipo);
  const ordem = ORDEM_PARA_URL[e.sort];
  if (ordem) p.set("ordem", ordem);
  const direcao = DIRECAO_PARA_URL[e.dir];
  if (direcao) p.set("direcao", direcao);
  const vista = VISTA_PARA_URL[e.vista];
  if (vista) p.set("vista", vista);
  const nota = Number(e.minScore);
  if (NOTAS_MINIMAS.includes(nota)) p.set("nota", String(nota));

  const vistos = new Set();
  for (const bruto of e.genres || []) {
    const nome = String(bruto || "").trim();
    if (!nome || vistos.has(nome)) continue;
    vistos.add(nome);
    p.append("genero", nome);
  }

  return p;
}
