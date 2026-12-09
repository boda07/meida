// Feed social: o que as pessoas que o utilizador segue viram, avaliaram e
// comentaram.
//
// As tres fontes ja' existiam, mas com perguntas diferentes:
//   * `activity`  — o episodio/filme que ACABOU (migracao 10);
//   * `library`   — a nota, com `rated_at` (migracao 13);
//   * `comments`  — o comentario de topo, com o titulo/cartaz do momento.
//
// A juncao e' feita na leitura (`UNION ALL`) porque cada evento tem a sua
// escrita propria. Uma tabela de eventos obrigaria a duplicar cada acao em dois
// sitios e a preencher o passado; o `UNION` le' o que ja' existe.
//
// Privacidade e bloqueios sao os mesmos do resto da rede: so' perfis publicos,
// so' quem se segue, e nada de quem bloqueou ou foi bloqueado. O bloqueio ja'
// apaga os follows, mas o filtro fica ca' como defesa: uma linha antiga nao
// pode voltar a aparecer por um caminho lateral.
import { db } from "../db/index.js";

// Cada ramo tem o mesmo numero de colunas e pela mesma ordem:
// event, id, at, user_id, username, avatar, media_type, external_id, title,
// poster, season, episode, watch_kind, score, body, comment_id, parent_id.
// Tres `?` por ramo: quem segue, quem ele bloqueou e quem o bloqueou. O SQLite
// nao deixa o CTE do `viewer` chegar a um subselect de um `UNION`, por isso o
// id entra repetido em vez de um so' `WITH v(id) AS (SELECT ?)`.
function filtro(tabela) {
  return `
    u.is_public = 1
    AND u.deleted_at IS NULL
    AND ${tabela}.user_id IN (
      SELECT followee_id FROM follows WHERE follower_id = ?
    )
    AND ${tabela}.user_id NOT IN (
      SELECT blocked_id FROM blocks WHERE blocker_id = ?
      UNION
      SELECT blocker_id FROM blocks WHERE blocked_id = ?
    )
  `;
}

function toApiEvent(r) {
  const deEpisodio = r.event === "watch";
  return {
    event: r.event,
    id: r.id,
    user: {
      id: r.user_id,
      username: r.username ?? null,
      avatar: r.avatar ?? null,
    },
    type: r.media_type,
    tmdbId: r.external_id,
    title: r.title ?? null,
    poster: r.poster ?? null,
    // No `activity`, 0 quer dizer "nao se aplica" (um filme). No comentario,
    // null e' que quer dizer isso; um 0 pode ser a temporada 0 (especiais).
    season: deEpisodio ? r.season || null : r.season ?? null,
    episode: deEpisodio ? r.episode || null : r.episode ?? null,
    kind: r.watch_kind ?? null,
    score: r.score ?? null,
    comment: r.comment_id == null
      ? null
      : { id: r.comment_id, body: r.body ?? "", parentId: r.parent_id ?? null },
    at: r.at,
  };
}

/**
 * Lista os eventos recentes de quem `viewerId` segue.
 *
 * `limit + 1`: a linha a mais e' o que diz `hasMore`, sem um segundo COUNT.
 * O offset tem o mesmo tecto da rota (ver `routes/activity.js`).
 */
export function listSocialFeed(viewerId, { limit = 20, offset = 0 } = {}) {
  const rows = db
    .prepare(
      `SELECT * FROM (
         SELECT
           'watch' AS event,
           'watch:' || a.id AS id,
           a.watched_at AS at,
           a.user_id, u.username, u.avatar,
           a.media_type, a.external_id,
           a.title, a.poster,
           a.season, a.episode,
           a.kind AS watch_kind,
           NULL AS score, NULL AS body, NULL AS comment_id, NULL AS parent_id
         FROM activity a
         JOIN users u ON u.id = a.user_id
         WHERE ${filtro("a")}

         UNION ALL

         SELECT
           'rating' AS event,
           'rating:' || l.user_id || ':' || l.media_type || ':' || l.external_id AS id,
           l.rated_at AS at,
           l.user_id, u.username, u.avatar,
           l.media_type, l.external_id,
           l.title, l.poster,
           NULL, NULL,
           NULL AS watch_kind,
           l.score, NULL AS body, NULL AS comment_id, NULL AS parent_id
         FROM library l
         JOIN users u ON u.id = l.user_id
         WHERE l.score IS NOT NULL
           AND l.rated_at IS NOT NULL
           AND ${filtro("l")}

         UNION ALL

         SELECT
           'comment' AS event,
           'comment:' || c.id AS id,
           c.created_at AS at,
           c.user_id, u.username, u.avatar,
           c.media_type, c.external_id,
           -- O comentario antigo nao tem retrato. O titulo/cartaz de qualquer
           -- linha do mesmo titulo serve para a frase; a ficha e' que manda.
           COALESCE(
             c.title,
             (SELECT a2.title FROM activity a2
               WHERE a2.media_type = c.media_type AND a2.external_id = c.external_id
                 AND a2.title IS NOT NULL
               ORDER BY a2.watched_at DESC LIMIT 1),
             (SELECT l2.title FROM library l2
               WHERE l2.media_type = c.media_type AND l2.external_id = c.external_id
                 AND l2.title IS NOT NULL LIMIT 1)
           ) AS title,
           COALESCE(
             c.poster,
             (SELECT l2.poster FROM library l2
               WHERE l2.media_type = c.media_type AND l2.external_id = c.external_id
                 AND l2.poster IS NOT NULL LIMIT 1),
             (SELECT a2.poster FROM activity a2
               WHERE a2.media_type = c.media_type AND a2.external_id = c.external_id
                 AND a2.poster IS NOT NULL
               ORDER BY a2.watched_at DESC LIMIT 1)
           ) AS poster,
           c.season, c.episode,
           NULL AS watch_kind,
           NULL AS score, c.body, c.id AS comment_id, c.parent_id
         FROM comments c
         JOIN users u ON u.id = c.user_id
         WHERE c.deleted_at IS NULL
           AND c.parent_id IS NULL
           AND ${filtro("c")}
       )
       ORDER BY at DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(
      viewerId, viewerId, viewerId,
      viewerId, viewerId, viewerId,
      viewerId, viewerId, viewerId,
      limit + 1,
      offset
    );

  return {
    items: rows.slice(0, limit).map(toApiEvent),
    hasMore: rows.length > limit,
  };
}
