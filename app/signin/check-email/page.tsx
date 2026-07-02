import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Logo } from "@/components/logo";

export default function CheckEmailPage() {
  return <main style={{ minHeight: "100vh", background: "#f4f1e8", display: "grid", placeItems: "center", padding: 24 }}><div className="card" style={{ maxWidth: 480, padding: 42, textAlign: "center" }}><div style={{ marginBottom: 30, display: "flex", justifyContent: "center" }}><Logo /></div><MailCheck size={52} color="#1f7a52"/><h1 className="display" style={{ fontSize: "2.6rem", margin: "20px 0 10px" }}>Check your inbox</h1><p style={{ color: "#607068", lineHeight: 1.6 }}>We sent a secure sign-in link to your email address. It expires shortly and can only be used once.</p><Link href="/signin" className="btn btn-outline" style={{ marginTop: 20 }}>Use another email</Link></div></main>;
}
