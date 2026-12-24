import { join, resolve } from "node:path";
import cookieParser from "cookie-parser";
import { sql } from "drizzle-orm";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { adminRoutes } from "./admin/routes.ts";
import { authRoutes } from "./auth/routes.ts";
import { loadUser } from "./auth/session.ts";
import { bookingRoutes } from "./bookings/routes.ts";
import type { Config } from "./config.ts";
import { contactRoutes } from "./contact/routes.ts";
import type { Db } from "./db/client.ts";
import { handleError, notFound, sameOrigin } from "./http.ts";
import { roomRoutes } from "./rooms/routes.ts";

export function createApp(db: Db, config: Config) {
  const app = express();
  app.set("trust proxy", config.trustProxy);
  app.disable("x-powered-by");

  app.use(
    pinoHttp({
      level: config.logLevel,
      // Ni cookie, ni adresse IP, ni paramètres de recherche dans les journaux.
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, path: req.url.split("?")[0] }),
        res: (res) => ({ status: res.statusCode }),
      },
    }),
  );
  app.use(
    helmet({
      strictTransportSecurity: config.secure,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'"],
          fontSrc: ["'self'"],
          upgradeInsecureRequests: config.secure ? [] : null,
        },
      },
    }),
  );

  const api = express.Router();
  api.get("/health", async (_req, res) => {
    await db.execute(sql`select 1`);
    res.json({ status: "ok" });
  });
  api.use(rateLimit({ windowMs: 60_000, limit: 300 }));
  api.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  api.use(sameOrigin(config.publicUrl));
  api.use(express.json({ limit: "20kb" }));
  api.use(cookieParser());
  api.use(loadUser(db, config));
  api.use("/auth", authRoutes(db, config));
  api.use("/rooms", roomRoutes(db));
  api.use("/bookings", bookingRoutes(db));
  api.use("/contact", contactRoutes(db));
  api.use("/admin", adminRoutes(db));
  api.use(() => {
    throw notFound();
  });
  app.use("/api/v1", api);

  if (config.webDist) {
    const dist = resolve(config.webDist);
    app.use("/assets", express.static(join(dist, "assets"), { immutable: true, maxAge: "1y" }));
    app.use(express.static(dist, { index: false, maxAge: "1d" }));
    // Les adresses du site (/chambres/kara…) sont gérées par React.
    app.get("/{*path}", (_req, res) => {
      res.set("Cache-Control", "no-cache").sendFile(join(dist, "index.html"));
    });
  }

  app.use(handleError);
  return app;
}
