// Fontes de video e estado dos providers.
//
// Rota fina: le os parametros, chama o handler e responde. A regra esta em
// `handlers/sources.js`.
import { Router } from "express";
import {
  provedores,
  estadoProvedores,
  estadoDoAnikoto,
  fontes,
} from "../handlers/sources.js";
import { audiosAnikoto } from "../services/anikoto.js";
import { erro } from "../services/erros.js";

export const sourcesRouter = Router();

// Os handlers devolvem `{ erro, status }` quando o pedido nao passa; o resto e'
// o corpo da resposta tal e qual.
//
// O `code` e' estavel e diz ao cliente o que fazer sem comparar a frase em
// portugues: `sem-fontes` e' o caso em que o player pode cair para o iframe.
const CODIGO_POR_ESTADO = {
  400: "pedido-invalido",
  404: "sem-fontes",
  422: "pedido-invalido",
  502: "fonte-em-baixo",
  504: "fonte-lenta",
};
function responder(res, r) {
  if (r.erro) {
    const estado = r.status || 400;
    return res.status(estado).json({
      error: r.erro,
      code: CODIGO_POR_ESTADO[estado] || "erro-fonte",
    });
  }
  return res.json(r);
}

sourcesRouter.get("/providers", (_req, res) => {
  responder(res, provedores());
});

// Estado (vivo/morto) dos providers: ?refresh=1 forca o check agora.
sourcesRouter.get("/providers/health", async (req, res, next) => {
  try {
    responder(res, await estadoProvedores({ refresh: req.query.refresh }));
  } catch (err) {
    next(err);
  }
});

// Fontes de embed para um titulo especifico.
sourcesRouter.get("/sources", async (req, res, next) => {
  try {
    responder(res, await fontes({ query: req.query }));
  } catch (err) {
    next(err);
  }
});

// Quais audios existem por episodio (sub/dub), do catalogo do Anikoto.
//
// Uma chamada por serie, e o resultado fica em cache no SQLite. Sem ids nao ha'
// como saber: responde 400 com codigo, em vez de uma lista vazia que parece
// "nao existe em nenhum audio".
sourcesRouter.get("/anime/audios", async (req, res, next) => {
  const { mal, anilist } = req.query;
  if (!mal && !anilist) {
    return erro(res, 400, "parametros-em-falta", "faltam mal ou anilist");
  }
  try {
    res.json({ episodios: await audiosAnikoto({ mal, anilist }) });
  } catch (err) {
    next(err);
  }
});

// Estado do catalogo do Anikoto (util para ver se o rasteio esta' a avancar).
sourcesRouter.get("/providers/anikoto", (_req, res) => {
  responder(res, estadoDoAnikoto());
});