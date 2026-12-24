import type { User } from "@woezon/shared";
import type { CookieOptions, Request, RequestHandler, Response } from "express";
import type { Config } from "../config.ts";
import type { Db } from "../db/client.ts";
import { HttpError } from "../http.ts";
import { findSessionUser, SESSION_DAYS } from "./service.ts";

declare global {
  namespace Express {
    interface Locals {
      user?: User;
    }
  }
}

/** Le préfixe __Host- impose Secure et interdit à un sous-domaine d'écraser le cookie. */
const cookieName = (config: Config) => (config.secure ? "__Host-woezon" : "woezon");

const cookieOptions = (config: Config): CookieOptions => ({
  httpOnly: true,
  secure: config.secure,
  sameSite: "lax",
  path: "/",
});

export function readToken(req: Request, config: Config): string | undefined {
  const token: unknown = req.cookies[cookieName(config)];
  return typeof token === "string" ? token : undefined;
}

export function writeToken(res: Response, config: Config, token: string) {
  const maxAge = SESSION_DAYS * 86_400_000;
  res.cookie(cookieName(config), token, { ...cookieOptions(config), maxAge });
}

export function clearToken(res: Response, config: Config) {
  res.clearCookie(cookieName(config), cookieOptions(config));
}

export function loadUser(db: Db, config: Config): RequestHandler {
  return async (req, res, next) => {
    const token = readToken(req, config);
    if (token) res.locals.user = await findSessionUser(db, token);
    next();
  };
}

export function currentUser(res: Response): User {
  const { user } = res.locals;
  if (!user) throw new HttpError(401, "signed_out", "Connectez-vous pour continuer.");
  return user;
}

export const requireStaff: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role !== "staff") {
    throw new HttpError(403, "forbidden", "Cette page est réservée à l'hôtel.");
  }
  next();
};
