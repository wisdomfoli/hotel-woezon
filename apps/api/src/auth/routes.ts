import { loginSchema, registerSchema } from "@woezon/shared";
import { Router } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { Config } from "../config.ts";
import type { Db } from "../db/client.ts";
import { parse } from "../http.ts";
import { closeSession, login, openSession, register } from "./service.ts";
import { clearToken, readToken, writeToken } from "./session.ts";

const tooMany = {
  error: { code: "too_many", message: "Trop d'essais. Réessayez dans quelques minutes." },
};

export function authRoutes(db: Db, config: Config) {
  const router = Router();

  // Par adresse ET par e-mail : au Togo, beaucoup d'abonnés mobiles partagent la même adresse IP.
  const loginLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) =>
      `${ipKeyGenerator(req.ip ?? "")}|${String(req.body?.email).trim().toLowerCase()}`,
    message: tooMany,
  });
  const registerLimit = rateLimit({ windowMs: 60 * 60_000, limit: 20, message: tooMany });

  router.post("/register", registerLimit, async (req, res) => {
    const user = await register(db, parse(registerSchema, req.body));
    writeToken(res, config, await openSession(db, user.id));
    res.status(201).json(user);
  });

  router.post("/login", loginLimit, async (req, res) => {
    const user = await login(db, parse(loginSchema, req.body));
    writeToken(res, config, await openSession(db, user.id));
    res.json(user);
  });

  router.post("/logout", async (req, res) => {
    const token = readToken(req, config);
    if (token) await closeSession(db, token);
    clearToken(res, config);
    res.status(204).end();
  });

  router.get("/me", (_req, res) => {
    res.json(res.locals.user ?? null);
  });

  return router;
}
