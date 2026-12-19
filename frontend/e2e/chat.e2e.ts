import { expect, semear, test } from "./ajuda";

const conv = { id: "c1", profile: "geral", title: "Fibromialgia", updated: Date.now(), messages: [
  { role: "user", content: "O que é fibromialgia?" },
  { role: "assistant", content: "**FACTO / Definição:** síndrome de dor crónica [F1].\n\n- Fadiga\n- Sono não reparador\n\n| A | B |\n|---|---|\n| 1 | 2 |", sources: [{ n: 1, title: "Revisão", year: 2024, page: 3, path: "r.pdf", doi: null, type: "revisao" }] },
] };

test("resposta formatada, ações e lista de conversas", async ({ page }) => {
  await semear(page, conv);
  await page.goto("./#/geral");
  await page.locator(".chat-item button", { hasText: "Fibromialgia" }).click();
  const r = page.locator(".msg.assistant").first();
  await expect(r.locator(".md-tag")).toHaveText("FACTO");
  await expect(r.locator("li")).toHaveCount(2);
  await expect(r.locator("table")).toBeVisible();
  await expect(r.getByRole("button", { name: /Regenerar/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Markdown/ })).toBeVisible();
  // editar a última pergunta repõe-na na caixa de texto
  await page.locator(".msg.user").getByRole("button", { name: /Editar/ }).click();
  await expect(page.locator(".chat-input textarea")).toHaveValue("O que é fibromialgia?");
  // renomear e fixar
  await page.locator(".chat-item").getByRole("button", { name: "Mudar o nome" }).click();
  await page.getByLabel("Novo nome").fill("Dor crónica");
  await page.keyboard.press("Enter");
  await page.locator(".chat-item").getByRole("button", { name: "Fixar no topo" }).click();
  await expect(page.locator(".chat-item").first()).toContainText("Dor crónica");
  await expect(page.locator(".chat-item").first().locator("button svg").first()).toBeVisible();
});

test("chat vazio mostra sugestões que preenchem a caixa", async ({ page }) => {
  await page.goto("./#/dialise");
  await page.getByRole("button", { name: /Hipotensão intradialítica/ }).click();
  await expect(page.locator(".chat-input textarea")).toHaveValue(/Hipotensão intradialítica/);
});

test("OCR local extrai o texto de um print", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("./#/geral");
  await page.locator(".chat-input input[type=file]").setInputFiles("e2e/fixtures/relatorio.png");
  await page.getByRole("button", { name: /Texto/ }).click();
  await expect(page.locator(".chat-input textarea")).toHaveValue(/Fração de ejeção: 35%/, { timeout: 100_000 });
});
