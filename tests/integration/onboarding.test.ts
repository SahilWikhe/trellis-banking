import { beforeEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { db } from "@/lib/db";
import { POST } from "@/app/api/onboarding/route";
import { createUser, jsonResponse, memberSession } from "@/tests/support/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
const sessionMock = vi.mocked(getServerSession);

const application = {
  legalName: "Northline Electric LLC", dbaName: "Northline", legalType: "llc", industry: "Electrical",
  ein: "123456789", addressLine1: "1 Main Street", addressLine2: "", city: "Albany", state: "NY", postalCode: "12207",
  ownerFirstName: "Maria", ownerLastName: "Chen", ownerDob: "1985-02-14", ownerSsn: "987654321", ownerEmail: "member@test.local", outcome: "verified",
};

function request(body: unknown) { return new Request("http://localhost/api/onboarding", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }); }

describe("onboarding API", () => {
  beforeEach(async () => { sessionMock.mockResolvedValue(memberSession); await createUser(); });

  it("rejects unauthenticated submissions", async () => {
    sessionMock.mockResolvedValue(null);
    expect((await POST(request(application))).status).toBe(401);
  });

  it("creates verified entities, account, and number idempotently without persisting identity secrets", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: "enti_person" }))
      .mockResolvedValueOnce(jsonResponse({ id: "enti_business", verification_status: "verified" }))
      .mockResolvedValueOnce(jsonResponse({}))
      .mockResolvedValueOnce(jsonResponse({ id: "bacc_remote" }))
      .mockResolvedValueOnce(jsonResponse({ id: "acno_remote", account_number: "1234567890124821", routing_number: "121000248" }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request(application));
    expect(response.status).toBe(201);
    const business = await db.business.findUnique({ where: { userId: memberSession.user.id }, include: { bankAccounts: true, notifications: true } });
    expect(business).toMatchObject({ legalName: application.legalName, einLast4: "6789", verificationStatus: "VERIFIED" });
    expect(business?.bankAccounts[0]).toMatchObject({ columnBankAccountId: "bacc_remote", accountNumberLast4: "4821" });
    const persisted = JSON.stringify(business, (_, value) => typeof value === "bigint" ? value.toString() : value);
    expect(persisted).not.toContain(application.ein);
    expect(persisted).not.toContain(application.ownerSsn);
    expect(persisted).not.toContain(application.ownerDob);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it.each([["manual_review", "MANUAL_REVIEW"], ["denied", "DENIED"]])("persists %s without opening an account", async (outcome, expected) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({ id: "enti_person" })).mockResolvedValueOnce(jsonResponse({ id: `enti_${outcome}` })).mockResolvedValueOnce(jsonResponse({})));
    const response = await POST(request({ ...application, outcome }));
    expect(response.status).toBe(201);
    const business = await db.business.findUnique({ where: { userId: memberSession.user.id }, include: { bankAccounts: true } });
    expect(business?.verificationStatus).toBe(expected);
    expect(business?.bankAccounts).toHaveLength(0);
  });

  it("rejects duplicate applications before calling Column", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ id: "unused" })));
    await db.business.create({ data: { userId: memberSession.user.id, legalName: "Existing LLC", legalType: "llc", industry: "Trade", einLast4: "1234", addressLine1: "1 Main", city: "Albany", state: "NY", postalCode: "12207", ownerName: "Maria" } });
    expect((await POST(request(application))).status).toBe(409);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not persist a partial business when Column rejects the application", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ message: "Entity rejected" }, 422)));
    expect((await POST(request(application))).status).toBe(422);
    expect(await db.business.count()).toBe(0);
  });
});
