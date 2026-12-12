import { defineConfig, devices } from "@playwright/test";

// Rooktests voor Schoolbord. BASE_URL bepaalt welke site getest wordt
// (lokaal: npm run build:pages + preview, nachtelijk: testsite en live site).
export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  retries: 1,
  reporter: [["list"], ["json", { outputFile: "e2e-results.json" }]],
  use: { baseURL: process.env["BASE_URL"] ?? "http://localhost:4173/", trace: "retain-on-failure",
    ...(process.env["CHROME_PATH"] ? { launchOptions: { executablePath: process.env["CHROME_PATH"] } } : {}) },
  projects: [
    { name: "digibord-4k", use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }, testIgnore: /woordwolk/ },
    { name: "laptop-2560", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } },
    { name: "telefoon", use: { ...devices["Pixel 7"], ...(process.env["CHROME_PATH"] ? { launchOptions: { executablePath: process.env["CHROME_PATH"] } } : {}) }, testMatch: /meedoen/ },
  ],
});
