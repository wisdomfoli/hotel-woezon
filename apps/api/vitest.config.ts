import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "tests/setup.ts",
    // Les fichiers partagent la même base de test.
    fileParallelism: false,
  },
});
