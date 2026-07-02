import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Circle, Clock3 } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/utils";

export default async function TransactionDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions); if (!session) redirect("/signin");
  const { id } = await params;
  const transfer = await db.transfer.findFirst({ where: { id, bankAccount: { business: { userId: session.user.id } } }, include: { counterparty: true } }); if (!transfer) notFound();
  const terminal = ["SETTLED", "COMPLETED", "RETURNED", "FAILED", "CANCELLED"].includes(transfer.status);
  return <><h1 className="page-title">Transaction details</h1><p className="page-subtitle">Column reference {transfer.columnTransferId}</p><div className="dashboard-grid"><section className="card" style={{ padding: 30 }}><span className="eyebrow">{transfer.direction} {transfer.rail}</span><div style={{ font: "3.3rem Georgia", margin: "20px 0" }}>{formatMoney(transfer.amount)}</div><h2 style={{ marginBottom: 5 }}>{transfer.counterparty?.name || transfer.description}</h2><p style={{ color: "#66766e" }}>{transfer.description}</p>{transfer.returnCode && <div className="alert" style={{ background: "#ffe5df", color: "#96341f", marginTop: 25 }}>Return code: {transfer.returnCode}</div>}</section><section className="card" style={{ padding: 28 }}><strong>Status timeline</strong><div style={{ marginTop: 28, display: "grid", gap: 24 }}><div style={{ display: "flex", gap: 13 }}><CheckCircle2 color="#1f7a52"/><span><strong>Created</strong><small style={{ display: "block", color: "#718078", marginTop: 4 }}>{transfer.createdAt.toLocaleString()}</small></span></div><div style={{ display: "flex", gap: 13 }}>{terminal ? <CheckCircle2 color="#1f7a52"/> : <Clock3 color="#b78900"/>}<span><strong>{transfer.status.toLowerCase()}</strong><small style={{ display: "block", color: "#718078", marginTop: 4 }}>{terminal ? transfer.updatedAt.toLocaleString() : "Waiting for Column"}</small></span></div><div style={{ display: "flex", gap: 13, color: "#9ba7a1" }}><Circle/><span>Final reconciliation</span></div></div></section></div></>;
}
