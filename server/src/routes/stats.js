// As estatisticas da pagina /stats.
//
// So' para o proprio utilizador: nao ha nada de publico aqui. Ao contrario do
// perfil, onde os numeros de biblioteca sao visiveis por toda a gente, o tempo
// visto e' dado pessoal e so' sai para quem o pediu.
//
// O calculo esta' em `server/src/stats.js` e nao aqui — a rota e' so' o porto.
import { Router } from "express";
import { requireAuth } from "../services/auth.js";
import { statsFor } from "../stats.js";
import { compararAnoTmdb, wrappedFor } from "../wrapped.js";
import { dayOf, tzDoPedido } from "../services/dias.js";
import { recordPlaySession } from "../store.js";
import { erro } from "../services/erros.js";

export const statsRouter = Router();

statsRouter.use(requireAuth);

for (const [caminho, calcular] of [
  ["/stats/wrapped", wrappedFor],
  ["/stats/wrapped/tmdb", compararAnoTmdb],
]) {
  statsRouter.get(caminho, async (req, res) => {
    const tz = tzDoPedido(req);
    const atual = Number(dayOf(new Date().toISOString(), tz).slice(0, 4));
    const ano = req.query.year === undefined ? atual : Number(req.query.year);
    if (!Number.isInteger(ano) || ano < 2000 || ano > atual) {
      return erro(res, 400, "ano-invalido", "ano invalido");
    }
    res.set("Cache-Control", "private, no-store");
    res.json(await calcular(req.user.id, ano, tz));
  });
}

statsRouter.get("/stats", (req, res) => {
  // `?tz` e' o fuso do cliente, e nao uma opcao: sem ele os dias saem em UTC e o
  // heatmap (que desenha dias locais) esconde a atividade da ultima hora do dia.
  res.json(statsFor(req.user.id, tzDoPedido(req)));
});

// Uma sessao do player NATIVO: arranque, travagens e se chegou ao fim.
//
// O cliente manda isto no fim da sessao (ou ao trocar de fonte). E' telemetria
// privada: nao alimenta o feed e nao sai no export.
statsRouter.post("/stats/session", (req, res) => {
  const { type, tmdbId, season, episode, source, startMs, stalls, completed } =
    req.body || {};
  if (!type || !tmdbId || !source) {
    return erro(res, 400, "parametros-em-falta", "faltam type, tmdbId e source");
  }
  const ok = recordPlaySession({
    userId: req.user.id,
    type,
    tmdbId,
    season,
    episode,
    source,
    startMs,
    stalls,
    completed,
  });
  if (!ok) return erro(res, 400, "sessao-invalida", "sessao invalida");
  res.json({ ok: true });
});
