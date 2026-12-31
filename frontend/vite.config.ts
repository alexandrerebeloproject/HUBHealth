import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

// OCR local (Tesseract): motor e dados de língua servidos pela própria app em ./ocr/ (nada vai para CDNs).
const req = createRequire(import.meta.url);
const pkg = (n: string) => dirname(req.resolve(`${n}/package.json`));
const OCR: Record<string, string> = {
  "worker.min.js": join(pkg("tesseract.js"), "dist/worker.min.js"),
  "tesseract-core-simd-lstm.js": join(pkg("tesseract.js-core"), "tesseract-core-simd-lstm.js"),
  "tesseract-core-simd-lstm.wasm": join(pkg("tesseract.js-core"), "tesseract-core-simd-lstm.wasm"),
  "por.traineddata.gz": join(pkg("@tesseract.js-data/por"), "4.0.0_best_int/por.traineddata.gz"),
  "eng.traineddata.gz": join(pkg("@tesseract.js-data/eng"), "4.0.0_best_int/eng.traineddata.gz"),
};
// Descompressor Draco (modelos 3D comprimidos), também servido pela própria app em ./draco/.
const DRACO: Record<string, string> = Object.fromEntries(["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"]
  .map((n) => [n, req.resolve(`three/examples/jsm/libs/draco/gltf/${n}`)]));
const BASIS: Record<string, string> = Object.fromEntries(["basis_transcoder.js", "basis_transcoder.wasm"]
  .map((n) => [n, req.resolve(`three/examples/jsm/libs/basis/${n}`)]));
const servir = (pasta: string, FICH: Record<string, string>): Plugin => ({
  name: `scc-${pasta}`,
  configureServer(srv) {
    srv.middlewares.use((rq, rs, next) => {
      const m = rq.url?.match(/\/(\w+)\/([\w.-]+)$/); const f = m && m[1] === pasta && FICH[m[2]];
      if (!f) return next();
      rs.setHeader("Content-Type", f.endsWith(".wasm") ? "application/wasm" : f.endsWith(".js") ? "text/javascript" : "application/octet-stream");
      rs.end(readFileSync(f));
    });
  },
  generateBundle() { for (const [n, f] of Object.entries(FICH)) this.emitFile({ type: "asset", fileName: `${pasta}/${n}`, source: readFileSync(f) }); },
});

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
  plugins: [react(), versao(), servir("ocr", OCR), servir("draco", DRACO), servir("basis", BASIS)],
  define: { __BUILD__: JSON.stringify(BUILD) },
  server: { port: 5173 },
});
