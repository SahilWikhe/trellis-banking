import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function NotificationsPage() { const session = await getServerSession(authOptions); if (!session) redirect("/signin"); const items = await db.notification.findMany({ where: { business: { userId: session.user.id } }, orderBy: { createdAt: "desc" } }); return <><h1 className="page-title">Notifications</h1><p className="page-subtitle">Important changes to your account and payments.</p><div style={{ display: "grid", gap: 12, marginTop: 28 }}>{items.length ? items.map(item => <article className="card" style={{ padding: 20, display: "flex", gap: 15 }} key={item.id}><span style={{ width: 38, height: 38, background: "#edf3ec", borderRadius: 12, display: "grid", placeItems: "center" }}><Bell size={18}/></span><div><strong>{item.title}</strong><p style={{ color: "#64746c", margin: "6px 0", fontSize: ".86rem" }}>{item.message}</p><small style={{ color: "#8a9791" }}>{item.createdAt.toLocaleString()}</small></div></article>) : <div className="card empty">You&apos;re all caught up.</div>}</div></>; }
