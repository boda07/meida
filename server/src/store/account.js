// Apagar a conta sem quebrar as conversas dos outros.
//
// **Porque nao se apaga a linha de `users`.** Os comentarios tem `user_id`
// obrigatorio e `parent_id`; apagar a linha levava por CASCADE as respostas de
// OUTRAS pessoas no mesmo fio. A conta fica como tumulo: sem password, sem
// dados pessoais e com um nome que ninguem pode registar (`apagado:<id>`, com
// dois pontos, que o registo nao aceita). Os comentarios ficam com o corpo
// vazio e `deleted_at`, por isso o texto sai e a conversa dos outros sobrevive.
//
// Isto e' uma decisao, nao um resto: a IDEIAS.md diz que hard delete sem
// anonimizar nao se copia do projeto antigo. Aqui os dados pessoais saem, mas a
// linha minima fica para a integridade referencial.
//
// A transacao e' obrigatoria: se uma limpeza falhar a meio, a conta nao pode
// ficar "meio apagada" com a password ainda a funcionar.
import { db, tx } from "../db/index.js";
import { now } from "./util.js";

export function anonymizeUserAccount(userId) {
  const at = now();
  return tx(() => {
    const u = db
      .prepare("SELECT id FROM users WHERE id = ? AND deleted_at IS NULL")
      .get(userId);
    if (!u) return false;

    // O texto dos comentarios sai, mas as linhas ficam: sao o pai das respostas
    // de outras pessoas. `deleteComment` faz o mesmo quando ha respostas.
    db.prepare(
      `UPDATE comments SET body = '', deleted_at = ?, updated_at = ?
        WHERE user_id = ? AND deleted_at IS NULL`
    ).run(at, at, userId);

    // Gostos dados pela conta e gostos nos comentarios dela. Assim o tumulo
    // nao aparece em nenhuma lista de "quem gostou".
    db.prepare("DELETE FROM comment_likes WHERE user_id = ?").run(userId);
    db.prepare(
      "DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM comments WHERE user_id = ?)"
    ).run(userId);

    // Tudo o que e' pessoal e nao precisa de ficar para a conversa funcionar.
    db.prepare("DELETE FROM follows WHERE follower_id = ? OR followee_id = ?").run(userId, userId);
    db.prepare("DELETE FROM notifications WHERE user_id = ? OR actor_id = ?").run(userId, userId);
    db.prepare("DELETE FROM blocks WHERE blocker_id = ? OR blocked_id = ?").run(userId, userId);
    db.prepare("DELETE FROM library WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM progress WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM episode_history WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM episode_progress WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM play_sessions WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM list_shares WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM lists WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM activity WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM user_tokens WHERE user_id = ?").run(userId);

    // O tumulo. O `token_version` sobe tambem: se algum caminho esquecer o
    // `deleted_at`, o token antigo ainda deixa de valer.
    db.prepare(
      `UPDATE users
          SET username = ?, password_hash = '!', avatar = NULL, bio = NULL,
              is_public = 0, meta = NULL, deleted_at = ?,
              token_version = token_version + 1
        WHERE id = ?`
    ).run(`apagado:${userId}`, at, userId);
    return true;
  });
}
