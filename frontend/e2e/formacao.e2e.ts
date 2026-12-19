import { expect, test } from "./ajuda";

test("flashcards: criar do quiz, estudar e registar a atividade", async ({ page }) => {
  await page.goto("./#/formacao");
  await page.getByRole("button", { name: "Do quiz SBV + DAE" }).click();
  await expect(page.getByRole("status")).toContainText("cartões adicionados");
  await page.getByRole("button", { name: /Estudar/ }).click();
  await page.getByRole("button", { name: "Mostrar resposta" }).click();
  await page.getByRole("button", { name: "Bem", exact: true }).click();
  await page.getByRole("button", { name: "Mostrar resposta" }).click();
  await page.getByRole("button", { name: "Fácil" }).click();
  await expect(page.locator(".fc-cartao")).toBeVisible();
});

test("caso interativo pronto: responder até ao desfecho e ver nas competências", async ({ page }) => {
  await page.goto("./#/formacao/1");
  await page.getByRole("button", { name: "Dor torácica na enfermaria" }).click();
  for (let i = 0; i < 3; i++) await page.locator(".ci-passo").nth(i).locator(".ci-btn-op").first().click();
  await expect(page.locator(".ci-fim")).toContainText("100%");
  await expect(page.locator(".ci-btn-op.certa")).toHaveCount(3);
});

test("simulação: modo equipa no relatório e monitor do instrutor noutra janela", async ({ page, context }) => {
  await page.goto("./#/simulacao");
  const [mon] = await Promise.all([context.waitForEvent("page"), page.getByRole("button", { name: /Abrir monitor do instrutor/ }).click()]);
  await expect(mon.getByText("À espera de uma sessão")).toBeVisible();
  await page.getByRole("button", { name: /AESP em diálise/ }).click();
  await expect(mon.locator(".mi-topo")).toContainText("AESP em diálise");
  await mon.getByRole("button", { name: /Mostrar respostas/ }).click();
  await expect(mon.locator(".mi-lado")).toContainText("Hipo/hipercaliemia");
  await page.getByText("Modo equipa", { exact: true }).click();
  await page.getByLabel("Líder", { exact: true }).fill("AR");
  await page.getByLabel(/Read-back/).check();
  await page.getByRole("button", { name: "Iniciar compressões 30:2" }).click();
  await page.locator("details", { hasText: "Causas reversíveis" }).locator("summary").click();
  await page.getByRole("button", { name: /Hipo\/hipercaliemia/ }).click();
  await page.locator(".tabs .btn", { hasText: "Cálcio EV" }).click();
  await expect(page.locator(".card").filter({ hasText: "Registo" }).last()).toContainText("Cálcio");
});
