import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/utils";

export default async function TransactionsPage() {
  const session = await getServerSession(authOptions); if (!session) redirect("/signin");
  const transfers = await db.transfer.findMany({ where: { bankAccount: { business: { userId: session.user.id } } }, include: { counterparty: true }, orderBy: { createdAt: "desc" } });
  return <><h1 className="page-title">Transactions</h1><p className="page-subtitle">A complete history of money moving through Trellis.</p><section className="table-card card">{transfers.length ? <table className="data-table"><thead><tr><th>Transaction</th><th>Date</th><th>Rail</th><th>Status</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead><tbody>{transfers.map(t => <tr key={t.id}><td><Link href={`/transactions/${t.id}`}><strong>{t.counterparty?.name || t.description || "Transfer"}</strong></Link></td><td>{t.createdAt.toLocaleString()}</td><td>{t.rail}</td><td><span className={["SETTLED","COMPLETED"].includes(t.status) ? "status status-success" : ["FAILED","RETURNED"].includes(t.status) ? "status status-error" : "status status-pending"}>{t.status.toLowerCase()}</span></td><td style={{ textAlign: "right", fontWeight: 800 }}>{t.direction === "INCOMING" ? "+" : "−"}{formatMoney(t.amount)}</td></tr>)}</tbody></table> : <div className="empty">Your transaction history will appear here.</div>}</section></>;
}
