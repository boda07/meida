// Presets de legendas: um conjunto de valores com nome.
//
// PORQUE: mudar tamanho, contorno, cores e fundo sao seis passos sempre que se
// muda de tipo de conteudo. Um preset resolve os seis de uma vez.
//
// Sao valores de DEFINICOES (as mesmas chaves de `DEFAULT_SETTINGS`), para o
// `update` poder grava-los num so' patch. A lista e' curta de proposito: cada
// preset a mais e' mais uma decisao para quem so' quer ver o episodio.
export const PRESETS_SUB = [
  {
    id: "filme",
    label: "Filme",
    valores: {
      subTamanho: "normal",
      subFonte: "",
      subContorno: "sombra",
      subCorTexto: "branco",
      subCorFundo: "preto",
      subOpacidade: 0.6,
    },
  },
  {
    id: "anime",
    label: "Anime",
    valores: {
      subTamanho: "grande",
      subFonte: "",
      subContorno: "contorno",
      subCorTexto: "amarelo",
      subCorFundo: "preto",
      subOpacidade: 0.8,
    },
  },
  {
    id: "claro",
    label: "Fundo claro",
    valores: {
      subTamanho: "normal",
      subFonte: "",
      subContorno: "contorno",
      subCorTexto: "preto",
      subCorFundo: "branco",
      subOpacidade: 0.9,
    },
  },
];

/** Os seis valores que um preset grava, a partir das definicoes atuais. */
export function valoresDeLegenda(s) {
  return {
    subTamanho: s.subTamanho || "normal",
    subFonte: s.subFonte || "",
    subContorno: s.subContorno || "sombra",
    subCorTexto: s.subCorTexto || "branco",
    subCorFundo: s.subCorFundo || "preto",
    subOpacidade: Number(s.subOpacidade ?? 0.6),
  };
}
