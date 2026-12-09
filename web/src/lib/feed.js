// Ligacoes de um evento do feed social.
//
// O `linkDaAtividade` ja' sabe abrir a ficha no episodio certo. Este acrescenta
// o caso do comentario: o texto e' o que interessa, por isso a ligacao leva ao
// comentario (o `Comments` faz o scroll depois de os carregar).
import { linkDaAtividade } from "./atividade.js";

export function linkDoEvento(it) {
  const kind =
    it.event === "watch"
      ? it.kind
      : it.season != null || it.episode != null
        ? "episode"
        : "movie";
  const base = linkDaAtividade({ ...it, kind });
  if (it.event === "comment" && it.comment?.id != null) {
    return `${base}#comentario-${encodeURIComponent(it.comment.id)}`;
  }
  return base;
}
