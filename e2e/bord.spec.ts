import { expect, test } from "@playwright/test";

// Fouten die we bewust negeren (bijv. hydratatie-waarschuwing door de klok in de prerender).
const negeer = [/Minified React error #418/, /fonts\.g/];

test("bord laadt zonder fouten en een widget toevoegen werkt", async ({ page }) => {
  const fouten: string[] = [];
  page.on("pageerror", (e) => fouten.push(e.message));
  page.on("console", (m) => m.type() === "error" && fouten.push(m.text()));
  await page.goto("./");
  await expect(page.getByText(/Klas 1/).first()).toBeVisible();
  await page.getByRole("button", { name: "Widgets" }).first().click();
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
  await page.getByRole("button", { name: "Widgets" }).first().click();
  await page.getByRole("button", { name: /Waar leggie dan/ }).first().click();
  await expect(page.getByRole("button", { name: /Twee teams/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Hele klas samen/ })).toBeVisible();
});

test("Menselijk lichaam opent met stelselknoppen en laadt het model", async ({ page }) => {
  const kapot: string[] = [];
  page.on("response", (r) => { if (r.status() >= 400 && /anatomie/.test(r.url())) kapot.push(`${r.status()} ${r.url()}`); });
  await page.goto("./");
  await page.getByRole("button", { name: "Widgets" }).first().click();
  // Eerst luisteren, dan klikken: het model kan sneller binnen zijn dan de knoppen zichtbaar worden.
  const skelet = page.waitForResponse((r) => r.url().includes("anatomie/skelet.bin.gz"));
  await page.getByRole("button", { name: /Menselijk lichaam/ }).first().click();
  await expect(page.getByRole("button", { name: "Skelet" })).toBeVisible();
  await expect(page.getByPlaceholder("Zoek orgaan")).toBeVisible();
  await skelet;
  const vrouw = page.waitForResponse((r) => r.url().includes("anatomie/vrouw/anatomie.json"));
  await page.getByRole("button", { name: "Vrouw", exact: true }).click();
  await vrouw;
  await expect(page.getByRole("button", { name: "Voortplanting" })).toBeVisible();
  expect(kapot, kapot.join("\n")).toEqual([]);
});

test("Verjaardag: leeftijd aanpassen en kaarsjes uitblazen", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Widgets" }).first().click();
  await page.getByRole("button", { name: /^Verjaardag/ }).first().click();
  await expect(page.locator("[data-kaars]")).toHaveCount(13);
  await page.getByRole("button", { name: "Ouder" }).click();
  await expect(page.locator("[data-kaars]")).toHaveCount(14);
  const raak = await page.locator('[data-kaars="12"] [data-raak]').boundingBox();
  await page.mouse.click(raak!.x + raak!.width / 2, raak!.y + raak!.height / 2);
  await expect(page.locator("[data-brandt]")).toHaveCount(13);
});
