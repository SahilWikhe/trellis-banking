import { createHmac, timingSafeEqual } from "crypto";

export function validSignature(raw: string, provided: string | null) {
  const secret = process.env.COLUMN_WEBHOOK_SECRET;
  if (!secret || !provided) return false;
  const signature = provided.replace(/^sha256=/, "");
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  if (signature.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
