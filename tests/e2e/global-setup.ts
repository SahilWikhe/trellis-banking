import { PrismaClient } from "@prisma/client";
import prepareDatabase from "../support/global-setup";

export default async function globalSetup() {
  process.env.TEST_DATABASE_URL = "postgresql://trellis:trellis@localhost:5432/trellis_test?schema=public";
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  await prepareDatabase();
  const db = new PrismaClient();
  await db.$transaction([
    db.notification.deleteMany(), db.webhookEvent.deleteMany(), db.transfer.deleteMany(), db.counterparty.deleteMany(),
    db.bankAccount.deleteMany(), db.business.deleteMany(), db.session.deleteMany(), db.account.deleteMany(),
    db.verificationToken.deleteMany(), db.user.deleteMany(),
  ]);
  const admin = await db.user.create({ data: { id: "e2e-admin", email: "admin@e2e.local", name: "Trellis Admin", role: "ADMIN", emailVerified: new Date() } });
  const business = await db.business.create({ data: { userId: admin.id, legalName: "Northline Electric LLC", legalType: "llc", industry: "Electrical", einLast4: "6789", addressLine1: "1 Main Street", city: "Albany", state: "NY", postalCode: "12207", ownerName: "Maria Chen", columnEntityId: "enti_e2e_admin", verificationStatus: "VERIFIED" } });
  await db.bankAccount.create({ data: { businessId: business.id, columnBankAccountId: "bacc_e2e_admin", columnAccountNumberId: "acno_e2e_admin", displayName: "Operating account", accountNumberLast4: "4821", routingNumber: "121000248", availableBalance: 100_000n } });
  await db.user.create({ data: { id: "e2e-member", email: "member@e2e.local", name: "New Member", role: "MEMBER", emailVerified: new Date() } });
  await db.session.createMany({ data: [
    { id: "e2e-admin-session", sessionToken: "e2e-admin-token", userId: "e2e-admin", expires: new Date(Date.now() + 3_600_000) },
    { id: "e2e-member-session", sessionToken: "e2e-member-token", userId: "e2e-member", expires: new Date(Date.now() + 3_600_000) },
  ] });
  await db.$disconnect();
}
