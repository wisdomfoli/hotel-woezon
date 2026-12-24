import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import pg from "pg";

const folder = new URL("../../drizzle/", import.meta.url);

/** Applique les fichiers SQL pas encore passés, dans l'ordre, chacun dans une transaction. */
export async function migrate(databaseUrl: string): Promise<string[]> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  const applied: string[] = [];
  try {
    // Un seul migrateur à la fois, même si deux instances démarrent ensemble.
    await client.query("SELECT pg_advisory_lock(724001)");
    await client.query("CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)");
    const { rows } = await client.query<{ name: string }>("SELECT name FROM migrations");
    const done = new Set(rows.map((row) => row.name));
    const files = (await readdir(folder)).filter((name) => name.endsWith(".sql")).sort();

    for (const name of files.filter((file) => !done.has(file))) {
      await client.query("BEGIN");
      try {
        await client.query(await readFile(new URL(name, folder), "utf8"));
        await client.query("INSERT INTO migrations (name) VALUES ($1)", [name]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
      applied.push(name);
    }
  } finally {
    await client.end();
  }
  return applied;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const applied = await migrate(url);
  console.log(applied.length ? `Migrations appliquées : ${applied.join(", ")}` : "Base à jour.");
}
