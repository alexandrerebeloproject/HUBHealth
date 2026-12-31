import { expect, test } from "./ajuda";

const CORS = { "access-control-allow-origin": "*" };
test("definições: o resultado de «Testar Ollama» aparece junto ao botão", async ({ page }) => {
  let modelos = [{ name: "qwen2.5:7b" }]; await page.route(/(localhost|127\.0\.0\.1):11434\/api\/tags/, (r) => r.fulfill({ json: { models: modelos }, headers: CORS }));
  await page.goto("./#/definicoes"); const b = page.getByRole("button", { name: "Testar Ollama" }); await b.click();
  const res = page.locator(".def-res"); await expect(res).toContainText("Ollama pronto a usar"); await expect(res).toContainText("ollama pull bge-m3"); await expect(res).toBeInViewport();
  const cb = (await b.boundingBox())!, cr = (await res.boundingBox())!; expect(cr.y - (cb.y + cb.height)).toBeLessThan(40);
  modelos = []; await b.click(); await expect(res).toContainText("Falta o modelo de texto");
  await page.unroute(/(localhost|127\.0\.0\.1):11434\/api\/tags/); await page.route(/(localhost|127\.0\.0\.1):11434\/api\/tags/, (r) => r.abort("connectionrefused"));
  await b.click(); await expect(res).toContainText("Não consegui chegar ao Ollama");
});
