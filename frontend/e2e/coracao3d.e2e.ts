import { Page, expect, test } from "@playwright/test";

// Sem placa gráfica o desenho é lento: esperas largas, mas nada de pausas fixas longas.
test.describe.configure({ timeout: 90_000 });
const erros: string[] = [];
test.beforeEach(({ page }) => { erros.length = 0; page.on("pageerror", (e) => erros.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/version\.json|favicon/.test(m.text())) erros.push(m.text()); if (/Malha em falta|THREE\.WebGLProgram|Shader Error/.test(m.text())) erros.push(m.text()); }); });
test.afterEach(() => { expect(erros).toEqual([]); });
const abrir = async (page: Page) => { await page.goto("./#/biblioteca"); await expect(page.locator('.c3d-cena[data-estado="pronto"]')).toBeVisible({ timeout: 45_000 }); };
const legenda = (page: Page, nome: string) => page.locator(".c3d-rots button", { hasText: nome }).first();

test("coração 3D: abre com legendas, ficha, corte e vista expandida, e cabe no ecrã", async ({ page }) => {
  const fora: string[] = []; page.on("request", (r) => { const u = new URL(r.url()); if (!["localhost", "127.0.0.1", ""].includes(u.hostname)) fora.push(r.url()); });
  await abrir(page);
  await expect(legenda(page, "Ventrículo direito")).toBeVisible({ timeout: 20_000 }); await legenda(page, "Ventrículo direito").click(); await expect(page.getByRole("heading", { name: "Ventrículo direito" })).toBeVisible();
  const c = await page.locator(".c3d").boundingBox(); expect(c!.y + c!.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  await page.getByRole("button", { name: "Quatro câmaras", exact: true }).click();
  await expect(legenda(page, "Válvula mitral")).toBeVisible({ timeout: 20_000 }); await expect(legenda(page, "Septo interventricular")).toBeVisible();
  await page.getByRole("button", { name: "Inteiro", exact: true }).click(); await page.getByRole("slider", { name: /Expandir/ }).fill("0.8");
  await expect(page.locator(".c3d-desl em").first()).toHaveText("80%");
  await page.getByRole("searchbox", { name: "Procurar estrutura" }).fill("mitral"); await page.locator(".c3d-grupo li button", { hasText: "Válvula mitral" }).click();
  await expect(page.locator(".c3d-nav span")).toHaveText("Válvula mitral"); await page.getByRole("button", { name: "Isolar" }).click(); await expect(page.getByRole("button", { name: "Isolar" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Créditos" }).click(); await expect(page.locator(".c3d-credtxt")).toContainText("CC BY 4.0"); expect(fora).toEqual([]);
});

test("coração 3D: clicar no modelo identifica a estrutura", async ({ page }) => {
  await abrir(page); await expect(legenda(page, "Ventrículo direito")).toBeVisible({ timeout: 20_000 });
  const t = (await page.locator(".c3d-tela").boundingBox())!; const p = page.locator(".c3d-fios circle"); const n = await p.count(); expect(n).toBeGreaterThan(5);
  const i = await page.locator(".c3d-rots button").evaluateAll((l) => l.findIndex((x) => x.textContent === "Ventrículo direito")); const x = Number(await p.nth(i).getAttribute("cx")), y = Number(await p.nth(i).getAttribute("cy"));
  await page.mouse.click(t.x + x, t.y + y); await expect(page.getByRole("heading", { name: "Ventrículo direito" })).toBeVisible();
});

test("coração 3D: fisiologia com ciclo sincronizado", async ({ page }) => {
  await abrir(page); await page.getByRole("tab", { name: "Fisiologia" }).click();
  const cur = page.locator(".c3d-ciclo .cur"); const a = await cur.getAttribute("x1"); await expect.poll(async () => cur.getAttribute("x1"), { timeout: 15_000 }).not.toBe(a);
  await page.getByRole("button", { name: "Pausar" }).click(); const fase = page.locator(".c3d-fase b"); const antes = await fase.textContent(); await page.getByRole("button", { name: "Fase seguinte" }).click(); await expect(fase).not.toHaveText(antes!);
  await page.getByRole("button", { name: "Ver em tabela" }).click(); await expect(page.locator(".c3d-ciclo tbody tr")).toHaveCount(7);
  await page.getByRole("button", { name: "Condução elétrica" }).click(); await expect(legenda(page, "Nó sinusal")).toBeVisible({ timeout: 20_000 });
});

test("coração 3D: procedimento passo a passo, a partir da pesquisa global", async ({ page }) => {
  await page.goto("./"); const pk = page.getByRole("dialog");
  await expect(async () => { if (!(await pk.isVisible())) await page.keyboard.press("Control+k"); await expect(pk).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 15_000 }); // a página pode ainda estar a montar
  await page.getByRole("dialog").getByRole("textbox").fill("TAVI"); await page.getByRole("dialog").getByText("Implante de uma válvula aórtica", { exact: false }).first().click();
  await expect(page.locator('.c3d-cena[data-estado="pronto"]')).toBeVisible({ timeout: 45_000 }); await expect(page.getByRole("heading", { name: "TAVI" })).toBeVisible(); await expect(page.locator(".c3d-nav span")).toContainText("1/4");
  const seguinte = page.locator(".c3d-nav").getByRole("button", { name: "Passo seguinte" }); await seguinte.click(); await expect(page.locator(".c3d-nav span")).toContainText("2/4 · Posicionar a prótese"); await seguinte.click(); await seguinte.click(); await expect(seguinte).toBeDisabled();
  await page.getByText("Vigilância de enfermagem").click(); await expect(page.getByText("bloqueio AV tardio", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Todos os procedimentos" }).click(); await expect(page.locator(".c3d-procs button")).toHaveCount(13);
});

test("coração 3D: atalho de Cardiologia e pesquisa abrem no sítio certo antes de o modelo carregar", async ({ page }) => {
  await page.goto("./#/cardio/1"); await page.locator(".ver3d").getByRole("button", { name: "Ablação de TRNAV" }).click();
  await expect(page.getByRole("heading", { name: /TRNAV/ })).toBeVisible({ timeout: 45_000 }); await expect(page).toHaveURL(/#\/biblioteca/);
  await page.keyboard.press("Control+k"); await page.getByRole("dialog").getByRole("textbox").fill("apêndice auricular esquerdo"); await page.getByRole("dialog").getByText("Coração 3D").first().waitFor();
  await page.getByRole("dialog").getByRole("option").filter({ hasText: "Coração 3D" }).filter({ hasText: /apêndice/i }).first().click(); await expect(page.locator(".c3d-nav span")).toContainText(/apêndice/i);
});
