import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { MoveMoney } from "@/components/move-money";

export default async function PaymentsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");
  const business = await db.business.findUnique({ where: { userId: session.user.id }, include: { bankAccounts: true, counterparties: { orderBy: { name: "asc" } } } });
  if (!business) redirect("/onboarding");
  const account = business.bankAccounts[0];
  return <><div><h1 className="page-title">Move money</h1><p className="page-subtitle">Fund your account or pay a trusted recipient.</p></div>{account ? <MoveMoney account={{ id: account.id, balance: Number(account.availableBalance), last4: account.accountNumberLast4 }} counterparties={business.counterparties.map(c => ({ id: c.id, name: c.name, last4: c.accountNumberLast4 }))} operatingAccountId={process.env.TRELLIS_OPERATING_ACCOUNT_ID || ""}/> : <div className="form-card card"><h2>Account not available</h2><p style={{ color: "#607068" }}>Your business must be verified before a bank account can be opened.</p><span className={business.verificationStatus === "DENIED" ? "status status-error" : "status status-pending"}>{business.verificationStatus.toLowerCase().replace("_", " ")}</span></div>}</>;
}
