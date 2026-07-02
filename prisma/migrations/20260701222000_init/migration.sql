CREATE TYPE "UserRole" AS ENUM ('MEMBER', 'ADMIN');
CREATE TYPE "VerificationStatus" AS ENUM ('NOT_STARTED', 'PENDING', 'VERIFIED', 'MANUAL_REVIEW', 'DENIED');
CREATE TYPE "TransferRail" AS ENUM ('ACH', 'WIRE', 'BOOK');
CREATE TYPE "TransferDirection" AS ENUM ('INCOMING', 'OUTGOING');
CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'SUBMITTED', 'SETTLED', 'COMPLETED', 'RETURNED', 'FAILED', 'CANCELLED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL, "name" TEXT, "email" TEXT, "emailVerified" TIMESTAMP(3), "image" TEXT,
  "role" "UserRole" NOT NULL DEFAULT 'MEMBER', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Account" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "type" TEXT NOT NULL, "provider" TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL, "refresh_token" TEXT, "access_token" TEXT, "expires_at" INTEGER,
  "token_type" TEXT, "scope" TEXT, "id_token" TEXT, "session_state" TEXT,
  CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Session" (
  "id" TEXT NOT NULL, "sessionToken" TEXT NOT NULL, "userId" TEXT NOT NULL, "expires" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "VerificationToken" ("identifier" TEXT NOT NULL, "token" TEXT NOT NULL, "expires" TIMESTAMP(3) NOT NULL);
CREATE TABLE "Business" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "legalName" TEXT NOT NULL, "dbaName" TEXT,
  "legalType" TEXT NOT NULL, "industry" TEXT NOT NULL, "einLast4" TEXT NOT NULL, "addressLine1" TEXT NOT NULL,
  "addressLine2" TEXT, "city" TEXT NOT NULL, "state" TEXT NOT NULL, "postalCode" TEXT NOT NULL,
  "ownerName" TEXT NOT NULL, "columnEntityId" TEXT, "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  "denialReason" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "BankAccount" (
  "id" TEXT NOT NULL, "businessId" TEXT NOT NULL, "columnBankAccountId" TEXT NOT NULL,
  "columnAccountNumberId" TEXT, "displayName" TEXT NOT NULL, "accountNumberLast4" TEXT, "routingNumber" TEXT,
  "availableBalance" BIGINT NOT NULL DEFAULT 0, "pendingBalance" BIGINT NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "BankAccount_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Counterparty" (
  "id" TEXT NOT NULL, "businessId" TEXT NOT NULL, "columnCounterpartyId" TEXT NOT NULL, "name" TEXT NOT NULL,
  "accountType" TEXT NOT NULL, "accountNumberLast4" TEXT NOT NULL, "routingNumber" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Counterparty_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Transfer" (
  "id" TEXT NOT NULL, "bankAccountId" TEXT NOT NULL, "counterpartyId" TEXT, "columnTransferId" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL, "rail" "TransferRail" NOT NULL, "direction" "TransferDirection" NOT NULL,
  "status" "TransferStatus" NOT NULL, "amount" BIGINT NOT NULL, "description" TEXT, "returnCode" TEXT,
  "rawPayload" JSONB, "settledAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Transfer_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "WebhookEvent" (
  "id" TEXT NOT NULL, "columnEventId" TEXT NOT NULL, "eventType" TEXT NOT NULL, "payload" JSONB NOT NULL,
  "processedAt" TIMESTAMP(3), "processingError" TEXT, "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Notification" (
  "id" TEXT NOT NULL, "businessId" TEXT NOT NULL, "title" TEXT NOT NULL, "message" TEXT NOT NULL,
  "readAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");
CREATE UNIQUE INDEX "Business_userId_key" ON "Business"("userId");
CREATE UNIQUE INDEX "Business_columnEntityId_key" ON "Business"("columnEntityId");
CREATE UNIQUE INDEX "BankAccount_columnBankAccountId_key" ON "BankAccount"("columnBankAccountId");
CREATE UNIQUE INDEX "BankAccount_columnAccountNumberId_key" ON "BankAccount"("columnAccountNumberId");
CREATE UNIQUE INDEX "Counterparty_columnCounterpartyId_key" ON "Counterparty"("columnCounterpartyId");
CREATE UNIQUE INDEX "Transfer_columnTransferId_key" ON "Transfer"("columnTransferId");
CREATE UNIQUE INDEX "Transfer_idempotencyKey_key" ON "Transfer"("idempotencyKey");
CREATE UNIQUE INDEX "WebhookEvent_columnEventId_key" ON "WebhookEvent"("columnEventId");

ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Business" ADD CONSTRAINT "Business_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Counterparty" ADD CONSTRAINT "Counterparty_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "Counterparty"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
