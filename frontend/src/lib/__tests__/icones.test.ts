// @ts-ignore -- o projeto não instala os tipos do Node; só os testes leem ficheiros
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const ler = (f: string) => readFileSync(new URL(`../../../${f}`, import.meta.url));
it("os ícones do manifesto existem e têm o tamanho declarado", () => {
  const { icons } = JSON.parse(ler("public/manifest.webmanifest").toString()); expect(icons.length).toBeGreaterThan(2);
  for (const i of icons) { const b = ler(`public/${i.src}`); expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`).toBe(i.sizes); }
  for (const m of ler("index.html").toString().matchAll(/rel="(?:icon|apple-touch-icon)" href="\.\/([^"]+)"/g)) expect(ler(`public/${m[1]}`).length).toBeGreaterThan(500);
});
