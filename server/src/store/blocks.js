// Bloqueios entre utilizadores.
//
// Uma linha por bloqueio. O bloqueio corta o que liga as duas pessoas: os
// follows nos dois sentidos e as notificacoes trocadas. Desbloquear apaga so'
// a linha — nao devolve follows nem avisos, porque isso seria repor o passado.
import { db, tx } from "../db/index.js";
import { getUserById } from "./users.js";
import { now } from "./util.js";

function id(v) {
  return Number(v) || 0;
}

// A bloqueou B?
export function isBlocked(blockerId, blockedId) {
  const a = id(blockerId);
  const b = id(blockedId);
  if (!a || !b) return false;
  return Boolean(
    db.prepare("SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?").get(a, b)
  );
}

// Ha' bloqueio em qualquer dos sentidos? E' a pergunta que esconde perfil,
// comentarios, mencoes e avisos: nao interessa quem comecou.
export function blockedEitherWay(a, b) {
  const x = id(a);
  const y = id(b);
  if (!x || !y) return false;
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM blocks
         WHERE (blocker_id = ? AND blocked_id = ?)
            OR (blocker_id = ? AND blocked_id = ?)
         LIMIT 1`
      )
      .get(x, y, y, x)
  );
}

export function blockUser(blockerId, blockedId) {
  const blocker = id(blockerId);
  const blocked = id(blockedId);
  if (blocker === blocked) return { ok: false, error: "self" };
  if (!getUserById(blocked)) return { ok: false, error: "notfound" };

  tx(() => {
    db.prepare(
      `INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)
       ON CONFLICT(blocker_id, blocked_id) DO NOTHING`
    ).run(blocker, blocked, now());

    // O bloqueio e' uma saida: nao fica um follow pendente em nenhum sentido.
    db.prepare(
      `DELETE FROM follows
       WHERE (follower_id = ? AND followee_id = ?)
          OR (follower_id = ? AND followee_id = ?)`
    ).run(blocker, blocked, blocked, blocker);

    // Nem um aviso antigo fica a ligar as duas pessoas (like, reply, mention,
    // follow). A partir daqui `criarNotificacao` recusa novos.
    db.prepare(
      `DELETE FROM notifications
       WHERE (user_id = ? AND actor_id = ?)
          OR (user_id = ? AND actor_id = ?)`
    ).run(blocker, blocked, blocked, blocker);
  });

  return { ok: true };
}

export function unblockUser(blockerId, blockedId) {
  const r = db
    .prepare("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?")
    .run(id(blockerId), id(blockedId));
  return { ok: true, removed: r.changes > 0 };
}

export function listBlocked(userId) {
  return db
    .prepare(
      `SELECT u.id, u.username, u.avatar
       FROM blocks b JOIN users u ON u.id = b.blocked_id
       WHERE b.blocker_id = ? ORDER BY b.created_at DESC`
    )
    .all(id(userId));
}
