import { beforeEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { db } from "@/lib/db";
import { POST as createAch } from "@/app/api/transfers/ach/route";
import { POST as createBook } from "@/app/api/transfers/book/route";
import { POST as simulate } from "@/app/api/simulations/route";
import { adminSession, createBusinessFixture, createCounterpartyFixture, jsonResponse, memberSession } from "@/tests/support/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
const sessionMock = vi.mocked(getServerSession);
const post = (url: string, body: unknown) => new Request(`http://localhost${url}`, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

describe("transfers and simulations API", () => {
  beforeEach(() => sessionMock.mockResolvedValue(memberSession));

  it("records an empty-response ACH simulation as pending", async () => {
    const { account } = await createBusinessFixture();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));
    const response = await simulate(post("/api/simulations", { bankAccountId: account.id, type: "receive-ach", amount: 1234, description: "Client payment" }));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ status: "PENDING", amount: 1234, direction: "INCOMING" });
    expect(await db.transfer.findFirst()).toMatchObject({ columnTransferId: expect.stringMatching(/^simulation_/), amount: 1234n });
  });

  it("records wire simulations and rejects accounts without account numbers", async () => {
    const { account } = await createBusinessFixture();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));
    expect((await simulate(post("/api/simulations", { bankAccountId: account.id, type: "receive-wire", amount: 800 }))).status).toBe(201);
    await db.bankAccount.update({ where: { id: account.id }, data: { columnAccountNumberId: null } });
    expect((await simulate(post("/api/simulations", { bankAccountId: account.id, type: "receive-ach", amount: 100 }))).status).toBe(409);
  });

  it("enforces authentication and account ownership across transfer routes", async () => {
    sessionMock.mockResolvedValue(null);
    expect((await simulate(post("/api/simulations", {}))).status).toBe(401);
    expect((await createAch(post("/api/transfers/ach", {}))).status).toBe(401);
    expect((await createBook(post("/api/transfers/book", {}))).status).toBe(401);
    sessionMock.mockResolvedValue(memberSession);
    expect((await simulate(post("/api/simulations", { bankAccountId: "missing", type: "receive-ach", amount: 100 }))).status).toBe(404);
    expect((await createBook(post("/api/transfers/book", { bankAccountId: "missing", receiverBankAccountId: "bacc", amount: 100, description: "Nope" }))).status).toBe(404);
  });

  it("requires admin permission for forced settlement", async () => {
    const { account } = await createBusinessFixture();
    expect((await simulate(post("/api/simulations", { bankAccountId: account.id, type: "settle-ach" }))).status).toBe(403);
    await db.user.update({ where: { id: memberSession.user.id }, data: { role: "ADMIN", email: "admin@test.local" } });
    sessionMock.mockResolvedValue({ ...adminSession, user: { ...adminSession.user, id: memberSession.user.id } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));
    expect((await simulate(post("/api/simulations", { bankAccountId: account.id, type: "settle-ach" }))).status).toBe(200);
  });

  it("rejects insufficient ACH funds", async () => {
    const { business, account } = await createBusinessFixture();
    const counterparty = await createCounterpartyFixture(business.id);
    const response = await createAch(post("/api/transfers/ach", { bankAccountId: account.id, counterpartyId: counterparty.id, amount: 100_001, description: "Too much", returnCode: "NONE" }));
    expect(response.status).toBe(422);
    expect(await db.transfer.count()).toBe(0);
  });

  it.each([["NONE", undefined], ["R01", "RETURN_NSF"], ["R02", "RETURN_ACCOUNT_CLOSED"], ["R08", "RETURN_STOP_PAYMENT"], ["R29", "RETURN_UNAUTH"]])("creates ACH with %s mapping", async (returnCode, receiverName) => {
    const { business, account } = await createBusinessFixture();
    const counterparty = await createCounterpartyFixture(business.id);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: `acht_${returnCode}`, status: "submitted", amount: 2500 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await createAch(post("/api/transfers/ach", { bankAccountId: account.id, counterpartyId: counterparty.id, amount: 2500, description: "Supplier", returnCode }));
    expect(response.status).toBe(201);
    const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(sentBody.receiver_name).toBe(receiverName);
  });

  it("creates an internal book transfer for an owned sender account", async () => {
    const { account } = await createBusinessFixture();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ id: "book_1", status: "completed", amount: 500 })));
    const response = await createBook(post("/api/transfers/book", { bankAccountId: account.id, receiverBankAccountId: "bacc_receiver", amount: 500, description: "Internal" }));
    expect(response.status).toBe(201);
    expect(await db.transfer.findFirst()).toMatchObject({ rail: "BOOK", status: "COMPLETED", amount: 500n });
  });

  it("maps Column transfer failures without persisting a transfer", async () => {
    const { business, account } = await createBusinessFixture();
    const counterparty = await createCounterpartyFixture(business.id);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ message: "Column unavailable" }, 503)));
    const response = await createAch(post("/api/transfers/ach", { bankAccountId: account.id, counterpartyId: counterparty.id, amount: 100, description: "Invoice", returnCode: "NONE" }));
    expect(response.status).toBe(503);
    expect(await db.transfer.count()).toBe(0);
  });
});
