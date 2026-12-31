import { expect, test } from "./ajuda";

test("telemóvel: menu ☰ e sem deslocamento horizontal", async ({ page }) => {
  await page.goto("./#/geral");
  await expect(page.locator(".hexnav")).toBeHidden();
  await page.locator(".menu-btn").click();
  await page.locator(".hexchip", { hasText: "Memória" }).click();
  await expect(page).toHaveURL(/#\/memoria$/);
  await expect(page.locator(".hexnav")).toBeHidden();
  for (const r of ["#/geral", "#/cardio", "#/simulacao", "#/biblioteca", "#/fontes"]) {
    await page.goto("./" + r);
    await expect(page.locator("main")).not.toContainText("A carregar…");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
  }
});

test("telemóvel: banco de modelos 3D cabe no ecrã", async ({ page }) => {
  await page.goto("./#/biblioteca"); await page.getByRole("tab", { name: "Modelos 3D" }).click();
  const larg = page.viewportSize()!.width;
  for (const b of [page.getByRole("button", { name: "Adicionar" }), page.getByRole("button", { name: "Importar pasta" })]) { const c = (await b.boundingBox())!; expect(c.x + c.width).toBeLessThanOrEqual(larg - 10); }
});
