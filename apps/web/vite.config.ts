import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Aucun fichier glissé en data: dans le CSS, la CSP bloquerait les polices.
  build: { assetsInlineLimit: 0 },
  // Même origine pour le site et l'API, comme en production.
  server: { proxy: { "/api": "http://localhost:4000" } },
  test: { environment: "jsdom", globals: true },
});
