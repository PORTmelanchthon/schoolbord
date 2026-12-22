import { expect, test, type Page } from "@playwright/test";

// Fouten waarbij werk van de docent verdween. De woordwolkserver is nagebootst.
type W = { id: string; type: string; data: Record<string, unknown> };
const bord = (klassen: { id: string; naam: string; widgets: W[] }[]) => ({
  version: 1, activeTabId: klassen[0]!.id, settings: {},
  tabs: klassen.map((k) => ({ id: k.id, naam: k.naam, strokes: [], widgets: k.widgets.map((w, i) => ({ x: 20 + i * 520, y: 20, w: 500, h: 420, scale: 1, z: i + 1, ...w })) })),
});
async function open(page: Page, staat: unknown) {
  await page.goto("./");
  await page.evaluate((s) => localStorage.setItem("schoolbord:v1", JSON.stringify(s)), staat);
  await page.reload();
  await expect(page.locator(".sb-board")).toBeVisible();
}
const opslag = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("schoolbord:v1")!));
async function naarKlas(page: Page, naar: string) {
  await page.getByRole("button", { name: "Klas kiezen" }).click();
  await page.getByRole("button", { name: naar, exact: true }).click();
}

test("twee tabbladen overschrijven elkaar niet", async ({ page, context }) => {
  const vandaag = (id: string) => ({ id, type: "vandaag", data: { lesdoel: "oud", programma: "", huiswerk: "" } });
  await open(page, bord([{ id: "a", naam: "2B", widgets: [vandaag("w1")] }, { id: "b", naam: "3C", widgets: [vandaag("w2")] }]));
  const tweede = await context.newPage();
  await tweede.goto("./");
  await naarKlas(tweede, "3C");
  for (const [p, tekst] of [[page, "tekst in 2B"], [tweede, "tekst in 3C"]] as const) {
    await p.locator(".sb-widget").hover();
    await p.getByRole("button", { name: "Instellingen" }).click();
    await p.getByLabel("Lesstof").fill(tekst);
  }
  await expect.poll(async () => (await opslag(page)).tabs.map((t: { widgets: W[] }) => t.widgets[0]!.data["lesdoel"])).toEqual(["tekst in 2B", "tekst in 3C"]);
  // beide tabbladen blijven in rust: geen eindeloos heen en weer schrijven
  await page.waitForTimeout(800);
  const eerst = await page.evaluate(() => localStorage.getItem("schoolbord:v1"));
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => localStorage.getItem("schoolbord:v1"))).toBe(eerst);
});

test("meteen verversen na typen bewaart de tekst", async ({ page }) => {
  await open(page, bord([{ id: "a", naam: "2B", widgets: [{ id: "w1", type: "vandaag", data: { lesdoel: "oud", programma: "", huiswerk: "" } }] }]));
  await page.locator(".sb-widget").hover();
  await page.getByRole("button", { name: "Instellingen" }).click();
  await page.getByLabel("Lesstof").fill("net getypt");
  await page.reload();
  await expect(page.getByText("net getypt")).toBeVisible();
});

test("timer piept ook als een andere klas openstaat", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { piepjes: number };
    w.piepjes = 0;
    const oud = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { w.piepjes++; return oud.call(this); };
  });
  await open(page, bord([{ id: "a", naam: "2B", widgets: [] }, { id: "b", naam: "3C", widgets: [{ id: "t", type: "timer", data: { running: true, endAt: Date.now() + 6000, remaining: 6000, laatst: 6000 } }] }]));
  await expect(page.getByText("Timer van 3C is klaar")).toBeVisible({ timeout: 10_000 });
  expect(await page.evaluate(() => (window as unknown as { piepjes: number }).piepjes)).toBe(3);
  await page.getByRole("button", { name: "Naar klas" }).click();
  await expect(page.locator('[data-wid="t"]')).toBeVisible();
});

test("tekening schaalt mee en twee vingers geven twee lijnen", async ({ page }) => {
  await open(page, bord([{ id: "a", naam: "2B", widgets: [] }]));
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas")!;
    // vastleggen van een nagebootste vinger geeft anders een fout
    canvas.setPointerCapture = () => {};
    const stuur = (type: string, id: number, x: number, y: number) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true }));
    stuur("pointerdown", 1, 200, 300); stuur("pointerdown", 2, 800, 300);
    for (let i = 1; i < 6; i++) { stuur("pointermove", 1, 200, 300 + i * 20); stuur("pointermove", 2, 800, 300 + i * 20); }
    stuur("pointerup", 1, 200, 400); stuur("pointerup", 2, 800, 400);
  });
  await expect.poll(async () => (await opslag(page)).tabs[0].strokes.length).toBe(2);
  const lijnen: { points: [number, number][]; vlak: [number, number] }[] = (await opslag(page)).tabs[0].strokes;
  for (const l of lijnen) expect(new Set(l.points.map(([x]) => Math.round(x))).size).toBe(1);
  const inktX = () => page.evaluate(() => {
    const c = document.querySelector("canvas")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let min = c.width;
    for (let i = 3; i < d.length; i += 4) if (d[i]) min = Math.min(min, ((i - 3) / 4) % c.width);
    return min / c.width;
  });
  const voor = await inktX();
  const maat = page.viewportSize()!;
  await page.setViewportSize({ width: Math.round(maat.width * 0.7), height: Math.round(maat.height * 0.7) });
  await expect.poll(async () => Math.abs((await inktX()) - voor)).toBeLessThan(0.005);
});

test("woordwolk loopt door bij klas wisselen, inklappen en verversen; sluiten wist hem", async ({ page }) => {
  const acties: string[] = [];
  const ronde = { code: "1234", phase: "open", question: "Waar denk je aan bij water?", limit: 3, expiresAt: Date.now() + 1_800_000, words: [{ text: "rivier", count: 2 }], participants: 3, answered: 2, admissionOpen: true };
  await page.route("**/functions/v1/wordcloud", async (route) => {
    const { fn, data } = route.request().postDataJSON() as { fn: string; data: { action?: string } };
    acties.push(data?.action ?? fn);
    await route.fulfill({ json: fn === "createRound" ? { board: ronde, hostToken: "h".repeat(32) } : { ok: true, board: ronde } });
  });
  await open(page, bord([{ id: "a", naam: "2B", widgets: [{ id: "w1", type: "woordwolk", data: { question: "Waar denk je aan bij water?", limit: 3, filter: true, minutes: 30 } }] }, { id: "b", naam: "3C", widgets: [] }]));
  await page.getByRole("button", { name: "Start woordwolk" }).click();
  await expect(page.getByText("3 deelnemers")).toBeVisible();
  await naarKlas(page, "3C");
  await naarKlas(page, "2B");
  await expect(page.getByText("3 deelnemers")).toBeVisible();
  await page.reload();
  await expect(page.getByText("3 deelnemers")).toBeVisible();
  for (const optie of ["Inklappen", "Uitklappen"]) {
    await page.locator(".sb-widget").hover();
    await page.getByRole("button", { name: "Meer widgetopties" }).click();
    await page.getByRole("menuitem", { name: optie }).click();
  }
  await expect(page.getByText("3 deelnemers")).toBeVisible();
  expect(acties).not.toContain("clear");
  expect(JSON.stringify(await opslag(page))).not.toContain("hhhh"); // sleutel nooit in het bord
  await page.getByRole("button", { name: "Sluiten", exact: true }).click();
  await expect.poll(() => acties.includes("clear"), { timeout: 15_000 }).toBe(true);
});
