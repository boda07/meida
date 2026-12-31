// Listas personalizadas (e listas partilhadas entre duas pessoas).
//
// Uma lista pertence a quem a criou (`lists.user_id`). Os itens guardam
// titulo/cartaz no momento em que foram adicionados (nao precisa de re-pedir ao
// TMDB para mostrar a lista). `list_shares` acrescenta membros com acesso de
// leitura e edicao aos itens; renomear/apagar continua a ser so' do dono.
//
// Privacidade: as listas partilhadas aparecem em `/api/lists` para os membros;
// o perfil publico de outra pessoa continua a listar so' as listas dela
// (`listLists(id, false)`).
import { db, tx } from "../db/index.js";
import { blockedEitherWay } from "./blocks.js";
import { now } from "./util.js";

function resumoLista(l, userId) {
  const meu = Number(l.user_id) === Number(userId);
  return {
    id: l.id,
    name: l.name,
    createdAt: l.created_at,
    count: Number(l.n) || 0,
    owner: { id: l.user_id, username: l.owner_username ?? null },
    mine: meu,
    shared: Boolean(l.tem_partilha) || !meu,
  };
}

export function listLists(userId, incluirPartilhadas = true) {
  const rows = db
    .prepare(
      `SELECT l.*, u.username AS owner_username,
              (SELECT COUNT(*) FROM list_items WHERE list_id = l.id) AS n,
              EXISTS(SELECT 1 FROM list_shares WHERE list_id = l.id) AS tem_partilha
       FROM lists l JOIN users u ON u.id = l.user_id
       WHERE l.user_id = ?
          OR (? = 1
              AND NOT EXISTS (
                SELECT 1 FROM blocks
                WHERE (blocker_id = l.user_id AND blocked_id = ?)
                   OR (blocker_id = ? AND blocked_id = l.user_id)
              )
              AND EXISTS (
                SELECT 1 FROM list_shares s WHERE s.list_id = l.id AND s.user_id = ?
              ))
       ORDER BY l.created_at DESC`
    )
    .all(userId, incluirPartilhadas ? 1 : 0, userId, userId, userId);
  return rows.map((l) => resumoLista(l, userId));
}

function listAcessivel(userId, id) {
  return db
    .prepare(
      `SELECT l.*, u.username AS owner_username,
              EXISTS(SELECT 1 FROM list_shares WHERE list_id = l.id) AS tem_partilha
       FROM lists l JOIN users u ON u.id = l.user_id
       WHERE l.id = ?
         AND (l.user_id = ? OR (
               NOT EXISTS (
                 SELECT 1 FROM blocks
                 WHERE (blocker_id = l.user_id AND blocked_id = ?)
                    OR (blocker_id = ? AND blocked_id = l.user_id)
               )
               AND EXISTS (
                 SELECT 1 FROM list_shares s WHERE s.list_id = l.id AND s.user_id = ?
               )
             ))`
    )
    .get(id, userId, userId, userId, userId);
}

export function getList(userId, id) {
  const l = listAcessivel(userId, id);
  if (!l) return null;
  const items = db
    .prepare("SELECT * FROM list_items WHERE list_id = ? ORDER BY added_at DESC")
    .all(id)
    .map((i) => ({
      tmdbId: i.external_id,
      type: i.media_type,
      title: i.title ?? null,
      poster: i.poster ?? null,
      addedAt: i.added_at ?? null,
    }));
  return {
    id: l.id,
    name: l.name,
    createdAt: l.created_at,
    items,
    owner: { id: l.user_id, username: l.owner_username ?? null },
    mine: Number(l.user_id) === Number(userId),
    shared: Boolean(l.tem_partilha) || Number(l.user_id) !== Number(userId),
  };
}

export function createList(userId, name) {
  const criado = now();
  const r = db
    .prepare("INSERT INTO lists (user_id, name, created_at) VALUES (?, ?, ?)")
    .run(userId, name, criado);
  const u = db.prepare("SELECT username FROM users WHERE id = ?").get(userId);
  return {
    id: Number(r.lastInsertRowid),
    name,
    createdAt: criado,
    count: 0,
    owner: { id: userId, username: u?.username ?? null },
    mine: true,
    shared: false,
  };
}

export function renameList(userId, id, name) {
  const l = db
    .prepare(
      `SELECT l.*, u.username AS owner_username,
              (SELECT COUNT(*) FROM list_items WHERE list_id = l.id) AS n,
              EXISTS(SELECT 1 FROM list_shares WHERE list_id = l.id) AS tem_partilha
       FROM lists l JOIN users u ON u.id = l.user_id
       WHERE l.user_id = ? AND l.id = ?`
    )
    .get(userId, id);
  if (!l) return null;
  db.prepare("UPDATE lists SET name = ? WHERE id = ?").run(name, id);
  return resumoLista({ ...l, name }, userId);
}

