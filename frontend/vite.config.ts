import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base relativa: funciona em https://<utilizador>.github.io/HUBHealth/ e em localhost
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { port: 5173 },
});
