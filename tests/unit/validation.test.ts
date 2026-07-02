import { describe, expect, it } from "vitest";
import { achTransferSchema, counterpartySchema, onboardingSchema, simulationSchema } from "@/lib/validation";

describe("input validation", () => {
  it("rejects malformed routing numbers", () => expect(counterpartySchema.safeParse({ name: "Vendor", accountNumber: "12345", routingNumber: "123", accountType: "checking" }).success).toBe(false));
  it("accepts a complete sandbox application", () => expect(onboardingSchema.safeParse({ legalName: "Northline LLC", legalType: "llc", industry: "Electrical", ein: "123456789", addressLine1: "1 Main Street", city: "Albany", state: "NY", postalCode: "12207", ownerFirstName: "Maria", ownerLastName: "Chen", ownerDob: "1985-02-14", ownerSsn: "123456789", ownerEmail: "maria@example.com", outcome: "verified" }).success).toBe(true));
  it.each(["123", "abcdefghi", "1234567890"])("rejects invalid EIN %s", (ein) => expect(onboardingSchema.safeParse({ legalName: "Northline LLC", legalType: "llc", industry: "Electrical", ein, addressLine1: "1 Main Street", city: "Albany", state: "NY", postalCode: "12207", ownerFirstName: "Maria", ownerLastName: "Chen", ownerDob: "1985-02-14", ownerSsn: "123456789", ownerEmail: "maria@example.com", outcome: "verified" }).success).toBe(false));
  it("validates ACH amounts and return codes", () => {
    expect(achTransferSchema.safeParse({ bankAccountId: "a", counterpartyId: "c", amount: 100, description: "Invoice", returnCode: "R01" }).success).toBe(true);
    expect(achTransferSchema.safeParse({ bankAccountId: "a", counterpartyId: "c", amount: -1, description: "Invoice", returnCode: "R99" }).success).toBe(false);
  });
  it("requires positive simulation amounts when supplied", () => {
    expect(simulationSchema.safeParse({ bankAccountId: "a", type: "receive-ach", amount: 100 }).success).toBe(true);
    expect(simulationSchema.safeParse({ bankAccountId: "a", type: "receive-ach", amount: 0 }).success).toBe(false);
  });
});
