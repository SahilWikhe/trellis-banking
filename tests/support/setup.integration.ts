import "@testing-library/jest-dom/vitest";
import { beforeEach, vi } from "vitest";
import { db } from "@/lib/db";

beforeEach(async () => {
  await db.$transaction([
    db.notification.deleteMany(),
    db.webhookEvent.deleteMany(),
    db.transfer.deleteMany(),
    db.counterparty.deleteMany(),
    db.bankAccount.deleteMany(),
    db.business.deleteMany(),
    db.session.deleteMany(),
    db.account.deleteMany(),
    db.verificationToken.deleteMany(),
    db.user.deleteMany(),
  ]);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
