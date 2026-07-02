import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { column, columnErrorResponse } from "@/lib/column";
import { db } from "@/lib/db";
import { counterpartySchema } from "@/lib/validation";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await db.counterparty.findMany({ where: { business: { userId: session.user.id } }, orderBy: { name: "asc" } }));
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const input = counterpartySchema.parse(await request.json());
    const business = await db.business.findUnique({ where: { userId: session.user.id } });
    if (!business) return NextResponse.json({ error: "Complete onboarding first." }, { status: 409 });
    const key = `trellis-counterparty-${business.id}-${input.routingNumber}-${input.accountNumber}`;
    const remote = await column.createCounterparty({ name: input.name, description: input.name, routing_number: input.routingNumber, routing_number_type: "aba", account_number: input.accountNumber, account_type: input.accountType }, key);
    const counterparty = await db.counterparty.create({ data: { businessId: business.id, columnCounterpartyId: remote.id, name: input.name, accountType: input.accountType, accountNumberLast4: input.accountNumber.slice(-4), routingNumber: input.routingNumber } });
    return NextResponse.json(counterparty, { status: 201 });
  } catch (error) { const result = columnErrorResponse(error); return NextResponse.json(result.body, { status: result.status }); }
}
