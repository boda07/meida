import { Router } from "express";
import { requireAuth } from "../services/auth.js";
import {
  localizarTitulos,
  preencherTitulosLocalizados,
} from "../services/tmdb.js";
import {
  listProgress,
  getProgress,
  startProgress,
  finishProgress,
  updateProgress,
  deleteProgress,
  setProgressPosition,
  getEpisodePosition,
  listEpisodeProgress,
} from "../store.js";
import { erro } from "../services/erros.js";

export const progressRouter = Router();
progressRouter.use(requireAuth);

// Numero finito ou null. `""`/null/undefined contam como "sem valor"; qualquer
// outra coisa que nao seja um numero (ex.: "abc") devolve NaN para o chamador
// recusar com 400 em vez de guardar NaN na base (onde a comparacao SQL nunca
// encontra nada e o diario fica corrompido).
function numeroOuNull(v) {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

function temInvalido(...valores) {
  return valores.some((n) => Number.isNaN(n));
}

// Diario completo + base do "Continua a ver".
//
// O `title` guardado e' o titulo no momento em que se comecou a ver — que num
// PC com a interface em portugues e' em portugues, mas numa watchlist importada
// vem em ingles. Como a preferencia de idioma se cumpre no catalogo, tem de se
// cumprir aqui tambem: sao os mesmos titulos, so que guardado noutro idioma.
progressRouter.get("/progress", (req, res) => {
  const items = listProgress(req.user.id);
  const titleLang = req.query.titleLang;
  const emFalta = localizarTitulos(items, titleLang);
  res.json({ items });
  // Em segundo plano: a proxima abertura ja vem completa.
  preencherTitulosLocalizados(emFalta, titleLang);
});

// Posicao atual de um titulo (a pagina de detalhe usa para retomar).
progressRouter.get("/progress/item", (req, res) => {
  const { type, tmdb } = req.query;
  if (!type || !tmdb) return erro(res, 400, "parametros-em-falta", "faltam type e tmdb");
  const tmdbNum = Number(tmdb);
  if (!Number.isFinite(tmdbNum)) {
    return erro(res, 400, "parametros-invalidos", "tmdb tem de ser numero");
  }
  res.json({ item: getProgress(req.user.id, type, tmdbNum) });
});

// Posicao guardada de UM episodio. E' o que permite voltar ao 12 depois de
// passar ao 13: o `/progress/item` so' sabe do episodio atual.
progressRouter.get("/progress/episode", (req, res) => {
  const { type, tmdb, season, episode } = req.query;
  if (!type || !tmdb || episode == null) {
    return erro(res, 400, "parametros-em-falta", "faltam type, tmdb e episode");
  }
  const tmdbNum = Number(tmdb);
  const s = season == null || season === "" ? 0 : Number(season);
  if (!Number.isFinite(tmdbNum) || !Number.isFinite(s) || !Number.isFinite(Number(episode))) {
    return erro(res, 400, "parametros-invalidos", "tmdb, season e episode tem de ser numeros");
  }
  res.json({
    item: getEpisodePosition(req.user.id, type, tmdbNum, s, Number(episode)),
  });
});

progressRouter.get("/progress/episodes", (req, res) => {
  const { type, tmdb, season } = req.query;
  const id = typeof tmdb === "string" ? Number(tmdb) : NaN;
  const s = typeof season === "string" ? Number(season) : 0;
  if (
    !["tv", "anime"].includes(type) ||
    !Number.isSafeInteger(id) || id < 1 ||
    !Number.isSafeInteger(s) || s < 0 ||
    (season !== undefined && (typeof season !== "string" || season.trim() === "")) ||
    (type === "tv" && season === undefined) ||
    (type === "anime" && s !== 0)
  ) {
    return erro(res, 400, "parametros-invalidos", "type, tmdb ou season inválidos");
  }
  res.json({ items: listEpisodeProgress(req.user.id, type, id, s) });
});

// Comecou a ver (arranque + posicao atual).
progressRouter.post("/progress/start", (req, res) => {
  const { type, tmdbId, title, poster, season, episode, provider } = req.body || {};
  if (!type || !tmdbId) return erro(res, 400, "parametros-em-falta", "faltam type e tmdbId");
  const tmdbNum = Number(tmdbId);
  if (!Number.isFinite(tmdbNum)) {
    return erro(res, 400, "parametros-invalidos", "tmdbId tem de ser numero");
  }
  const s = numeroOuNull(season);
  const ep = numeroOuNull(episode);
  if (temInvalido(s, ep)) {
    return erro(res, 400, "parametros-invalidos", "season e episode tem de ser numeros");
  }
  res.json({
    item: startProgress({
      userId: req.user.id,
      type,
      tmdbId: tmdbNum,
      title,
      poster,
      provider: provider ?? null,
      season: s,
      episode: ep,
    }),
  });
});

// Acabou de ver (episodio/filme). nextSeason/nextEpisode avancam o "continua a ver".
progressRouter.post("/progress/finish", (req, res) => {
  const { type, tmdbId, title, poster, season, episode, nextSeason, nextEpisode } =
    req.body || {};
  if (!type || !tmdbId) return erro(res, 400, "parametros-em-falta", "faltam type e tmdbId");
  const tmdbNum = Number(tmdbId);
  if (!Number.isFinite(tmdbNum)) {
    return erro(res, 400, "parametros-invalidos", "tmdbId tem de ser numero");
  }
  const s = numeroOuNull(season);
  const ep = numeroOuNull(episode);
  const ns = numeroOuNull(nextSeason);
  const ne = numeroOuNull(nextEpisode);
  if (temInvalido(s, ep, ns, ne)) {
    return erro(res, 400, "parametros-invalidos", "season e episode tem de ser numeros");
  }
  res.json({
    item: finishProgress({
      userId: req.user.id,
      type,
      tmdbId: tmdbNum,
      title,
      poster,
      season: s,
      episode: ep,
      nextSeason: ns,
      nextEpisode: ne,
    }),
  });
});

// Edicao manual de uma entrada do diario.
progressRouter.patch("/progress/item", (req, res) => {
  const { type, tmdbId, season, episode } = req.body || {};
  if (!type || !tmdbId) return erro(res, 400, "parametros-em-falta", "faltam type e tmdbId");
  const tmdbNum = Number(tmdbId);
  if (!Number.isFinite(tmdbNum)) {
    return erro(res, 400, "parametros-invalidos", "tmdbId tem de ser numero");
  }
  const s = numeroOuNull(season);
  const ep = numeroOuNull(episode);
  if (temInvalido(s, ep)) {
    return erro(res, 400, "parametros-invalidos", "season e episode tem de ser numeros");
  }
  const item = updateProgress(req.user.id, type, tmdbNum, req.body);
  if (!item) return erro(res, 404, "entrada-nao-encontrada", "entrada nao encontrada");
  res.json({ item });
});

// Guarda a posicao atual (para retomar a meio de um episodio). Chamado com
// frequencia pelo player; cria a entrada se ainda nao existir.
progressRouter.post("/progress/position", (req, res) => {
  const { type, tmdbId, position, duration, season, episode, provider, title, poster } = req.body || {};
  if (!type || !tmdbId || position == null) {
    return erro(res, 400, "parametros-em-falta", "faltam type, tmdbId e position");
  }
  const tmdbNum = Number(tmdbId);
  const pos = numeroOuNull(position);
  const dur = numeroOuNull(duration);
  const s = numeroOuNull(season);
  const ep = numeroOuNull(episode);
  if (temInvalido(tmdbNum, pos, dur, s, ep) || pos == null) {
    return erro(
      res,
      400,
      "parametros-invalidos",
      "tmdbId, position, duration, season e episode tem de ser numeros"
    );
  }
  res.json({
    item: setProgressPosition(req.user.id, type, tmdbNum, {
      title,
      poster,
      position: pos,
      duration: dur,
      season: s,
      episode: ep,
      provider: provider ?? null,
    }),
  });
});

// Remover do "continua a ver" / diario.
progressRouter.delete("/progress/item", (req, res) => {
  const { type, tmdb } = req.query;
  if (!type || !tmdb) return erro(res, 400, "parametros-em-falta", "faltam type e tmdb");
  const tmdbNum = Number(tmdb);
  if (!Number.isFinite(tmdbNum)) {
    return erro(res, 400, "parametros-invalidos", "tmdb tem de ser numero");
  }
  deleteProgress(req.user.id, type, tmdbNum);
  res.json({ ok: true });
});
