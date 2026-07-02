import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney, maskAccount } from "@/lib/utils";

function statusClass(status: string) {
  if (["SETTLED", "COMPLETED"].includes(status)) return "status status-success";
  if (["RETURNED", "FAILED", "CANCELLED"].includes(status)) return "status status-error";
  return "status status-pending";
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");
  const business = await db.business.findUnique({ where: { userId: session.user.id }, include: { bankAccounts: { include: { transfers: { orderBy: { createdAt: "desc" }, take: 6, include: { counterparty: true } } } }, notifications: { where: { readAt: null }, take: 4 } } });
  if (!business) redirect("/onboarding");
  const account = business.bankAccounts[0];
  const transfers = account?.transfers || [];
  const outgoing = transfers.filter(t => t.direction === "OUTGOING").reduce((sum, t) => sum + t.amount, 0n);
  const incoming = transfers.filter(t => t.direction === "INCOMING").reduce((sum, t) => sum + t.amount, 0n);

  return <><div style={{ display: "flex", justifyContent: "space-between", gap: 20, alignItems: "end" }}><div><h1 className="page-title">Good to see you, {business.ownerName.split(" ")[0]}.</h1><p className="page-subtitle">Here&apos;s the latest across {business.legalName}.</p></div><span className={business.verificationStatus === "VERIFIED" ? "status status-success" : business.verificationStatus === "DENIED" ? "status status-error" : "status status-pending"}>{business.verificationStatus.replace("_", " ")}</span></div>
    <div className="dashboard-grid"><section className="account-card card"><div style={{ display: "flex", justifyContent: "space-between", position: "relative", zIndex: 2 }}><span><Landmark size={18}/> <small style={{ marginLeft: 7 }}>Business checking {maskAccount(account?.accountNumberLast4)}</small></span><small>USD</small></div><div className="account-card-balance">{formatMoney(account?.availableBalance || 0n)}</div><small style={{ opacity: .72 }}>Available balance</small><div className="quick-actions"><Link href="/payments?mode=add" className="quick-action"><Plus size={15} style={{ display: "inline", marginRight: 5 }}/>Add money</Link><Link href="/payments?mode=send" className="quick-action"><ArrowUpRight size={15} style={{ display: "inline", marginRight: 5 }}/>Send payment</Link><Link href="/transactions" className="quick-action">View activity</Link></div></section>
    <div style={{ display: "grid", gap: 20 }}><section className="metric-card card"><span style={{ color: "#65756d", fontSize: ".78rem" }}><ArrowDownLeft size={15} style={{ display: "inline" }}/> Money in</span><div className="metric-value">{formatMoney(incoming)}</div><small style={{ color: "#1f7a52" }}>Across recent activity</small></section><section className="metric-card card"><span style={{ color: "#65756d", fontSize: ".78rem" }}><ArrowUpRight size={15} style={{ display: "inline" }}/> Money out</span><div className="metric-value">{formatMoney(outgoing)}</div><small style={{ color: "#65756d" }}>Across recent activity</small></section></div></div>
    <section className="table-card card"><div className="table-header"><div><strong>Recent activity</strong><span style={{ display: "block", color: "#6b7a73", fontSize: ".75rem", marginTop: 4 }}>Your latest account movements</span></div><Link href="/transactions" style={{ color: "#1f7a52", fontSize: ".82rem", fontWeight: 750 }}>View all</Link></div>{transfers.length ? <table className="data-table"><thead><tr><th>Transaction</th><th>Date</th><th>Status</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead><tbody>{transfers.map(t => <tr key={t.id}><td><strong>{t.counterparty?.name || t.description || `${t.rail} transfer`}</strong><span style={{ display: "block", color: "#718078", fontSize: ".72rem", marginTop: 3 }}>{t.rail} · {t.direction.toLowerCase()}</span></td><td>{t.createdAt.toLocaleDateString()}</td><td><span className={statusClass(t.status)}>{t.status.toLowerCase()}</span></td><td style={{ textAlign: "right", fontWeight: 800, color: t.direction === "INCOMING" ? "#1f7a52" : "inherit" }}>{t.direction === "INCOMING" ? "+" : "−"}{formatMoney(t.amount)}</td></tr>)}</tbody></table> : <div className="empty">No transactions yet. Add funds to begin.</div>}</section>
  </>;
}
