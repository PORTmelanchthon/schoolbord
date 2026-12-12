import { expect, test } from "@playwright/test";

test("meedoe-pagina voor leerlingen laadt", async ({ page }) => {
  await page.goto("./meedoen");
  await expect(page.getByText(/Pincode/i).first()).toBeVisible();
});
