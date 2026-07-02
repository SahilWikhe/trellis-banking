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
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/support/global-setup.ts"],
    setupFiles: ["tests/support/setup.integration.ts"],
    fileParallelism: false,
  },
});
