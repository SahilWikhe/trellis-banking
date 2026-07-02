import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { TransferDirection, TransferRail, TransferStatus } from "@prisma/client";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { column, columnErrorResponse, normalizeTransferStatus } from "@/lib/column";
import { db } from "@/lib/db";

const schema = z.object({ bankAccountId: z.string(), receiverBankAccountId: z.string(), amount: z.number().int().positive(), description: z.string().min(1).max(255) });

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const input = schema.parse(await request.json());
    const account = await db.bankAccount.findFirst({ where: { id: input.bankAccountId, business: { userId: session.user.id } } });
    if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    const key = randomUUID();
    const remote = await column.createBook({ sender_bank_account_id: account.columnBankAccountId, receiver_bank_account_id: input.receiverBankAccountId, amount: input.amount, currency_code: "USD", description: input.description }, key);
    const transfer = await db.transfer.create({ data: { bankAccountId: account.id, columnTransferId: remote.id, idempotencyKey: key, rail: TransferRail.BOOK, direction: TransferDirection.OUTGOING, status: normalizeTransferStatus(remote.status) as TransferStatus, amount: input.amount, description: input.description, rawPayload: remote } });
    return NextResponse.json({ ...transfer, amount: Number(transfer.amount) }, { status: 201 });
  } catch (error) { const result = columnErrorResponse(error); return NextResponse.json(result.body, { status: result.status }); }
}
