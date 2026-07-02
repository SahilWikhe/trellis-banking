import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { AlertTriangle, FlaskConical } from "lucide-react";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { DemoControls } from "@/components/demo-controls";

const returns = [["R01", "RETURN_NSF", "Insufficient funds"], ["R02", "RETURN_ACCOUNT_CLOSED", "Account closed"], ["R08", "RETURN_STOP_PAYMENT", "Stop payment"], ["R29", "RETURN_UNAUTH", "Unauthorized transaction"]];

export default async function AdminPage() {
  const session = await getServerSession(authOptions); if (!session) redirect("/signin");
  if (session.user.role !== "ADMIN" && !isAdminEmail(session.user.email)) redirect("/dashboard");
  const account = await db.bankAccount.findFirst({ where: { business: { userId: session.user.id } } });
  const eventCount = await db.webhookEvent.count();
  return <><div style={{ display: "flex", gap: 14, alignItems: "center" }}><span style={{ width: 46, height: 46, borderRadius: 14, background: "#dffb70", display: "grid", placeItems: "center" }}><FlaskConical/></span><div><h1 className="page-title">Sandbox demo center</h1><p className="page-subtitle">Trigger and explain Column&apos;s test-only behavior.</p></div></div><div className="dashboard-grid"><section className="card" style={{ padding: 28 }}><h2>Instant settlement</h2><p style={{ color: "#64746c", lineHeight: 1.6 }}>Bypass Federal Reserve operating hours and settle all currently eligible sandbox transfers.</p><DemoControls accountId={account?.id}/></section><section className="card" style={{ padding: 28 }}><h2>Webhook health</h2><div style={{ font: "2.8rem Georgia", margin: "22px 0 5px" }}>{eventCount}</div><span style={{ color: "#64746c", fontSize: ".85rem" }}>events received and deduplicated</span></section></div><section className="table-card card"><div className="table-header"><div><strong>ACH return scenarios</strong><span style={{ display: "block", color: "#6b7a73", fontSize: ".75rem", marginTop: 4 }}>Select these while sending an ACH payment</span></div></div><table className="data-table"><thead><tr><th>Code</th><th>Column receiver name</th><th>Outcome</th></tr></thead><tbody>{returns.map(row => <tr key={row[0]}><td><strong>{row[0]}</strong></td><td>{row[1]}</td><td>{row[2]}</td></tr>)}</tbody></table></section><div className="alert" style={{ marginTop: 20, display: "flex", gap: 10 }}><AlertTriangle size={18}/><span>Use business name <strong>Review</strong> or <strong>Denied</strong> during an admin onboarding demo to force those verification states.</span></div></>;
}
