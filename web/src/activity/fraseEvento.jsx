// A frase de um evento do feed social: visto, nota ou comentario.
//
// A parte que decide o texto fica fora do componente (como `fraseDaAtividade`)
// para a lista so' desenhar. Os links do nome e do titulo entram nos
// marcadores, para a traducao poder mudar a ordem da frase sem os partir.
import { Link } from "react-router-dom";
import { linkDoEvento } from "../lib/feed.js";
import { fraseDaAtividade } from "./fraseAtividade.jsx";

function quemFez(it, t) {
  return it.user?.username ? (
    <Link
      key="quem"
      className="activity-user-link"
      to={`/u/${encodeURIComponent(it.user.username)}`}
    >
      {it.user.username}
    </Link>
  ) : (
    t("Alguém")
  );
}

function tituloDoEvento(it, t) {
  return (
    <Link key="titulo" className="activity-title-link" to={linkDoEvento(it)}>
      {it.title || t("Título desconhecido")}
    </Link>
  );
}

export function fraseDoEvento(it, t) {
  // O que foi visto ja' tem as tres frases (filme, serie, episodio) no modulo
  // antigo. Nao se duplicam aqui.
  if (it.event === "watch") return fraseDaAtividade(it, t);

  const quem = quemFez(it, t);
  const titulo = tituloDoEvento(it, t);

  if (it.event === "rating") {
    return t("{user} deu {score}/100 a {title}", {
      user: quem,
      score: it.score,
      title: titulo,
    });
  }

  if (it.event === "comment") {
    if (it.season != null && it.episode != null) {
      return t("{user} comentou o episódio {ep} da temporada {season} de {title}", {
        user: quem,
        ep: it.episode,
        season: it.season,
        title: titulo,
      });
    }
    if (it.episode != null) {
      return t("{user} comentou o episódio {ep} de {title}", {
        user: quem,
        ep: it.episode,
        title: titulo,
      });
    }
    return t("{user} comentou {title}", { user: quem, title: titulo });
  }

  // Um evento desconhecido (servidor novo com um tipo que este cliente ainda
  // nao conhece) nao pode partir a lista: cai na frase de "viu".
  return fraseDaAtividade(it, t);
}
