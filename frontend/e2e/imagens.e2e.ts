import { readFileSync } from "node:fs";
import { Page } from "@playwright/test";
import { expect, test } from "./ajuda";

const b64 = (f: string) => readFileSync(`e2e/fixtures/${f}`).toString("base64");
/** Pasta de artigos verdadeira (sistema de ficheiros privado do browser), com um PDF com figuras e imagens soltas. */
async function pasta(page: Page) {
  await page.goto("./#/fontes");
  await page.evaluate(async ([pdf, png]) => {
    const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle("Biblioteca Clínica", { create: true }); const ecg = await raiz.getDirectoryHandle("ECG", { create: true });
    const por = async (d: any, n: string, b: string) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))); await w.close(); };
    await por(raiz, "manual.pdf", pdf); await por(ecg, "taquicardia-ventricular_01.png", png); await por(ecg, "ferias.png", png);
    await new Promise<void>((res, rej) => { const r = indexedDB.open("scc", 1); r.onupgradeneeded = () => r.result.createObjectStore("handles"); r.onerror = () => rej(r.error); r.onsuccess = () => { const t = r.result.transaction("handles", "readwrite"); t.objectStore("handles").put(raiz, "library"); t.oncomplete = () => { r.result.close(); res(); }; }; });
  }, [b64("figuras.pdf"), b64("tracado.png")]);
  await page.reload(); await page.getByRole("button", { name: /^(Indexar|Atualizar)/ }).first().click(); await expect(page.getByText("1 documentos indexados")).toBeVisible({ timeout: 20_000 });
}
async function web(page: Page) {
  const pedidos: string[] = []; const png = readFileSync("e2e/fixtures/tracado.png");
  await page.route("https://commons.wikimedia.org/**", (r) => { pedidos.push(new URL(r.request().url()).searchParams.get("gsrsearch")!); return r.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { query: { pages: [1, 2, 3, 4].map((i) => ({ pageid: i, index: i, title: `File:Ventricular tachycardia ${i}.png`, imageinfo: [{ mime: "image/png", width: 900, thumburl: `https://upload.wikimedia.org/500px-tv${i}.png`, url: `https://upload.wikimedia.org/tv${i}.png`, descriptionurl: `https://commons.wikimedia.org/wiki/File:TV${i}.png`, extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, Artist: { value: "<b>Autora</b>" }, ImageDescription: { value: "ECG com taquicardia ventricular" } } }] })) } } }); });
  await page.route("https://upload.wikimedia.org/**", (r) => r.fulfill({ contentType: "image/png", body: png })); return pedidos;
}
const ia = (page: Page, txt: (p: any) => string) => page.route(/(localhost|127\.0\.0\.1):11434\/api\/chat/, async (r) => { const p = JSON.parse(r.request().postData() ?? "{}"); await r.fulfill({ contentType: "application/x-ndjson", body: JSON.stringify({ message: { content: txt(p) } }) + "\n" + JSON.stringify({ done: true, done_reason: "stop" }) + "\n" }); });
const carregadas = (page: Page, sel: string) => page.locator(sel).evaluateAll((l) => l.every((x) => (x as HTMLImageElement).complete && (x as HTMLImageElement).naturalWidth > 0));

test("chat: pedir uma imagem mostra figuras da pasta local e da Web", async ({ page }) => {
  test.setTimeout(60_000); await pasta(page); const pedidos = await web(page); let sistema = "";
  await page.evaluate(() => localStorage.setItem("scc.settings.v1", JSON.stringify({ provider: "ollama", use_library: false })));
  await ia(page, (p) => { sistema = p.messages[0].content; return "Nos exemplos abaixo, repare no QRS largo e regular.\n\n[[IMAGENS: ventricular tachycardia ECG | taquicardia ventricular ECG]]"; });
  await page.goto("./#/geral"); await page.reload(); const ta = page.locator(".chat-input textarea"); await ta.fill("Mostre um exemplo de TV como imagem"); await ta.press("Enter");
  const g = page.locator(".gal"); await expect(g).toBeVisible(); expect(sistema).toContain("IMAGENS DE EXEMPLO"); await expect(page.locator(".msg.assistant")).not.toContainText("[[");
  const loc = g.locator("ul").first().locator("li"); await expect(loc).toHaveCount(2, { timeout: 20_000 }); await expect(loc.nth(0)).toContainText("taquicardia ventricular 01"); await expect(loc.nth(1)).toContainText("Figura 2. Taquicardia ventricular monomórfica"); await expect(loc.nth(1)).toContainText("p. 2");
  await expect(g.locator("ul").nth(1).locator("li")).toHaveCount(4); await expect(g).toContainText("Autora · CC BY-SA 4.0"); await expect.poll(() => carregadas(page, ".gal-lista img")).toBe(true); expect(pedidos).toEqual(["ventricular tachycardia ECG filetype:bitmap|drawing"]);
  // a figura do PDF aparece recortada (larga e baixa) e pode ver-se a página inteira
  await loc.nth(1).locator("button").click(); const d = page.getByRole("dialog"); const im = d.locator("img"); await expect(im).toBeVisible(); const f = async () => im.evaluate((x: any) => x.naturalWidth / x.naturalHeight); expect(await f()).toBeGreaterThan(1.5);
  await d.getByRole("button", { name: "Página inteira" }).click(); await expect.poll(f).toBeLessThan(0.8);
  await page.keyboard.press("ArrowRight"); await expect(d.getByRole("link", { name: /Wikimedia Commons/ })).toHaveAttribute("href", "https://commons.wikimedia.org/wiki/File:TV1.png"); await page.keyboard.press("Escape"); await expect(d).toBeHidden();
  // fica guardado na conversa, sem voltar a pesquisar
  await page.reload(); await page.locator(".chat-item button").first().click(); await expect(page.locator(".gal-lista li")).toHaveCount(6); await expect.poll(() => carregadas(page, ".gal-lista img")).toBe(true); expect(pedidos).toHaveLength(1);
});

