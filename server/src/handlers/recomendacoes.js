// "Podias gostar": sugestoes a partir dos generos dos titulos com notas altas.
//
// Le a biblioteca no momento do pedido (nao uma copia em cache do cliente): um
// titulo que acabou de entrar na biblioteca nao pode aparecer como sugestao.
import { listLibrary } from "../store.js";
import { sugestoesParaBiblioteca } from "../services/recomendacoes.js";
import { langOpts } from "./catalog.js";

export async function sugestoesBiblioteca({ userId, query }) {
  const items = await sugestoesParaBiblioteca(listLibrary(userId), langOpts(query));
  return { items };
}
