import setup from "./setup.ts";

/** Site compilé + API sur une base neuve, pour les tests Playwright. */
const url = new URL(
  process.env.TEST_DATABASE_URL ?? "postgres://woezon:woezon@localhost:5434/woezon_test",
);
url.pathname = "/woezon_e2e_test";

Object.assign(process.env, {
  DATABASE_URL: url.href,
  PUBLIC_URL: "http://localhost:4100",
  PORT: "4100",
  WEB_DIST: new URL("../../web/dist", import.meta.url).pathname,
  LOG_LEVEL: "error",
  STAFF_EMAIL: "reception@woezon.test",
  STAFF_PASSWORD: "mot-de-passe-de-test",
});

await setup(url.href);
await import("../src/db/seed.ts");
await import("../src/main.ts");
