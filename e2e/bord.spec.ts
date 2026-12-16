import { expect, test } from "@playwright/test";

/** Widgetmenu openen: op het bord staat een plusje ("Menu") dat Tekenen, Widgets en Rangschikken uitklapt. */
async function openWidgets(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Widgets" }).click();
}

// Fouten die we bewust negeren (bijv. hydratatie-waarschuwing door de klok in de prerender).
const negeer = [/Minified React error #418/, /fonts\.g/];

test("bord laadt zonder fouten en een widget toevoegen werkt", async ({ page }) => {
  const fouten: string[] = [];
  page.on("pageerror", (e) => fouten.push(e.message));
  page.on("console", (m) => m.type() === "error" && fouten.push(m.text()));
  await page.goto("./");
  await expect(page.getByText(/Klas 1/).first()).toBeVisible();
  await openWidgets(page);
  await page.getByRole("button", { name: /Timer & stopwatch/ }).first().click();
  await expect(page.getByRole("button", { name: /Start/ }).first()).toBeVisible();
  const echteFouten = fouten.filter((f) => !negeer.some((r) => r.test(f)));
  expect(echteFouten, echteFouten.join("\n")).toEqual([]);
});

test("geen kapotte afbeeldingen of bestanden", async ({ page }) => {
  const kapot: string[] = [];
  page.on("response", (r) => { if (r.status() >= 400 && !/fonts\.g/.test(r.url())) kapot.push(`${r.status()} ${r.url()}`); });
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  expect(kapot, kapot.join("\n")).toEqual([]);
});

test("Waar leggie dan? opent met startscherm", async ({ page }) => {
  await page.goto("./");
  await openWidgets(page);
  await page.getByRole("button", { name: /Waar leggie dan/ }).first().click();
  await expect(page.getByRole("button", { name: /Twee teams/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Hele klas samen/ })).toBeVisible();
});

test("Menselijk lichaam opent met stelselknoppen en laadt het model", async ({ page }) => {
  const kapot: string[] = [];
  page.on("response", (r) => { if (r.status() >= 400 && /anatomie/.test(r.url())) kapot.push(`${r.status()} ${r.url()}`); });
  await page.goto("./");
  await openWidgets(page);
  // Eerst luisteren, dan klikken: het model kan sneller binnen zijn dan de knoppen zichtbaar worden.
  const skelet = page.waitForResponse((r) => r.url().includes("anatomie/skelet.bin.gz"));
  await page.getByRole("button", { name: /Menselijk lichaam/ }).first().click();
  // Op smalle schermen staat het menu dicht.
  const menu = page.getByRole("button", { name: "Menu openen" });
  if (await menu.isVisible().catch(() => false)) await menu.click();
  await expect(page.getByRole("button", { name: "Skelet" })).toBeVisible();
  await expect(page.getByPlaceholder("Zoek orgaan")).toBeVisible();
  await skelet;
  const vrouw = page.waitForResponse((r) => r.url().includes("anatomie/vrouw/anatomie.json"));
  await page.getByRole("button", { name: "Vrouw", exact: true }).click();
  await vrouw;
  await expect(page.getByRole("button", { name: "Voortplanting" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Zwangerschap" })).toHaveCount(0);
  expect(kapot, kapot.join("\n")).toEqual([]);
});

test("Verjaardag: cijferkaarsen, leeftijd typen en vlammen uitblazen", async ({ page }) => {
  await page.goto("./");
  await openWidgets(page);
  await page.getByRole("button", { name: /^Verjaardag/ }).first().click();
  await expect(page.locator("[data-kaars]")).toHaveCount(2); // 13 = kaarsen "1" en "3"
  await page.getByRole("button", { name: "Ouder" }).click();
  await expect(page.getByLabel("Leeftijd")).toHaveValue("14");
  const leeftijd = page.getByLabel("Leeftijd");
  await leeftijd.click();
  await page.keyboard.type("120");
  await page.keyboard.press("Enter");
  await expect(leeftijd).toHaveValue("120");
  await expect(page.locator("[data-kaars]")).toHaveCount(3);
  // Tik op het midden van elke vlam (zoals een leerling doet): precies die kaars moet uitgaan.
  for (const i of [1, 0, 2]) {
    const vlam = await page.locator(`[data-kaars="${i}"] [data-brandt]`).boundingBox();
    await page.mouse.click(vlam!.x + vlam!.width / 2, vlam!.y + vlam!.height / 2);
    await expect(page.locator(`[data-kaars="${i}"] [data-brandt]`)).toHaveCount(0);
  }
});

test("Muziek: noot benoemen telt goed of fout en toont het juiste antwoord", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Widgets" }).first().click();
  await page.getByRole("button", { name: /^Muziek/ }).first().click();
  await expect(page.getByRole("tab", { name: "Noten lezen" })).toBeVisible();
  for (const n of ["C", "D", "E", "F", "G", "A", "B"]) await expect(page.getByRole("button", { name: n, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "C", exact: true }).click();
  await expect(page.locator(".mz-teller").filter({ hasText: /Goed|Fout/ }).filter({ hasText: "1" })).toHaveCount(1);
  await page.getByRole("button", { name: /Niveau/ }).click();
  // Het keuzemenu staat in een portal; dispatchEvent omdat Playwright de schaal van het bord niet meeneemt.
  await page.getByText("G- en F-sleutel door elkaar").dispatchEvent("click");
  await expect(page.getByRole("button", { name: "Fis", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bes", exact: true })).toBeVisible();
});
