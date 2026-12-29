// Erros reais do browser/Electron no log do servidor.
//
// Público de propósito: uma exceção não tratada pode acontecer antes do login
// (login, onboarding, carregar um chunk na primeira visita). O rate limit por
// IP trava spam; o normalizador só deixa passar campos técnicos e sem texto do
// utilizador (ver `services/errosCliente.js`). O `log.error` grava no JSONL do
// servidor (pasta `logs/`), com tag `cliente`.
import { Router } from "express";
import { rateLimiter } from "../services/rateLimit.js";
import { log } from "../services/log.js";
import { erro } from "../services/erros.js";
import {
  normalizarRelatorioCliente,
  LIMITE_CLIENTE_POR_MINUTO,
  JANELA_CLIENTE_MS,
} from "../services/errosCliente.js";

export const clientErrorsRouter = Router();

clientErrorsRouter.post(
  "/client-errors",
  rateLimiter(LIMITE_CLIENTE_POR_MINUTO, JANELA_CLIENTE_MS),
  (req, res) => {
    const relatorio = normalizarRelatorioCliente(req.body);
    if (!relatorio) {
      return erro(res, 400, "relatorio-invalido", "Relatório inválido.");
    }
    log.error(
      "cliente",
      `${relatorio.tipo} em ${relatorio.rota}: ${relatorio.nome}`,
      relatorio
    );
    res.json({ ok: true });
  }
);
