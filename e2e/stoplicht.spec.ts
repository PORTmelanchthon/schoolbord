import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, data: unknown, w = 620, h = 440) {
  await page.addInitScript((s) => { if (!localStorage.getItem("schoolbord:v1")) localStorage.setItem("schoolbord:v1", s); }, JSON.stringify({
    version: 1, activeTabId: "a", settings: {}, tabs: [{ id: "a", naam: "2B", strokes: [], widgets: [{ id: "s", type: "stoplicht", x: 20, y: 20, w, h, scale: 1, z: 1, locked: false, collapsed: false, data }] }],
  }));
  await page.goto("./");
}

test("stoplicht: lampen zijn de knoppen en de stand blijft na verversen", async ({ page }) => {
  await open(page, { active: null, labels: { rood: "Stilwerken", oranje: "Fluisteren", groen: "Vrij overleg" } }); // bord van een eerdere versie
  const licht = page.getByRole("group", { name: "Stoplicht" }), tekst = page.locator(".sl-label");
  await expect(tekst).toHaveText("Stilte");
  await licht.getByRole("button", { name: "Overleggen" }).click();
  await expect(tekst).toHaveText("Overleggen");
  await page.getByRole("button", { name: "Klassikaal" }).click();
  await expect(tekst).toHaveText("Klassikaal");
  await expect(licht.locator("[aria-pressed=true]")).toHaveCount(0); // geen lamp aan
  await page.reload();
  await expect(tekst).toHaveText("Klassikaal");
});

test("stoplicht: eigen tekst staat groot in beeld en past in een klein venster", async ({ page }) => {
  await open(page, { stand: "overleg", labels: { groen: "Samen overleggen over de opdracht" } }, 300, 300);
  await expect(page.locator(".sl-label")).toHaveText("Samen overleggen over de opdracht");
  const past = await page.locator(".sl").evaluate((v) => { const b = v.getBoundingClientRect(); return [...v.querySelectorAll(".sl-label, button")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom; }); });
  expect(past).toBe(true);
});

test("stoplicht: Alleen licht laat bij Klassikaal nooit een donker stoplicht zien", async ({ page }) => {
  await open(page, { stand: "klassikaal", active: "rood", weergave: "licht", labels: {} });
  await expect(page.getByRole("group", { name: "Stoplicht" }).locator("[aria-pressed=true]")).toHaveCount(1);
});
