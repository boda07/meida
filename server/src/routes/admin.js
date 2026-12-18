// Rotas de administracao do servidor partilhado.
//
// Todas exigem `ADMIN_TOKEN` no header `x-admin-token`. Sem a variavel
// definida, ou com o token errado, respondem 404 — nem revelam que a rota
// existe. O `seed` migra uma base; as duas rotas de conta existem porque a
// MEIDA nao tem email: sem elas, uma password perdida era um bloqueio
// permanente e uma conta que sai nao tinha por onde sair.
//
//   ADMIN_TOKEN=... node scripts/admin-conta.mjs --server URL --user NOME --password NOVA
//   ADMIN_TOKEN=... node scripts/admin-conta.mjs --server URL --user NOME --delete
//
// O script evita as aspas e o `curl` aliased do PowerShell; os endpoints sao
// `POST /api/admin/users/:username/password` e `DELETE /api/admin/users/:username`.
import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { seedFromJson } from "../db/seed.js";
import { anonymizeUserAccount, getProfileByUsername } from "../store.js";
import { resetPassword } from "../services/auth.js";
import { rateLimiter } from "../services/rateLimit.js";

export const adminRouter = Router();

// 30 pedidos por 15 min por IP e rota. O token e' forte; isto so' atrasa um
// script que tente adivinhar. A seed tambem passa por aqui (30 e' muito).
//
// **So' nas rotas /admin.** O `adminRouter` e' montado em `/api` (ver
// `index.js`), por isso um `.use(sem caminho)` aplicava o limite a TODOS os
// pedidos /api/*: como o `rateLimiter` guarda um contador por `req.path`, cada
// rota ficava com 30 pedidos por 15 min — e o `/api/proxy` do video (centenas
// de segmentos HLS) recebia 429 ao 31.o pedido, calando a reproducao durante
// 15 minutos. Medido a 2026-12-15 com o filme 598: `Retry-After: 811` no
// `/api/proxy`. O caminho `/admin` fecha isso sem tocar nas rotas de admin.
adminRouter.use("/admin", rateLimiter(30, 15 * 60 * 1000));

// Compara em BYTES, nao em caracteres: `timingSafeEqual` exige buffers do mesmo
// tamanho e `provided.length` conta unidades UTF-16. Um token com tantos
// caracteres quanto o certo mas mais bytes (uma letra acentuada) passava o
// teste de comprimento e fazia o `timingSafeEqual` atirar `RangeError` — 500 em
// vez de 404.
function adminAutorizado(req) {
  const expected = process.env.ADMIN_TOKEN?.trim();
  const provided = String(req.headers["x-admin-token"] || "");
  const esperadoBuf = expected ? Buffer.from(expected, "utf8") : null;
  if (!esperadoBuf) return false;
  const fornecidoBuf = Buffer.from(provided, "utf8");
  if (fornecidoBuf.length !== esperadoBuf.length) return false;
  return timingSafeEqual(fornecidoBuf, esperadoBuf);
}

function naoEncontrado(res) {
  return res.status(404).json({ error: "Nao encontrado." });
}

adminRouter.post("/admin/seed", (req, res, next) => {
  if (!adminAutorizado(req)) return naoEncontrado(res);
  try {
    const force = req.query.force === "1" || req.query.force === "true";
    const { counts, scoreScale } = seedFromJson(req.body, { force });
    res.json({ ok: true, scoreScale, counts });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// Repor a password. O admin escolhe-a e entrega-a a pessoa por fora (nao ha
// email). A resposta nao inclui a password nem a hash.
adminRouter.post("/admin/users/:username/password", async (req, res, next) => {
  if (!adminAutorizado(req)) return naoEncontrado(res);
  try {
    const d = await resetPassword(req.params.username, req.body?.password);
    res.json(d);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// Apagar a conta. Nao pede a password: o token de admin e' a autorizacao. A
// conta fica anonimizada para os comentarios dos outros nao perderem as
// respostas; ver `store/account.js`.
adminRouter.delete("/admin/users/:username", (req, res, next) => {
  if (!adminAutorizado(req)) return naoEncontrado(res);
  try {
    const perfil = getProfileByUsername(req.params.username);
    if (!perfil) return naoEncontrado(res);
    if (!anonymizeUserAccount(perfil.id)) return naoEncontrado(res);
    res.json({ ok: true, user: { id: perfil.id, username: perfil.username } });
  } catch (err) {
    next(err);
  }
});
