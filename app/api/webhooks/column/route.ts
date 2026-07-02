import { NextResponse } from "next/server";
import { Prisma, TransferStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { normalizeTransferStatus } from "@/lib/column";
import { validSignature } from "@/lib/webhook-signature";

type WebhookData = {
  id?: string;
  transfer_id?: string;
  status?: string;
  return_details?: Array<{ code?: string }>;
  return_reason?: string;
  settled_at?: string;
  bank_account_id?: string;
  amount?: number;
  is_incoming?: boolean;
  description?: string;
  currency_code?: string;
  balances?: { available_amount?: number; pending_amount?: number };
};

type ColumnWebhook = WebhookData & {
  type?: string;
  event_type?: string;
  data?: WebhookData;
  resource?: WebhookData;
};

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-column-signature") || request.headers.get("webhook-signature");
  if (!validSignature(raw, signature)) return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  let payload: ColumnWebhook;
  try { payload = JSON.parse(raw) as ColumnWebhook; } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const eventId = String(payload.id || request.headers.get("x-column-event-id") || "");
  const eventType = String(payload.type || payload.event_type || "unknown");
  if (!eventId) return NextResponse.json({ error: "Missing event ID" }, { status: 400 });
  try {
    await db.webhookEvent.create({ data: { columnEventId: eventId, eventType, payload: payload as Prisma.InputJsonValue } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ received: true, duplicate: true });
    throw error;
  }
  try {
    const data: WebhookData = payload.data || payload.resource || payload;
    const transferId = data.id || data.transfer_id;
    if (transferId) {
      const transfer = await db.transfer.findUnique({ where: { columnTransferId: String(transferId) }, include: { bankAccount: true } });
      if (transfer) {
        const status = normalizeTransferStatus(data.status) as TransferStatus;
        const returnCode = data.return_details?.[0]?.code || data.return_reason || null;
        await db.$transaction([
          db.transfer.update({ where: { id: transfer.id }, data: { status, returnCode, rawPayload: data as Prisma.InputJsonValue, settledAt: data.settled_at ? new Date(data.settled_at) : transfer.settledAt } }),
          db.notification.create({ data: { businessId: transfer.bankAccount.businessId, title: status === "RETURNED" ? "Payment returned" : "Payment status updated", message: `${transfer.description || transfer.rail + " transfer"} is now ${status.toLowerCase()}.` } }),
        ]);
      } else if (data.is_incoming && data.bank_account_id && data.amount) {
        const bankAccount = await db.bankAccount.findUnique({ where: { columnBankAccountId: data.bank_account_id } });
        if (bankAccount) {
          const pendingSimulation = await db.transfer.findFirst({
            where: { bankAccountId: bankAccount.id, direction: "INCOMING", amount: BigInt(data.amount), columnTransferId: { startsWith: "simulation_" }, status: "PENDING" },
            orderBy: { createdAt: "asc" },
          });
          const status = normalizeTransferStatus(data.status) as TransferStatus;
          if (pendingSimulation) {
            await db.transfer.update({ where: { id: pendingSimulation.id }, data: { columnTransferId: String(transferId), status, rawPayload: data as Prisma.InputJsonValue } });
          } else {
            await db.transfer.create({ data: { bankAccountId: bankAccount.id, columnTransferId: String(transferId), idempotencyKey: `webhook_${eventId}`, rail: eventType.includes("wire") ? "WIRE" : "ACH", direction: "INCOMING", status, amount: BigInt(data.amount), description: data.description || "Incoming transfer", rawPayload: data as Prisma.InputJsonValue } });
          }
          await db.notification.create({ data: { businessId: bankAccount.businessId, title: "Incoming payment updated", message: `${data.description || "Incoming transfer"} is now ${status.toLowerCase()}.` } });
        }
      }
    }
    const accountId = data.bank_account_id || (eventType.includes("bank_account") ? data.id : undefined);
    if (accountId && data.balances) await db.bankAccount.updateMany({ where: { columnBankAccountId: String(accountId) }, data: { availableBalance: BigInt(data.balances.available_amount || 0), pendingBalance: BigInt(data.balances.pending_amount || 0) } });
    await db.webhookEvent.update({ where: { columnEventId: eventId }, data: { processedAt: new Date() } });
    return NextResponse.json({ received: true });
  } catch (error) {
    await db.webhookEvent.update({ where: { columnEventId: eventId }, data: { processingError: error instanceof Error ? error.message : "Unknown processing error" } });
    return NextResponse.json({ error: "Event processing failed" }, { status: 500 });
  }
}
