// Calendario de estreias pessoal. A rota exige sessao: o calendario e' das
// series e animes da pessoa, nao do catalogo.
import { Router } from "express";
import { requireAuth } from "../services/auth.js";
import { getCalendar } from "../services/calendar.js";
import { localizarTitulos, preencherTitulosLocalizados } from "../services/tmdb.js";

export const calendarRouter = Router();
calendarRouter.use(requireAuth);

calendarRouter.get("/calendar", async (req, res) => {
  const { items, updatedAt } = await getCalendar(req.user.id, {
    overviewLang: req.query.overviewLang,
  });
  // O titulo guardado e' o do momento em que a pessoa o poe na lista. Localiza-
  // se ao sair, como na biblioteca e no feed; o que falta vai preenchendo em
  // segundo plano para a proxima abertura.
  const emFalta = localizarTitulos(items, req.query.titleLang);
  res.json({ items, updatedAt });
  preencherTitulosLocalizados(emFalta, req.query.titleLang);
});
