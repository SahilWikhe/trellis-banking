import { z } from "zod";

export const onboardingSchema = z.object({
  legalName: z.string().min(2).max(127),
  dbaName: z.string().max(127).optional(),
  legalType: z.enum(["sole-proprietorship", "llc", "corporation", "general-partnership", "professional-association", "non-profit", "other"]),
  industry: z.string().min(2).max(100),
  ein: z.string().regex(/^\d{9}$/, "Enter a 9-digit EIN"),
  addressLine1: z.string().min(3).max(127),
  addressLine2: z.string().max(127).optional(),
  city: z.string().min(2).max(64),
  state: z.string().length(2),
  postalCode: z.string().regex(/^\d{5}(-\d{4})?$/),
  ownerFirstName: z.string().min(1).max(64),
  ownerLastName: z.string().min(1).max(64),
  ownerDob: z.string().date(),
  ownerSsn: z.string().regex(/^\d{9}$/, "Enter a 9-digit SSN"),
  ownerEmail: z.string().email(),
  outcome: z.enum(["verified", "manual_review", "denied"]).default("verified"),
});

export const counterpartySchema = z.object({
  name: z.string().min(2).max(127),
  accountNumber: z.string().regex(/^\d{4,17}$/),
  routingNumber: z.string().regex(/^\d{9}$/),
  accountType: z.enum(["checking", "savings"]),
});

export const achTransferSchema = z.object({
  bankAccountId: z.string().min(1),
  counterpartyId: z.string().min(1),
  amount: z.number().int().positive().max(100_000_000),
  description: z.string().min(1).max(255),
  returnCode: z.enum(["NONE", "R01", "R02", "R08", "R29"]).default("NONE"),
});

export const simulationSchema = z.object({
  bankAccountId: z.string().min(1),
  type: z.enum(["receive-ach", "receive-wire", "settle-ach", "settle-wire"]),
  amount: z.number().int().positive().optional(),
  description: z.string().max(255).optional(),
});
