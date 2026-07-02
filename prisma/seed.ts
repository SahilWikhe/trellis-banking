import { PrismaClient, UserRole, VerificationStatus } from "@prisma/client";
import { loadEnvConfig } from "@next/env";
import { column } from "../lib/column";

loadEnvConfig(process.cwd());

const db = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAILS || "admin@example.com").split(",")[0].trim();
  const user = await db.user.upsert({ where: { email: adminEmail }, update: { role: UserRole.ADMIN }, create: { email: adminEmail, emailVerified: new Date(), role: UserRole.ADMIN, name: "Trellis Admin" } });
  const existing = await db.business.findUnique({ where: { userId: user.id }, include: { bankAccounts: true } });
  if (existing?.bankAccounts[0]) {
    console.log(`Trellis operating account already exists: ${existing.bankAccounts[0].columnBankAccountId}`);
    return;
  }
  const key = "trellis-operating-seed-v1";
  const entity = await column.createBusiness({ business_name: "Trellis Operating Company", ein: process.env.TRELLIS_OPERATING_EIN || "123456789", ein_pending: false, legal_type: "corporation", industry: "financial technology", country_of_incorporation: "US", state_of_incorporation: "DE", address: { line_1: "1209 Orange Street", city: "Wilmington", state: "DE", postal_code: "19801", country_code: "US" } }, `${key}-entity`);
  const account = await column.createBankAccount({ entity_id: entity.id, description: "Trellis operating account", display_name: "Trellis Operating", currency_code: "USD" }, `${key}-account`);
  const number = await column.createAccountNumber(account.id, `${key}-number`);
  const business = existing || await db.business.create({ data: { userId: user.id, legalName: "Trellis Operating Company", legalType: "corporation", industry: "financial technology", einLast4: (process.env.TRELLIS_OPERATING_EIN || "123456789").slice(-4), addressLine1: "1209 Orange Street", city: "Wilmington", state: "DE", postalCode: "19801", ownerName: "Trellis Admin", columnEntityId: entity.id, verificationStatus: VerificationStatus.VERIFIED } });
  await db.bankAccount.create({ data: { businessId: business.id, columnBankAccountId: account.id, columnAccountNumberId: number.id, displayName: "Trellis Operating", accountNumberLast4: number.account_number?.slice(-4), routingNumber: number.routing_number } });
  console.log(`Set TRELLIS_OPERATING_ACCOUNT_ID=${account.id}`);
}

main().finally(() => db.$disconnect());