test("chat: sem pedido só há um botão, e com a Web desligada nada é enviado", async ({ page }) => {
  const pedidos = await web(page); await page.goto("./#/geral"); await page.evaluate(() => localStorage.setItem("scc.settings.v1", JSON.stringify({ provider: "ollama", use_library: false, imagens_web: false }))); await page.reload();
  let resp = "A FA dá intervalos RR irregulares.\n[[IMAGENS: atrial fibrillation ECG | fibrilhação auricular ECG]]"; await ia(page, () => resp); const ta = page.locator(".chat-input textarea"); await ta.fill("Como reconheço a fibrilhação auricular?"); await ta.press("Enter");
  const b = page.getByRole("button", { name: "Ver imagens: fibrilhação auricular ECG" }); await expect(b).toBeVisible(); await expect(page.locator(".gal")).toHaveCount(0); await b.click();
  await expect(page.locator(".gal")).toContainText("Ainda não escolheu uma pasta"); await expect(page.locator(".gal")).toContainText("Pesquisa na Web desligada"); expect(pedidos).toEqual([]);
  await page.getByRole("button", { name: "Procurar na Web desta vez" }).click(); await expect(page.locator(".gal-lista li")).toHaveCount(4); expect(pedidos).toHaveLength(1);
  // modelo que não escreve o marcador: o dicionário local trata do pedido
  resp = "Não consigo mostrar imagens."; await ta.fill("mostre exemplo como imagem"); await ta.press("Enter"); await expect(page.locator(".gal")).toHaveCount(2); await expect(page.locator(".gal").nth(1).getByRole("searchbox")).toHaveValue("fibrilhação auricular ECG");
});

test("pasta: figura desenhada em linhas é recortada e diapositivo sem legenda também aparece", async ({ page }) => {
  await pasta(page); await web(page); await page.goto("./#/biblioteca"); await page.getByRole("tab", { name: "Imagens" }).click(); const q = page.getByRole("searchbox", { name: "Tema das imagens" }); const li = page.locator(".gal ul").first().locator("li");
  await q.fill("taquicardia supraventricular"); await page.keyboard.press("Enter"); await expect(li.first()).toContainText("Figura 12–3", { timeout: 20_000 }); await expect(li.first()).toContainText("p. 3"); await expect.poll(() => carregadas(page, ".gal-lista img")).toBe(true);
  const r = await li.first().locator("img").evaluate((x: any) => x.naturalWidth / x.naturalHeight); expect(r).toBeGreaterThan(0.95); expect(r).toBeLessThan(1.3); // a página inteira seria 0,71
  await q.fill("flutter"); await page.keyboard.press("Enter"); await expect(li.first()).toContainText("Página 4", { timeout: 20_000 }); await expect(li).toHaveCount(1);
});

test("Biblioteca › Imagens: temas prontos e pesquisa livre", async ({ page }) => {
  const pedidos = await web(page); await page.goto("./#/biblioteca"); await page.getByRole("tab", { name: "Imagens" }).click(); await page.getByRole("button", { name: "Pneumotórax radiografia" }).click(); await expect(page.locator(".gal-lista li")).toHaveCount(4); expect(pedidos[0]).toContain("pneumothorax chest X-ray");
  await page.getByRole("searchbox", { name: "Tema das imagens" }).fill("flutter"); await page.keyboard.press("Enter"); await expect.poll(() => pedidos.at(-1)).toContain("atrial flutter ECG");
});
