import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { connect } from "./db/client.ts";

const config = loadConfig();
const { db, pool } = connect(config.databaseUrl);
const server = createApp(db, config).listen(config.port, () => {
  console.log(`API sur http://localhost:${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => pool.end());
  });
}
