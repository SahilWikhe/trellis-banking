import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { column, columnErrorResponse } from "@/lib/column";
import { db } from "@/lib/db";
import { onboardingSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const input = onboardingSchema.parse(await request.json());
    const existing = await db.business.findUnique({ where: { userId: session.user.id } });
    if (existing) return NextResponse.json({ error: "An application already exists." }, { status: 409 });

    const outcomeName = input.outcome === "manual_review" ? "Review" : input.outcome === "denied" ? "Denied" : input.legalName;
    const idempotencyBase = `trellis-onboarding-${session.user.id}`;
    const person = await column.createPerson({
      first_name: input.ownerFirstName,
      last_name: input.ownerLastName,
      date_of_birth: input.ownerDob,
      ssn: input.ownerSsn,
      email: input.ownerEmail,
      address: { line_1: input.addressLine1, line_2: input.addressLine2 || undefined, city: input.city, state: input.state.toUpperCase(), postal_code: input.postalCode, country_code: "US" },
    }, `${idempotencyBase}-person`);
    const entity = await column.createBusiness({
      business_name: outcomeName,
      dba_name: input.dbaName || undefined,
      ein: input.ein,
      ein_pending: false,
      legal_type: input.legalType,
      industry: input.industry,
      country_of_incorporation: "US",
      state_of_incorporation: input.state.toUpperCase(),
      address: { line_1: input.addressLine1, line_2: input.addressLine2 || undefined, city: input.city, state: input.state.toUpperCase(), postal_code: input.postalCode, country_code: "US" },
    }, `${idempotencyBase}-business`);
    await column.linkPerson(entity.id, { person_entity_id: person.id, roles: ["control_person", "beneficial_owner"], ownership_percentage: 100 }, `${idempotencyBase}-link`);

    const status = input.outcome === "verified" ? "VERIFIED" : input.outcome === "manual_review" ? "MANUAL_REVIEW" : "DENIED";
    let accountData: { columnBankAccountId: string; columnAccountNumberId?: string; accountNumberLast4?: string; routingNumber?: string } | undefined;
    if (status === "VERIFIED") {
      const bankAccount = await column.createBankAccount({ entity_id: entity.id, description: "Trellis business checking", display_name: "Operating account", currency_code: "USD" }, `${idempotencyBase}-account`);
      const accountNumber = await column.createAccountNumber(bankAccount.id, `${idempotencyBase}-number`);
      accountData = { columnBankAccountId: bankAccount.id, columnAccountNumberId: accountNumber.id, accountNumberLast4: accountNumber.account_number?.slice(-4), routingNumber: accountNumber.routing_number };
    }

    const business = await db.$transaction(async (tx) => {
      const created = await tx.business.create({ data: {
        userId: session.user.id, legalName: input.legalName, dbaName: input.dbaName || null, legalType: input.legalType,
        industry: input.industry, einLast4: input.ein.slice(-4), addressLine1: input.addressLine1, addressLine2: input.addressLine2 || null,
        city: input.city, state: input.state.toUpperCase(), postalCode: input.postalCode,
        ownerName: `${input.ownerFirstName} ${input.ownerLastName}`, columnEntityId: entity.id, verificationStatus: status,
      }});
      if (accountData) await tx.bankAccount.create({ data: { businessId: created.id, displayName: "Operating account", ...accountData } });
      await tx.notification.create({ data: { businessId: created.id, title: status === "VERIFIED" ? "Account approved" : "Application updated", message: status === "VERIFIED" ? "Your Trellis business account is ready." : `Your verification status is ${status.toLowerCase().replace("_", " ")}.` } });
      return created;
    });
    return NextResponse.json({ id: business.id, status: business.verificationStatus, requestId: randomUUID() }, { status: 201 });
  } catch (error) {
    const result = columnErrorResponse(error);
    if (error && typeof error === "object" && "issues" in error) return NextResponse.json({ error: "Please check the application fields.", details: error }, { status: 400 });
    return NextResponse.json(result.body, { status: result.status });
  }
}
