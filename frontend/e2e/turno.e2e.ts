import { expect, semear, test } from "./ajuda";

test("modo turno: cama, tarefa em atraso, bundle e passagem SBAR", async ({ page }) => {
  await page.goto("./#/turno/2");
  await page.getByLabel("Nova cama").fill("Cama 12");
  await page.getByRole("button", { name: "＋ Cama" }).click();
  const h = new Date(Date.now() - 10 * 60_000); const hh = `${String(h.getHours()).padStart(2, "0")}:${String(h.getMinutes()).padStart(2, "0")}`;
  await page.getByLabel("Hora da tarefa Cama 12").fill(hh);
  await page.getByLabel("Nova tarefa Cama 12").fill("Glicemia capilar");
  await page.getByLabel("Nova tarefa Cama 12").press("Enter");
  await expect(page.locator(".turno-dev")).toContainText(/atraso \d+ min/);
  await page.locator(".turno-bundles").getByRole("button", { name: /Cateter venoso central/ }).click();
  await expect(page.locator(".turno-bundle legend")).toBeVisible();
  await page.locator(".turno-dev").getByRole("button", { name: "feito" }).click();
  await expect(page.locator(".turno-dev")).toHaveCount(0);
  await page.getByLabel("Problema principal Cama 12").fill("Sr. João Silva, 70 anos");
  await expect(page.locator(".turno-cama .badge.warn")).toBeVisible();
  await page.reload();
  await expect(page.locator(".turno-nome")).toHaveText("Cama 12");
});

test("pacotes: guardar caso, exportar e importar", async ({ page }) => {
  await page.goto("./#/formacao/1");
  await page.getByRole("button", { name: "Dor torácica na enfermaria" }).click();
  for (let i = 0; i < 3; i++) await page.locator(".ci-passo").nth(i).locator(".ci-btn-op").first().click();
  await page.getByRole("button", { name: /Guardar caso/ }).click();
  await page.goto("./#/formacao/3");
  await page.getByLabel("Título do pacote").fill("Curso teste");
  await page.locator(".calc-chip", { hasText: "Dor torácica" }).locator("input").check();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Exportar pacote/ }).click()]);
  const f = await dl.path();
  await page.getByLabel(/Apagar caso/).click();
  await expect(page.getByText("Sem casos guardados.")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles(f!);
  await expect(page.getByRole("status")).toContainText("1 casos");
  await expect(page.locator(".calc-chip", { hasText: "Dor torácica" })).toBeVisible();
});

const conv = { id: "v1", profile: "geral", title: "Hipercaliemia", updated: Date.now(), messages: [
  { role: "user", content: "Tratamento da hipercaliemia grave?" },
  { role: "assistant", content: "O gluconato de cálcio estabiliza a membrana do miocárdio [F1]. A insulina com glicose desloca o potássio para dentro das células [F1]. Os astronautas comem gelado [F1].", sources: [{ n: 1, title: "Guia K", year: 2012, page: 2, path: "k.pdf", doi: null, type: "guideline" }],
    excertos: [{ n: 1, texto: "Gluconato de cálcio estabiliza a membrana do miocárdio. Insulina com glicose desloca o potássio para o meio intracelular, para dentro das células." }] },
] };

test("chat: verificar afirmações, selo de atualidade, partilha por ligação", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await semear(page, conv);
  await page.goto("./#/geral");
  await page.locator(".chat-item button", { hasText: "Hipercaliemia" }).click();
  await expect(page.locator(".msg.assistant .selo-antigo svg")).toBeVisible();
  await page.getByRole("button", { name: /Verificar/ }).click();
  await expect(page.locator(".verif-f")).toHaveCount(3);
  await expect(page.locator(".verif-f.v-suportada")).toHaveCount(2);
  await expect(page.locator(".verif-f.v-fraca")).toHaveCount(1);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Partilhar/ }).click();
  await expect(page.getByText("Ligação copiada ✓")).toBeVisible();
  const url: string = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain("#/partilha/");
  await page.goto("./" + url.slice(url.indexOf("#")));
  await expect(page.getByRole("heading", { name: "Hipercaliemia" })).toBeVisible();
  await page.getByRole("button", { name: /Importar para as minhas conversas/ }).click();
  await expect(page.locator(".chat-item", { hasText: "(partilhada)" })).toBeVisible();
});

test("chat: modelos de pergunta preenchem a caixa e selecionam o 1.º campo", async ({ page }) => {
  await page.goto("./#/geral");
  await page.getByRole("button", { name: "Modelos de pergunta" }).click();
  await page.getByRole("menuitem", { name: "Diagnóstico diferencial" }).click();
  const ta = page.locator(".chat-input textarea");
  await expect(ta).toHaveValue(/diagnósticos diferenciais/);
  await expect.poll(() => ta.evaluate((e: HTMLTextAreaElement) => e.value.slice(e.selectionStart, e.selectionEnd))).toBe("[sintomas/sinais]");
});

test("auditoria e painel Hoje", async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => localStorage.setItem("scc.auditoria.v1", JSON.stringify([{ t: Date.now(), provider: "gemini", modelo: "gemini-x", fim: "chat", chars: 1234, anexos: 0, ok: true, ms: 900 }])));
  await page.goto("./#/definicoes");
  await expect(page.locator(".audit table")).toContainText("Gemini (externo)");
  await expect(page.locator(".audit")).toContainText("1 enviados para fora");
  await semear(page, conv);
  await page.goto("./#/"); await page.reload();
  await expect(page.getByRole("complementary", { name: "Hoje" })).toContainText("Hipercaliemia");
});
