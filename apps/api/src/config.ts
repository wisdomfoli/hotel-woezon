import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  /** Adresse vue par le navigateur. En https, les cookies passent en Secure. */
  PUBLIC_URL: z.url().transform((url) => new URL(url).origin),
  PORT: z.coerce.number().int().default(4000),
  /** Nombre de proxys devant l'API, pour lire la vraie adresse IP des visiteurs. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  /** Dossier du site compilé, servi par l'API en production. */
  WEB_DIST: z.string().optional(),
  LOG_LEVEL: z.enum(["silent", "error", "warn", "info", "debug"]).default("info"),
});

export type Config = {
  databaseUrl: string;
  publicUrl: string;
  secure: boolean;
  port: number;
  trustProxy: number;
  webDist: string | undefined;
  logLevel: string;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Configuration non valable :\n${z.prettifyError(parsed.error)}`);
  }
  const { data } = parsed;
  return {
    databaseUrl: data.DATABASE_URL,
    publicUrl: data.PUBLIC_URL,
    secure: data.PUBLIC_URL.startsWith("https:"),
    port: data.PORT,
    trustProxy: data.TRUST_PROXY,
    webDist: data.WEB_DIST,
    logLevel: data.LOG_LEVEL,
  };
}
