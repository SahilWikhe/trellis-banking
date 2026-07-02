import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { TransferDirection, TransferRail, TransferStatus } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { column, columnErrorResponse, normalizeTransferStatus } from "@/lib/column";
import { db } from "@/lib/db";
import { achTransferSchema } from "@/lib/validation";

const returnNames = { NONE: undefined, R01: "RETURN_NSF", R02: "RETURN_ACCOUNT_CLOSED", R08: "RETURN_STOP_PAYMENT", R29: "RETURN_UNAUTH" } as const;

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const input = achTransferSchema.parse(await request.json());
    const [account, counterparty] = await Promise.all([
      db.bankAccount.findFirst({ where: { id: input.bankAccountId, business: { userId: session.user.id } } }),
      db.counterparty.findFirst({ where: { id: input.counterpartyId, business: { userId: session.user.id } } }),
    ]);
    if (!account || !counterparty) return NextResponse.json({ error: "Account or recipient not found." }, { status: 404 });
    if (account.availableBalance < BigInt(input.amount)) return NextResponse.json({ error: "Insufficient available funds." }, { status: 422 });
    const idempotencyKey = randomUUID();
    const remote = await column.createAch({ bank_account_id: account.columnBankAccountId, counterparty_id: counterparty.columnCounterpartyId, amount: input.amount, currency_code: "USD", type: "CREDIT", same_day: false, description: input.description, company_entry_description: "PAYMENT", receiver_name: returnNames[input.returnCode] }, idempotencyKey);
    const transfer = await db.transfer.create({ data: { bankAccountId: account.id, counterpartyId: counterparty.id, columnTransferId: remote.id, idempotencyKey, rail: TransferRail.ACH, direction: TransferDirection.OUTGOING, status: normalizeTransferStatus(remote.status) as TransferStatus, amount: input.amount, description: input.description, rawPayload: remote } });
    return NextResponse.json({ ...transfer, amount: Number(transfer.amount) }, { status: 201 });
  } catch (error) { const result = columnErrorResponse(error); return NextResponse.json(result.body, { status: result.status }); }
}
