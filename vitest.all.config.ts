import { defineConfig } from "vitest/config";
import path from "node:path";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgresql://trellis:trellis@localhost:5432/trellis_test?schema=public";
process.env.COLUMN_API_KEY = "test_automated_suite";
process.env.COLUMN_API_BASE_URL = "http://column.mock";
process.env.COLUMN_WEBHOOK_SECRET = "test-webhook-secret";
process.env.ADMIN_EMAILS = "admin@test.local";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/component/**/*.test.tsx", "tests/integration/**/*.test.ts"],
    globalSetup: ["tests/support/global-setup.ts"],
    setupFiles: ["tests/support/setup.ts", "tests/support/setup.integration.ts"],
    fileParallelism: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov", "json-summary"],
      include: ["lib/**/*.ts", "app/api/**/route.ts", "components/onboarding-form.tsx", "components/move-money.tsx", "components/demo-controls.tsx", "components/sidebar.tsx"],
      exclude: ["lib/db.ts", "app/api/auth/**"],
      thresholds: { lines: 85, functions: 85, statements: 85, branches: 85 },
    },
  },
});
