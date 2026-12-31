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
    expect(await page.locator("main").evaluate((m) => m.scrollWidth - m.clientWidth), r).toBeLessThanOrEqual(2); // nem dentro da área principal
  }
});

test("telemóvel: banco de modelos 3D cabe no ecrã", async ({ page }) => {
  await page.goto("./#/biblioteca"); await page.getByRole("tab", { name: "Modelos 3D" }).click();
  const larg = page.viewportSize()!.width;
  for (const b of [page.getByRole("button", { name: "Adicionar" }), page.getByRole("button", { name: "Importar pasta" })]) { const c = (await b.boundingBox())!; expect(c.x + c.width).toBeLessThanOrEqual(larg - 10); }
});

test("telemóvel: coração 3D com legendas numeradas e sem deslocamento horizontal", async ({ page }) => {
  test.setTimeout(90_000); await page.goto("./#/biblioteca"); await expect(page.locator('.c3d-cena[data-estado="pronto"]')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator(".c3d-nums li").first()).toBeVisible({ timeout: 20_000 }); const larg = page.viewportSize()!.width;
  for (const m of ["Anatomia", "Fisiologia", "Procedimentos"]) {
    await page.getByRole("tab", { name: m }).click(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
    for (const c of await page.locator(".c3d-topo > *, .c3d-modos > *").all()) { const b = await c.boundingBox(); if (b && b.width) expect(b.x + b.width).toBeLessThanOrEqual(larg + 1); }
  }
  await page.locator(".c3d-procs button", { hasText: "Coronariografia" }).click(); await expect(page.locator(".c3d-nav span")).toContainText("1/");
  await page.locator(".c3d-corpo .c3d-nota").last().scrollIntoViewIfNeeded(); // ao ler até ao fim, o modelo continua à vista
  const r = await page.evaluate(() => document.querySelector(".c3d-palco")!.getBoundingClientRect().top - document.querySelector(".content")!.getBoundingClientRect().top); expect(r).toBeGreaterThanOrEqual(-2);
});
