import { expect, Page, test as base } from "@playwright/test";

/** Falha o teste se a página tiver erros de JavaScript ou violações de CSP. */
export const test = base.extend<{ erros: string[] }>({
  erros: [async ({ page }, use) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_|net::/.test(m.text())) erros.push(m.text()); });
    await use(erros);
    expect(erros, "erros na consola").toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function semear(page: Page, conv: object) {
  await page.goto("./");
  await page.evaluate((c) => new Promise((res) => {
    const r = indexedDB.open("scc-conv", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("c", { keyPath: "id" });
    r.onsuccess = () => { const t = r.result.transaction("c", "readwrite"); t.objectStore("c").put(c); t.oncomplete = () => res(0); };
  }), conv);
}
