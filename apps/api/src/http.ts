import type { ApiError } from "@woezon/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError, type ZodType } from "zod";

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const notFound = (message = "Page introuvable.") => new HttpError(404, "not_found", message);

const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Un identifiant mal formé est traité comme un identifiant inconnu. */
export function idParam(value: unknown): string {
  if (typeof value !== "string" || !uuidPattern.test(value)) throw notFound();
  return value;
}

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  return schema.parse(value);
}

/**
 * Protection CSRF, en plus du cookie SameSite : une écriture envoyée par un navigateur
 * doit venir du site lui-même.
 */
export function sameOrigin(publicUrl: string): RequestHandler {
  return (req, _res, next) => {
    const { origin } = req.headers;
    if (!["GET", "HEAD"].includes(req.method) && origin && origin !== publicUrl) {
      throw new HttpError(403, "bad_origin", "Requête refusée.");
    }
    next();
  };
}

export const handleError: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const send = (status: number, body: ApiError["error"]) =>
    res.status(status).json({ error: body });

  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
    const message = error.issues[0]?.message ?? "Données non valables.";
    return send(400, { code: "invalid", message, fields });
  }
  if (error instanceof HttpError) {
    return send(error.status, { code: error.code, message: error.message });
  }
  // Corps JSON illisible ou trop gros : express.json fournit un statut 4xx.
  if (typeof error?.status === "number" && error.status < 500) {
    return send(error.status, { code: "bad_request", message: "Requête illisible." });
  }
  req.log.error({ err: error }, "erreur inattendue");
  return send(500, { code: "internal", message: "Une erreur est survenue. Réessayez plus tard." });
};
