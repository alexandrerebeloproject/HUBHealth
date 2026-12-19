import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Identificador desta compilação: a app compara-o com dist/version.json para avisar que há versão nova.
const BUILD = new Date().toISOString();
const versao = (): Plugin => ({
  name: "scc-versao",
  apply: "build",
  generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ v: BUILD }) }); },
});

// base relativa: funciona em https://<utilizador>.github.io/HUBHealth/ e em localhost
export default defineConfig({
  base: "./",
  plugins: [react(), versao()],
  define: { __BUILD__: JSON.stringify(BUILD) },
  server: { port: 5173 },
});
