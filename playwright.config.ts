import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://127.0.0.1:3100", trace: "on-first-retry", screenshot: "only-on-failure" },
  webServer: [
    { command: "npx tsx tests/support/column-mock-server.ts", url: "http://127.0.0.1:4010/health", reuseExistingServer: false },
    {
      command: "npm run dev -- -p 3100",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: false,
      env: {
        DATABASE_URL: "postgresql://trellis:trellis@localhost:5432/trellis_test?schema=public",
        AUTH_SECRET: "e2e-auth-secret",
        NEXTAUTH_SECRET: "e2e-auth-secret",
        NEXTAUTH_URL: "http://127.0.0.1:3100",
        SMTP_HOST: "localhost",
        SMTP_PORT: "1025",
        EMAIL_FROM: "Trellis <banking@localhost>",
        COLUMN_API_KEY: "test_e2e",
        COLUMN_API_BASE_URL: "http://127.0.0.1:4010",
        COLUMN_WEBHOOK_SECRET: "e2e-webhook-secret",
        ADMIN_EMAILS: "admin@e2e.local",
        TRELLIS_OPERATING_ACCOUNT_ID: "bacc_operating",
      },
    },
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["iPhone 13"], browserName: "chromium" } },
  ],
});
