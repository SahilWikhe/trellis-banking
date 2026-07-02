import { describe, expect, it } from "vitest";
import { columnRequest } from "@/lib/column";

const enabled = process.env.RUN_COLUMN_CONTRACT_TESTS === "1";

describe.skipIf(!enabled)("Column sandbox contract", () => {
  it("authenticates and returns the entity collection shape", async () => {
    expect(process.env.COLUMN_API_KEY).toMatch(/^test_/);
    delete process.env.COLUMN_API_BASE_URL;
    const response = await columnRequest<Record<string, unknown> | Array<unknown>>("/entities?limit=1");
    expect(response).toBeTruthy();
    expect(typeof response).toBe("object");
  });
});
