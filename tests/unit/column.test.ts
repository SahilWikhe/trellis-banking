import { afterEach, describe, expect, it, vi } from "vitest";
import { ColumnError, column, columnErrorResponse, columnRequest } from "@/lib/column";

describe("Column client", () => {
  const configuredKey = process.env.COLUMN_API_KEY;
  afterEach(() => {
    if (configuredKey) process.env.COLUMN_API_KEY = configuredKey;
    else delete process.env.COLUMN_API_KEY;
  });

  it("requires a sandbox key", async () => {
    delete process.env.COLUMN_API_KEY;
    await expect(columnRequest("/entities")).rejects.toMatchObject({ status: 503 });
  });

  it("uses the configurable base URL and idempotency key", async () => {
    process.env.COLUMN_API_KEY = "test_suite";
    process.env.COLUMN_API_BASE_URL = "http://column.test/";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "enti_1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(columnRequest("/entities", { method: "POST", body: { name: "Test" }, idempotencyKey: "once" })).resolves.toEqual({ id: "enti_1" });
    expect(fetchMock).toHaveBeenCalledWith("http://column.test/entities", expect.objectContaining({ method: "POST", headers: expect.objectContaining({ "Idempotency-Key": "once" }) }));
  });

  it("normalizes API failures", async () => {
    process.env.COLUMN_API_KEY = "test_suite";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Invalid account" }), { status: 422 })));
    await expect(columnRequest("/bad")).rejects.toMatchObject({ message: "Invalid account", status: 422 });
    expect(columnErrorResponse(new ColumnError("No funds", 422, { code: "insufficient" }))).toEqual({ status: 422, body: { error: "No funds", details: { code: "insufficient" } } });
    expect(columnErrorResponse(new Error("hidden"))).toEqual({ status: 500, body: { error: "Unexpected server error" } });
  });

  it("exposes typed wrappers for every supported Column operation", async () => {
    process.env.COLUMN_API_KEY = "test_suite";
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ id: "resource_1", status: "pending", amount: 100 }), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);
    await column.createBusiness({}, "1"); await column.createPerson({}, "2"); await column.linkPerson("enti_1", {}, "3");
    await column.getEntity("enti_1"); await column.createBankAccount({}, "4"); await column.createAccountNumber("bacc_1", "5");
    await column.createCounterparty({}, "6"); await column.createAch({}, "7"); await column.createBook({}, "8");
    await column.receiveAch({}); await column.receiveWire({}); await column.settleAch(); await column.settleWire();
    expect(fetchMock).toHaveBeenCalledTimes(13);
  });

  it("handles default GET requests and empty successful responses", async () => {
    process.env.COLUMN_API_KEY = "test_suite";
    delete process.env.COLUMN_API_BASE_URL;
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(columnRequest("/empty")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("https://api.column.com/empty", expect.objectContaining({ method: "GET", body: undefined }));
  });

  it("uses alternate and fallback API error messages", async () => {
    process.env.COLUMN_API_KEY = "test_suite";
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Denied" }), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 })));
    await expect(columnRequest("/denied")).rejects.toMatchObject({ message: "Denied" });
    await expect(columnRequest("/failed")).rejects.toMatchObject({ message: "Column request failed" });
  });
});
