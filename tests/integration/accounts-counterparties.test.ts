import { beforeEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { db } from "@/lib/db";
import { GET as getAccounts } from "@/app/api/accounts/route";
import { GET as getCounterparties, POST as createCounterparty } from "@/app/api/counterparties/route";
import { createBusinessFixture, jsonResponse, memberSession } from "@/tests/support/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
const sessionMock = vi.mocked(getServerSession);

describe("accounts and counterparties API", () => {
  beforeEach(() => sessionMock.mockResolvedValue(memberSession));

  it("rejects unauthenticated account reads", async () => {
    sessionMock.mockResolvedValue(null);
    expect((await getAccounts()).status).toBe(401);
  });

  it("returns owned accounts with JSON-safe balances", async () => {
    const { account } = await createBusinessFixture();
    const response = await getAccounts();
    const body = await response.json();
    expect(body).toEqual([expect.objectContaining({ id: account.id, availableBalance: 100000 })]);
  });

  it("creates and lists a Column counterparty without storing the full account number", async () => {
    const { business } = await createBusinessFixture();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ id: "cpty_remote", name: "New Vendor" })));
    const response = await createCounterparty(new Request("http://localhost/api/counterparties", { method: "POST", body: JSON.stringify({ name: "New Vendor", accountNumber: "12345678", routingNumber: "121000248", accountType: "checking" }) }));
    expect(response.status).toBe(201);
    expect(await db.counterparty.findFirst({ where: { businessId: business.id } })).toMatchObject({ accountNumberLast4: "5678", routingNumber: "121000248" });
    const list = await (await getCounterparties()).json();
    expect(list).toHaveLength(1);
    expect(JSON.stringify(list)).not.toContain("12345678");
  });

  it("rejects unauthenticated counterparty access", async () => {
    sessionMock.mockResolvedValue(null);
    expect((await getCounterparties()).status).toBe(401);
    expect((await createCounterparty(new Request("http://localhost", { method: "POST", body: "{}" }))).status).toBe(401);
  });

  it("validates recipient fields and requires onboarding", async () => {
    await db.user.create({ data: { id: memberSession.user.id, email: memberSession.user.email } });
    const noBusiness = await createCounterparty(new Request("http://localhost/api/counterparties", { method: "POST", body: JSON.stringify({ name: "Vendor", accountNumber: "12345678", routingNumber: "121000248", accountType: "checking" }) }));
    expect(noBusiness.status).toBe(409);
    const invalid = await createCounterparty(new Request("http://localhost/api/counterparties", { method: "POST", body: JSON.stringify({ name: "V", accountNumber: "1", routingNumber: "1", accountType: "checking" }) }));
    expect(invalid.status).toBe(400);
  });
});
