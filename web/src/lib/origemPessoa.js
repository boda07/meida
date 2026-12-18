// Origem ao abrir uma pessoa a partir de uma ficha.
//
// O Link leva `state.origem = { path, titulo }`; a pagina de pessoa le so' o
// que tem a forma certa (caminho de uma ficha e titulo nao vazio).
const CAMINHO_FICHA = /^\/details\/(movie|tv|anime)\/[1-9]\d*(\?[^\s#]*)?$/;

export function origemDaFicha(details, caminho = "") {
  const tipo = details?.isAnime ? "anime" : details?.type;
  const id = Number(details?.id);
  const titulo = String(details?.title || "").trim();
  if (
    (tipo !== "movie" && tipo !== "tv" && tipo !== "anime") ||
    !Number.isInteger(id) ||
    id <= 0 ||
    !titulo
  ) {
    return null;
  }
  // i18n
  const base = `/details/${tipo}/${id}`;
  const path =
    typeof caminho === "string" && (caminho === base || caminho.startsWith(`${base}?`))
      ? caminho
      : base;
  return { path, titulo };
}

export function lerOrigemPessoa(state) {
  const origem = state?.origem;
  if (!origem || typeof origem !== "object") return null;
  const path = typeof origem.path === "string" ? origem.path : "";
  const titulo = typeof origem.titulo === "string" ? origem.titulo.trim() : "";
  if (!titulo || !CAMINHO_FICHA.test(path)) return null;
  return { path, titulo };
}
