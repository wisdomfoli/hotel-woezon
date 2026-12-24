import { contactSchema } from "@woezon/shared";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import type { Db } from "../db/client.ts";
import { parse } from "../http.ts";
import { saveMessage } from "./service.ts";

export function contactRoutes(db: Db) {
  const router = Router();
  const limit = rateLimit({
    windowMs: 60 * 60_000,
    limit: 10,
    message: {
      error: { code: "too_many", message: "Trop de messages envoyés. Réessayez dans une heure." },
    },
  });

  router.post("/", limit, async (req, res) => {
    await saveMessage(db, parse(contactSchema, req.body));
    res.status(204).end();
  });

  return router;
}
