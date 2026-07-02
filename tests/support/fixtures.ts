import { createHmac, randomUUID } from "node:crypto";
import type { Session } from "next-auth";
import { db } from "@/lib/db";

export const memberSession: Session = {
  expires: new Date(Date.now() + 3_600_000).toISOString(),
  user: { id: "test-user", email: "member@test.local", name: "Maria Chen", image: null, role: "MEMBER" },
};

export const adminSession: Session = {
  ...memberSession,
  user: { ...memberSession.user, id: "admin-user", email: "admin@test.local", role: "ADMIN" },
};

export async function createUser(session = memberSession) {
  return db.user.create({ data: { id: session.user.id, email: session.user.email, name: session.user.name, role: session.user.role, emailVerified: new Date() } });
}

export async function createBusinessFixture(session = memberSession) {
  await createUser(session);
  const business = await db.business.create({ data: { userId: session.user.id, legalName: "Northline Electric LLC", legalType: "llc", industry: "Electrical", einLast4: "6789", addressLine1: "1 Main Street", city: "Albany", state: "NY", postalCode: "12207", ownerName: "Maria Chen", columnEntityId: `enti_${randomUUID()}`, verificationStatus: "VERIFIED" } });
  const account = await db.bankAccount.create({ data: { businessId: business.id, columnBankAccountId: `bacc_${randomUUID()}`, columnAccountNumberId: `acno_${randomUUID()}`, displayName: "Operating account", accountNumberLast4: "4821", routingNumber: "121000248", availableBalance: 100_000n } });
  return { business, account };
}

export async function createCounterpartyFixture(businessId: string) {
  return db.counterparty.create({ data: { businessId, columnCounterpartyId: `cpty_${randomUUID()}`, name: "Williams Supply", accountType: "checking", accountNumberLast4: "9912", routingNumber: "121000248" } });
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function webhookRequest(payload: unknown, secret = "test-webhook-secret") {
  const raw = JSON.stringify(payload);
  const signature = createHmac("sha256", secret).update(raw).digest("hex");
  return new Request("http://localhost/api/webhooks/column", { method: "POST", body: raw, headers: { "Content-Type": "application/json", "x-column-signature": signature } });
}
