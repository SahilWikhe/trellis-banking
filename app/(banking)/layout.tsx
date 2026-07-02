import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";

export default async function BankingLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/signin");
  const user = await db.user.findUnique({ where: { id: session.user.id }, include: { business: true } });
  const admin = user?.role === "ADMIN" || isAdminEmail(session.user.email);
  if (admin && user?.role !== "ADMIN") await db.user.update({ where: { id: session.user.id }, data: { role: "ADMIN" } });
  return <div className="app-body"><div className="app-shell"><Sidebar name={user?.business?.ownerName || user?.name} email={session.user.email} admin={admin}/><main className="app-main"><header className="app-topbar"><div><strong style={{ fontSize: ".82rem" }}>{user?.business?.legalName || "Trellis Banking"}</strong><span style={{ color: "#6c7a73", fontSize: ".72rem", display: "block" }}>Column sandbox environment</span></div><Bell size={19}/></header><div className="app-content">{children}</div></main></div></div>;
}
