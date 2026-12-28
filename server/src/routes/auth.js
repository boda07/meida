import { Router, json } from "express";
import {
  deleteAccount,
  register,
  login,
  requireAuth,
  updateProfile,
} from "../services/auth.js";
import { rateLimiter, estaBloqueadoLogin, registarFalhaLogin } from "../services/rateLimit.js";

export const authRouter = Router();

authRouter.post(
  "/auth/register",
  rateLimiter(10, 60 * 60 * 1000), // 10 registos por hora por IP
  async (req, res) => {
    try {
      const { username, password } = req.body || {};
      res.json(await register(username, password));
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
);

authRouter.post(
  "/auth/login",
  // O teto por IP e' largo de proposito (100 em 15 min). Antes eram 10 e
// contavam **todos** os pedidos, nao so' as falhas — medido: o 11.o login
// BEM-SUCEDIDO seguidos dava 429, o que parte uma casa, uma escola ou quem
// troque de conta. O controlo que aperta mesmo e' o de falhas, abaixo
// (`estaBloqueadoLogin`), que e' por (ip, utilizador) e so' conta senhas erradas.
rateLimiter(100, 15 * 60 * 1000), // 100 por 15 min por IP: so' anti-abuso
  async (req, res) => {
    const ip = req.ip || req.socket?.remoteAddress || "desconhecido";
    const { username, password } = req.body || {};
    // O `login()` faz trim ao username; o contador de falhas tem de usar o
    // MESMO valor, senao " user" e "user" sao contas diferentes para o limite
    // e o bloqueio por conta nunca dispara.
    const usuario = String(username ?? "").trim();
    // Dez falhas seguidas para a mesma (ip, usuario) bloqueiam durante 15 min,
    // atrasando brute force e ataques distribuidos contra uma conta.
    if (estaBloqueadoLogin(ip, usuario)) {
      return res.status(429).json({
        error: "Muitas tentativas falhadas para esta conta. Tenta de novo mais tarde.",
      });
    }
    try {
      res.json(await login(usuario, password));
    } catch (err) {
      if (err.status === 401) registarFalhaLogin(ip, usuario);
      res.status(err.status || 500).json({ error: err.message });
    }
  }
);

authRouter.get("/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Apagar a propria conta. POST (e nao DELETE) porque o corpo com a password
// atravessa melhor proxies; a rota nao e' idempotente e exige a password atual.
// O limite e' por IP: 20 tentativas por hora chega para enganos e trava abuso.
authRouter.post(
  "/auth/account/delete",
  requireAuth,
  rateLimiter(20, 60 * 60 * 1000),
  async (req, res) => {
    try {
      res.json(await deleteAccount(req.user.id, req.body?.password));
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
);

// Atualiza o perfil: avatar, bio e privacidade da biblioteca (isPublic).
authRouter.patch(
  "/auth/profile",
  requireAuth,
  json({ limit: "4mb" }), // avatar como data URL pode ser grande
  (req, res) => {
    try {
      const { avatar, bio, isPublic } = req.body || {};
      res.json({ user: updateProfile(req.user.id, { avatar, bio, isPublic }) });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
);
