import { ZodError } from "zod";

export class ColumnError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ColumnError";
  }
}

type ColumnOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: Record<string, unknown>;
  idempotencyKey?: string;
};

export async function columnRequest<T>(path: string, options: ColumnOptions = {}): Promise<T> {
  const apiKey = process.env.COLUMN_API_KEY;
  if (!apiKey?.startsWith("test_")) {
    throw new ColumnError("A Column sandbox key beginning with test_ is required.", 503);
  }

  const baseUrl = process.env.COLUMN_API_BASE_URL || "https://api.column.com";
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method: options.method || "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`:${apiKey}`).toString("base64")}`,
      "Content-Type": "application/json",
      ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new ColumnError(payload?.message || payload?.error || "Column request failed", response.status, payload);
  }
  return payload as T;
}

export type ColumnEntity = { id: string; verification_status?: string; business_name?: string };
export type ColumnBankAccount = { id: string; balances?: { available_amount?: number; pending_amount?: number }; available_balance?: number };
export type ColumnAccountNumber = { id: string; account_number?: string; routing_number?: string };
export type ColumnCounterparty = { id: string; name: string };
export type ColumnTransfer = {
  id: string;
  status: string;
  amount: number;
  created_at?: string;
  settled_at?: string;
  returned_at?: string;
  return_details?: Array<{ code?: string }>;
};

export const column = {
  createBusiness: (body: Record<string, unknown>, key: string) =>
    columnRequest<ColumnEntity>("/entities/business", { method: "POST", body, idempotencyKey: key }),
  createPerson: (body: Record<string, unknown>, key: string) =>
    columnRequest<ColumnEntity>("/entities/person", { method: "POST", body, idempotencyKey: key }),
  linkPerson: (entityId: string, body: Record<string, unknown>, key: string) =>
    columnRequest(`/entities/${entityId}/associated-persons`, { method: "POST", body, idempotencyKey: key }),
  getEntity: (id: string) => columnRequest<ColumnEntity>(`/entities/${id}`),
  createBankAccount: (body: Record<string, unknown>, key: string) =>
    columnRequest<ColumnBankAccount>("/bank-accounts", { method: "POST", body, idempotencyKey: key }),
  createAccountNumber: (bankAccountId: string, key: string) =>
    columnRequest<ColumnAccountNumber>(`/bank-accounts/${bankAccountId}/account-numbers`, {
      method: "POST",
      body: { description: "Trellis business checking" },
      idempotencyKey: key,
    }),
  createCounterparty: (body: Record<string, unknown>, key: string) =>
    columnRequest<ColumnCounterparty>("/counterparties", { method: "POST", body, idempotencyKey: key }),
  createAch: (body: Record<string, unknown>, key: string) =>
    columnRequest<ColumnTransfer>("/transfers/ach", { method: "POST", body, idempotencyKey: key }),
  createBook: (body: Record<string, unknown>, key: string) =>
    columnRequest<ColumnTransfer>("/transfers/book", { method: "POST", body, idempotencyKey: key }),
  receiveAch: (body: Record<string, unknown>) =>
    columnRequest<ColumnTransfer>("/simulate/receive-ach-credit", { method: "POST", body }),
  receiveWire: (body: Record<string, unknown>) =>
    columnRequest<ColumnTransfer>("/simulate/receive-wire", { method: "POST", body }),
  settleAch: () => columnRequest("/simulate/transfers/ach/settle", { method: "POST", body: {} }),
  settleWire: () => columnRequest("/simulate/transfers/wire/settle", { method: "POST", body: {} }),
};

export function normalizeTransferStatus(value?: string) {
  const status = (value || "pending").toUpperCase();
  if (["PENDING", "SUBMITTED", "SETTLED", "COMPLETED", "RETURNED", "FAILED", "CANCELLED"].includes(status)) return status;
  if (["INITIATED", "CREATED", "HOLD"].includes(status)) return "PENDING";
  return "FAILED";
}

export function columnErrorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return { status: 400, body: { error: "Invalid request", details: error.issues } };
  }
  if (error instanceof ColumnError) {
    return { status: error.status, body: { error: error.message, details: error.details } };
  }
  return { status: 500, body: { error: "Unexpected server error" } };
}
