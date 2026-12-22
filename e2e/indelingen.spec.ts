import { expect, test, type Page } from "@playwright/test";

const widget = (id: string, type: string, x: number) => ({ id, type, x, y: 40, w: 330, h: 260, scale: 1, z: 1, locked: false, collapsed: false, data: {} });
async function open(page: Page) {
  await page.addInitScript((s) => { if (!localStorage.getItem("schoolbord:v1")) localStorage.setItem("schoolbord:v1", s); }, JSON.stringify({
    version: 1, activeTabId: "a", settings: {}, tabs: [{ id: "a", naam: "2B", strokes: [], widgets: [widget("n", "notities", 40), widget("t", "timer", 400), widget("s", "score", 740)] }],
  }));
  await page.goto("./");
  await expect(page.locator('[data-wid="t"]')).toBeVisible();
}
const vak = async (page: Page, id: string) => { await page.waitForTimeout(350); return (await page.locator(`[data-wid="${id}"]`).boundingBox())!; };
const rangschik = async (page: Page) => {
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Rangschikken" }).click();
};

test("Rangschikken laat uit meerdere indelingen kiezen, wisselen en teruggaan", async ({ page }) => {
  await open(page);
  const begin = await vak(page, "t");
  await rangschik(page);
  const balk = page.getByRole("toolbar", { name: "Kies een indeling" });
  await balk.getByRole("button", { name: "Even groot" }).click();
  const [n, t, s] = [await vak(page, "n"), await vak(page, "t"), await vak(page, "s")];
  expect(Math.abs(n.width - t.width)).toBeLessThan(3);
  expect(Math.abs(t.y - s.y)).toBeLessThan(3);
  await balk.getByRole("button", { name: "Wisselen" }).click();
  expect((await vak(page, "t")).x).toBeLessThan(t.x - 50);
  await balk.getByRole("button", { name: "Terug" }).click();
  await expect(balk).toHaveCount(0);
  const na = await vak(page, "t");
  expect(Math.abs(na.x - begin.x) + Math.abs(na.width - begin.width)).toBeLessThan(3);
});

test("de gekozen indeling blijft na verversen", async ({ page }) => {
  await open(page);
  await rangschik(page);
  const balk = page.getByRole("toolbar", { name: "Kies een indeling" });
  await balk.getByRole("button", { name: "Groot links" }).click();
  await balk.getByRole("button", { name: "Klaar" }).click();
  const voor = await vak(page, "n");
  await page.reload();
  const na = await vak(page, "n");
  expect(Math.abs(na.x - voor.x) + Math.abs(na.width - voor.width)).toBeLessThan(3);
  expect(na.width).toBeGreaterThan((await vak(page, "t")).width * 1.5);
});
