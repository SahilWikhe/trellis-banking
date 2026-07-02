import { describe, expect, it } from "vitest";
import { cn, formatMoney, initials, maskAccount } from "@/lib/utils";
import { normalizeTransferStatus } from "@/lib/column";

describe("money and account formatting", () => {
  it("formats integer cents without floating point drift", () => expect(formatMoney(123456n)).toBe("$1,234.56"));
  it("masks account numbers", () => expect(maskAccount("4821")).toBe("•••• 4821"));
  it("handles missing account numbers", () => expect(maskAccount()).toBe("Not issued"));
  it("creates two-character initials", () => expect(initials("Maria Chen")).toBe("MC"));
  it("uses a safe fallback for initials", () => expect(initials()).toBe("TM"));
  it("merges Tailwind classes deterministically", () => expect(cn("px-2", false, "px-4")).toBe("px-4"));
});

describe("Column status normalization", () => {
  it.each([["initiated", "PENDING"], ["created", "PENDING"], ["submitted", "SUBMITTED"], ["settled", "SETTLED"], ["completed", "COMPLETED"], ["returned", "RETURNED"], ["cancelled", "CANCELLED"]])("maps %s", (input, output) => expect(normalizeTransferStatus(input)).toBe(output));
  it("fails closed for unknown states", () => expect(normalizeTransferStatus("mystery")).toBe("FAILED"));
});
