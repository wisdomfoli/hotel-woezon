import pg from "pg";
import { migrate } from "../src/db/migrate.ts";

/** Recrée la base de test avant la série. Refuse toute base dont le nom ne finit pas par _test. */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://woezon:woezon@localhost:5434/woezon_test";

export default async function setup(target: unknown) {
  // Vitest passe son propre objet en argument : seule une adresse compte.
  const databaseUrl = typeof target === "string" ? target : TEST_DATABASE_URL;
  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);
  if (!/^\w+_test$/.test(name)) throw new Error(`« ${name} » n'est pas une base de test.`);

  url.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  await migrate(databaseUrl);
}
