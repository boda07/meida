// Historico privado de episodios e o resumo por mes.
//
// Rota fina: o calculo vive no store. O `tz` vem do cliente porque o mes de um
// episodio e' o mes local de quem o viu, nao o de UTC.
import { Router } from "express";
import { requireAuth } from "../services/auth.js";
import { historySummary, listEpisodeHistory } from "../store.js";
import { tzDoPedido } from "../services/dias.js";
import { erro } from "../services/erros.js";

export const historyRouter = Router();
historyRouter.use(requireAuth);

historyRouter.get("/history", (req, res) => {
  const limite = req.query.limit;
  if (limite != null && !/^\d+$/.test(String(limite))) {
    return erro(res, 400, "limite-invalido", "limit tem de ser um numero");
  }
  const items = listEpisodeHistory(req.user.id, {
    limit: limite != null ? Number(limite) : 1000,
  });
  res.json({ items, ...historySummary(req.user.id, tzDoPedido(req)) });
});
