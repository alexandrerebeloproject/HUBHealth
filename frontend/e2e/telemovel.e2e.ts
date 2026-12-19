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
