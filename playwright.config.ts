import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** Browser tests against the production build. Run `npm run build` first. */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /layout\.spec/ },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/app`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // No keys: the tests answer for the AI themselves, so results never depend on a provider.
    env: { ANTHROPIC_API_KEY: "", OPENAI_COMPAT_API_KEY: "", SARVAM_API_KEY: "", WOLFRAM_APP_ID: "", NEO4J_URI: "" },
  },
});
