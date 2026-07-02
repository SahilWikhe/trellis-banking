import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { TransferDirection, TransferRail, TransferStatus } from "@prisma/client";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { column, columnErrorResponse } from "@/lib/column";
import { db } from "@/lib/db";
import { simulationSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const input = simulationSchema.parse(await request.json());
    const account = await db.bankAccount.findFirst({ where: { id: input.bankAccountId, business: { userId: session.user.id } } });
    if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    if (input.type.startsWith("settle") && !isAdminEmail(session.user.email) && session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    if (input.type === "settle-ach") { await column.settleAch(); return NextResponse.json({ ok: true }); }
    if (input.type === "settle-wire") { await column.settleWire(); return NextResponse.json({ ok: true }); }
    if (!account.columnAccountNumberId) return NextResponse.json({ error: "This account has no Column account number." }, { status: 409 });
    if (!input.amount) return NextResponse.json({ error: "A deposit amount is required." }, { status: 400 });
    const body = { destination_account_number_id: account.columnAccountNumberId, amount: input.amount, currency_code: "USD" };
    const remote = input.type === "receive-ach" ? await column.receiveAch(body) : await column.receiveWire(body);
    const simulationId = randomUUID();
    const transfer = await db.transfer.create({ data: { bankAccountId: account.id, columnTransferId: `simulation_${simulationId}`, idempotencyKey: simulationId, rail: input.type === "receive-ach" ? TransferRail.ACH : TransferRail.WIRE, direction: TransferDirection.INCOMING, status: TransferStatus.PENDING, amount: input.amount, description: input.description || "Sandbox deposit", rawPayload: remote } });
    return NextResponse.json({ ...transfer, amount: Number(transfer.amount) }, { status: 201 });
  } catch (error) { const result = columnErrorResponse(error); return NextResponse.json(result.body, { status: result.status }); }
}