export function deleteList(userId, id) {
  const r = db.prepare("DELETE FROM lists WHERE user_id = ? AND id = ?").run(userId, id);
  return r.changes > 0;
}

export function addListTitle(userId, listId, { tmdbId, type, title, poster }) {
  if (!listAcessivel(userId, listId)) return null;
  db.prepare(
    `INSERT INTO list_items (list_id, media_type, external_id, title, poster, added_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(list_id, media_type, external_id) DO NOTHING`
  ).run(listId, type, tmdbId, title ?? null, poster ?? null, now());
  return getList(userId, listId);
}

export function removeListTitle(userId, listId, tmdbId, type) {
  if (!listAcessivel(userId, listId)) return false;
  const r = db
    .prepare(
      "DELETE FROM list_items WHERE list_id = ? AND external_id = ? AND media_type = ?"
    )
    .run(listId, tmdbId, type);
  return r.changes > 0;
}

// Parte uma lista do dono com outra pessoa. So' o dono parte; um bloqueio em
// qualquer sentido impede a partilha (nao se entrega uma lista a quem foi
// bloqueado nem se aceita de quem nos bloqueou).
export function shareList(ownerId, listId, targetUserId) {
  const l = db.prepare("SELECT id FROM lists WHERE id = ? AND user_id = ?").get(listId, ownerId);
  if (!l) return null;
  const alvo = Number(targetUserId) || 0;
  if (!alvo || alvo === Number(ownerId)) return null;
  const u = db
    .prepare("SELECT id FROM users WHERE id = ? AND deleted_at IS NULL")
    .get(alvo);
  if (!u || blockedEitherWay(ownerId, alvo)) return null;
  db.prepare(
    `INSERT INTO list_shares (list_id, user_id, created_at) VALUES (?, ?, ?)
     ON CONFLICT(list_id, user_id) DO NOTHING`
  ).run(listId, alvo, now());
  return getList(ownerId, listId);
}

// Listas partilhadas entre duas pessoas (em qualquer sentido). `userId` decide
// o campo `mine` do resumo e serve para o membro que pede a lista.
export function listSharedBetween(userId, otherUserId) {
  const a = Number(userId) || 0;
  const b = Number(otherUserId) || 0;
  if (!a || !b || a === b || blockedEitherWay(a, b)) return [];
  return db
    .prepare(
      `SELECT l.*, u.username AS owner_username,
              (SELECT COUNT(*) FROM list_items WHERE list_id = l.id) AS n,
              1 AS tem_partilha
       FROM lists l JOIN users u ON u.id = l.user_id
       WHERE (l.user_id = ? AND EXISTS (
                SELECT 1 FROM list_shares s WHERE s.list_id = l.id AND s.user_id = ?
              ))
          OR (l.user_id = ? AND EXISTS (
                SELECT 1 FROM list_shares s WHERE s.list_id = l.id AND s.user_id = ?
              ))
       ORDER BY l.created_at DESC`
    )
    .all(a, b, b, a)
    .map((l) => resumoLista(l, a));
}

// Devolve a lista partilhada do par, criando-a (e partilhando-a) se ainda nao
// existir. Usado por «Escolher para os dois» para guardar a escolha numa lista
// que os dois veem; reutiliza a mesma lista em chamadas seguintes.
export function ensureSharedList(ownerId, targetUserId, name) {
  const existente = listSharedBetween(ownerId, targetUserId)[0];
  if (existente) return getList(ownerId, existente.id);

  const alvo = Number(targetUserId) || 0;
  if (!alvo || alvo === Number(ownerId)) return null;
  const u = db
    .prepare("SELECT id FROM users WHERE id = ? AND deleted_at IS NULL")
    .get(alvo);
  if (!u || blockedEitherWay(ownerId, alvo)) return null;

  return tx(() => {
    const criado = now();
    const r = db
      .prepare("INSERT INTO lists (user_id, name, created_at) VALUES (?, ?, ?)")
      .run(ownerId, name, criado);
    const id = Number(r.lastInsertRowid);
    db.prepare(
      "INSERT INTO list_shares (list_id, user_id, created_at) VALUES (?, ?, ?)"
    ).run(id, alvo, criado);
    return getList(ownerId, id);
  });
}
