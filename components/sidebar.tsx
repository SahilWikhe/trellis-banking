"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, FlaskConical, LayoutDashboard, LogOut, ReceiptText, Send, Settings } from "lucide-react";
import { signOut } from "next-auth/react";
import { Logo } from "@/components/logo";
import { cn, initials } from "@/lib/utils";

const links = [
  ["/dashboard", "Overview", LayoutDashboard],
  ["/payments", "Move money", Send],
  ["/transactions", "Transactions", ReceiptText],
  ["/notifications", "Notifications", Bell],
  ["/settings", "Settings", Settings],
] as const;

export function Sidebar({ name, email, admin }: { name?: string | null; email?: string | null; admin: boolean }) {
  const pathname = usePathname();
  return <aside className="sidebar"><Logo light/><nav className="sidebar-nav">{links.map(([href, label, Icon]) => <Link className={cn("sidebar-link", pathname.startsWith(href) && "active")} href={href} key={href}><Icon size={18}/>{label}</Link>)}{admin && <Link className={cn("sidebar-link", pathname.startsWith("/admin") && "active")} href="/admin"><FlaskConical size={18}/>Demo center</Link>}</nav><div className="sidebar-user"><div style={{ display: "flex", gap: 10, alignItems: "center" }}><span style={{ width: 34, height: 34, borderRadius: 10, background: "#dffb70", color: "#103d2d", display: "grid", placeItems: "center", fontWeight: 850, fontSize: ".75rem" }}>{initials(name || email)}</span><div style={{ minWidth: 0 }}><strong style={{ fontSize: ".82rem", display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{name || "Trellis member"}</strong><span style={{ color: "#a7bbb2", fontSize: ".68rem" }}>{email}</span></div></div><button onClick={() => signOut({ callbackUrl: "/" })} style={{ background: "none", border: 0, color: "#a7bbb2", padding: "16px 0 0", display: "flex", gap: 8, alignItems: "center", fontSize: ".78rem" }}><LogOut size={15}/> Sign out</button></div></aside>;
}
