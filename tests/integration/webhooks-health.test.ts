import { describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { GET as health } from "@/app/api/health/route";
import { createHealthHandler } from "@/lib/health";
import { POST as webhook } from "@/app/api/webhooks/column/route";
import { createBusinessFixture, webhookRequest } from "@/tests/support/fixtures";

describe("health and Column webhooks", () => {
  it("reports database health", async () => expect(await (await health()).json()).toEqual({ status: "ok", database: "connected" }));

  it("rejects invalid signatures and malformed payloads", async () => {
    expect((await webhook(new Request("http://localhost", { method: "POST", body: "{}" }))).status).toBe(401);
    const malformed = new Request("http://localhost", { method: "POST", body: "not-json", headers: { "x-column-signature": "0".repeat(64) } });
    expect((await webhook(malformed)).status).toBe(401);
  });

  it("rejects validly signed malformed JSON and missing event IDs", async () => {
    const { createHmac } = await import("node:crypto");
    const malformed = "not-json";
    const signature = createHmac("sha256", "test-webhook-secret").update(malformed).digest("hex");
    expect((await webhook(new Request("http://localhost", { method: "POST", body: malformed, headers: { "x-column-signature": signature } }))).status).toBe(400);
    expect((await webhook(webhookRequest({ type: "unknown" }))).status).toBe(400);
  });

  it("updates an existing transfer, balance, notification, and deduplicates replay", async () => {
    const { business, account } = await createBusinessFixture();
    await db.transfer.create({ data: { bankAccountId: account.id, columnTransferId: "acht_remote", idempotencyKey: "idem_1", rail: "ACH", direction: "OUTGOING", status: "PENDING", amount: 500n, description: "Supplier" } });
    const payload = { id: "evt_update", type: "ach.settled", data: { id: "acht_remote", status: "settled", bank_account_id: account.columnBankAccountId, balances: { available_amount: 99500, pending_amount: 0 } } };
    expect((await webhook(webhookRequest(payload))).status).toBe(200);
    expect(await db.transfer.findUnique({ where: { columnTransferId: "acht_remote" } })).toMatchObject({ status: "SETTLED" });
    expect(await db.bankAccount.findUnique({ where: { id: account.id } })).toMatchObject({ availableBalance: 99500n });
    expect(await db.notification.count({ where: { businessId: business.id } })).toBe(1);
    expect(await (await webhook(webhookRequest(payload))).json()).toEqual({ received: true, duplicate: true });
  });

  it("reconciles a synthetic incoming simulation with Column's real transfer ID", async () => {
    const { account } = await createBusinessFixture();
    await db.transfer.create({ data: { bankAccountId: account.id, columnTransferId: "simulation_local", idempotencyKey: "sim_1", rail: "ACH", direction: "INCOMING", status: "PENDING", amount: 1200n } });
    const payload = { id: "evt_incoming", type: "ach.incoming.settled", data: { id: "acht_real", status: "settled", is_incoming: true, bank_account_id: account.columnBankAccountId, amount: 1200 } };
    expect((await webhook(webhookRequest(payload))).status).toBe(200);
    expect(await db.transfer.findUnique({ where: { columnTransferId: "acht_real" } })).toMatchObject({ status: "SETTLED", amount: 1200n });
    expect(await db.transfer.count()).toBe(1);
  });

  it("creates unmatched incoming transfers and handles health degradation", async () => {
    const { account } = await createBusinessFixture();
    const payload = { id: "evt_new", type: "wire.incoming.settled", data: { id: "wire_real", status: "settled", is_incoming: true, bank_account_id: account.columnBankAccountId, amount: 2500, description: "New wire" } };
    expect((await webhook(webhookRequest(payload))).status).toBe(200);
    expect(await db.transfer.findUnique({ where: { columnTransferId: "wire_real" } })).toMatchObject({ rail: "WIRE", direction: "INCOMING", amount: 2500n });
    const degradedHealth = createHealthHandler({ $queryRawUnsafe: vi.fn().mockRejectedValue(new Error("offline")) });
    expect((await degradedHealth()).status).toBe(503);
  });

  it("supports resource payloads, event headers, return reasons, and settled timestamps", async () => {
    const { account } = await createBusinessFixture();
    await db.transfer.create({ data: { bankAccountId: account.id, columnTransferId: "acht_resource", idempotencyKey: "resource_1", rail: "ACH", direction: "OUTGOING", status: "PENDING", amount: 500n } });
    const payload = { type: "ach.returned", resource: { id: "acht_resource", status: "returned", return_reason: "R01", settled_at: "2026-07-01T12:00:00.000Z" } };
    const raw = JSON.stringify(payload);
    const { createHmac } = await import("node:crypto");
    const signature = createHmac("sha256", "test-webhook-secret").update(raw).digest("hex");
    const request = new Request("http://localhost", { method: "POST", body: raw, headers: { "x-column-signature": signature, "x-column-event-id": "evt_header" } });
    expect((await webhook(request)).status).toBe(200);
    expect(await db.transfer.findUnique({ where: { columnTransferId: "acht_resource" } })).toMatchObject({ status: "RETURNED", returnCode: "R01", settledAt: new Date("2026-07-01T12:00:00.000Z") });
    expect((await webhook(webhookRequest({ id: "evt_ignored", type: "unknown", data: { id: "missing_transfer", status: "pending" } }))).status).toBe(200);
  });
});
