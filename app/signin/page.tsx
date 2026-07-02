"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/logo";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    const result = await signIn("email", { email, callbackUrl: "/dashboard", redirect: false });
    setLoading(false);
    if (result?.error) setError("We could not send your sign-in link. Check the email configuration.");
    else window.location.href = "/signin/check-email";
  }

  return <main style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "1fr 1fr", background: "#f4f1e8" }}>
    <section style={{ padding: 42, display: "flex", flexDirection: "column" }}><Link href="/"><Logo /></Link><div style={{ margin: "auto", maxWidth: 480 }}><div className="eyebrow">Welcome to Trellis</div><h1 className="display" style={{ fontSize: "4.2rem", lineHeight: .95, margin: "18px 0 25px" }}>Your financial command center.</h1><p style={{ color: "#53655d", lineHeight: 1.7 }}>One secure account for banking, payments, and the daily financial decisions that keep your business growing.</p><div style={{ display: "grid", gap: 14, marginTop: 32 }}>{["Passwordless secure access", "Built for independent businesses", "Powered by Column sandbox"].map((text) => <span key={text} style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 650 }}><CheckCircle2 size={19} color="#1f7a52" />{text}</span>)}</div></div></section>
    <section style={{ background: "white", padding: 42, display: "grid", placeItems: "center" }}><div style={{ width: "min(100%, 420px)" }}><Link href="/" style={{ display: "inline-flex", gap: 7, color: "#607068", fontSize: ".85rem", marginBottom: 55 }}><ArrowLeft size={16}/> Back home</Link><h2 className="display" style={{ fontSize: "2.7rem", marginBottom: 10 }}>Sign in to Trellis</h2><p style={{ color: "#607068", lineHeight: 1.5, marginBottom: 30 }}>We&apos;ll email you a secure, one-time link. No password required.</p><form onSubmit={submit} className="field"><label htmlFor="email">Work email</label><input className="input" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com"/><button className="btn btn-dark" style={{ marginTop: 10 }} disabled={loading}>{loading ? "Sending…" : "Continue with email"}<ArrowRight size={17}/></button>{error && <p style={{ color: "#a33a27", fontSize: ".85rem" }}>{error}</p>}</form><p style={{ color: "#7b8982", fontSize: ".75rem", marginTop: 25, lineHeight: 1.5 }}>By continuing, you agree to the Trellis Terms and acknowledge this is a sandbox demonstration.</p></div></section>
  </main>;
}
