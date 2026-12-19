import { defineConfig, devices } from "@playwright/test";

// Testes dos ecrãs (abrem a app compilada num Chromium). Correr: npm run build && npm run e2e
export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:4173/", trace: "off" },
  webServer: { command: "npx vite preview --port 4173 --strictPort", url: "http://localhost:4173/", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 800 } }, testIgnore: "**/telemovel.e2e.ts" },
    { name: "telemovel", use: { ...devices["Pixel 7"] }, testMatch: "**/telemovel.e2e.ts" },
  ],
});
