import { expect, test } from "./ajuda";

const SECCOES = ["Consulta Geral", "Cardiologia", "Diálise", "Simulação", "Casos", "Memória", "Evidência", "Turno", "Formação", "Biblioteca 3D", "Fontes", "Definições"];

test("todas as secções abrem a partir do início, sem erros", async ({ page }) => {
  for (const s of SECCOES) {
    await page.goto("./");
    await page.locator(".hm-hex", { hasText: new RegExp(s.split(" ")[0], "i") }).first().click();
    await expect(page.locator(".hexchip.active")).toHaveAttribute("aria-label", new RegExp(s.split(" ")[0]));
    await expect(page.locator("main")).not.toContainText("A carregar…", { timeout: 10_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
  }
});

test("endereço por secção: F5 mantém e «voltar» regressa", async ({ page }) => {
  await page.goto("./#/cardio/2");
  await expect(page.getByRole("tab", { name: "Hemodinâmica" })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(page.getByRole("tab", { name: "Hemodinâmica" })).toHaveAttribute("aria-selected", "true");
  await page.locator(".hexchip", { hasText: "Memória" }).click();
  await expect(page).toHaveURL(/#\/memoria$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/cardio\/2$/);
  await page.keyboard.press("Alt+1");
  await expect(page).toHaveURL(/#\/geral$/);
});

test("Ctrl+K encontra e abre uma calculadora", async ({ page }) => {
  await page.goto("./#/memoria");
  await expect(page.locator(".hexchip.active")).toContainText("Memória");
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog", { name: "Pesquisa global" }).getByLabel("Pesquisar", { exact: true }).fill("qsofa");
  await expect(page.locator(".pk-res li").first()).toContainText("qSOFA");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#\/geral\/2$/);
  await expect(page.locator(".calc-form h3")).toHaveText("qSOFA");
});

test("Cardiologia: ferramentas ao lado do chat, recolhíveis", async ({ page }) => {
  await page.goto("./#/cardio");
  await expect(page.getByText("Calculadoras e ferramentas")).toBeVisible();
  await expect(page.locator(".chat-input textarea")).toBeVisible();
  await page.getByRole("button", { name: /Esconder ferramentas/ }).click();
  await expect(page.getByText("Calculadoras e ferramentas")).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: /Ferramentas e calculadoras/ })).toBeVisible();
});
