import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { validSignature } from "@/lib/webhook-signature";

describe("Column webhook signatures", () => {
  it("accepts exact and sha256-prefixed signatures", () => {
    process.env.COLUMN_WEBHOOK_SECRET = "test-webhook-secret";
    const body = JSON.stringify({ id: "evt_1" });
    const signature = createHmac("sha256", "test-webhook-secret").update(body).digest("hex");
    expect(validSignature(body, signature)).toBe(true);
    expect(validSignature(body, `sha256=${signature}`)).toBe(true);
  });

  it("rejects missing, malformed, and incorrect signatures", () => {
    process.env.COLUMN_WEBHOOK_SECRET = "test-webhook-secret";
    expect(validSignature("{}", null)).toBe(false);
    expect(validSignature("{}", "short")).toBe(false);
    expect(validSignature("{}", "0".repeat(64))).toBe(false);
    delete process.env.COLUMN_WEBHOOK_SECRET;
    expect(validSignature("{}", "0".repeat(64))).toBe(false);
  });
});
