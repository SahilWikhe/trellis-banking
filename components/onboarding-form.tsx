"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";

export function OnboardingForm({ email, admin }: { email: string; admin: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/onboarding", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const result = await response.json(); setLoading(false);
    if (!response.ok) { setError(result.error || "Application could not be submitted."); return; }
    router.push("/dashboard"); router.refresh();
  }
  return <form className="form-card card form-grid" onSubmit={submit}>
    <div className="field"><label>Legal business name</label><input className="input" name="legalName" required placeholder="Northline Services LLC"/></div>
    <div className="field"><label>Doing business as (optional)</label><input className="input" name="dbaName" placeholder="Northline"/></div>
    <div className="field"><label>Legal structure</label><select className="input" name="legalType" defaultValue="llc"><option value="llc">LLC</option><option value="sole-proprietorship">Sole proprietorship</option><option value="corporation">Corporation</option><option value="general-partnership">Partnership</option><option value="professional-association">Professional association</option><option value="non-profit">Non-profit</option><option value="other">Other</option></select></div>
    <div className="field"><label>Industry</label><input className="input" name="industry" required placeholder="Electrical contracting"/></div>
    <div className="field"><label>Employer identification number</label><input className="input" name="ein" inputMode="numeric" pattern="[0-9]{9}" required placeholder="123456789"/></div>
    {admin ? <div className="field"><label>Sandbox outcome</label><select className="input" name="outcome" defaultValue="verified"><option value="verified">Verified</option><option value="manual_review">Manual review</option><option value="denied">Denied</option></select></div> : <input type="hidden" name="outcome" value="verified"/>}
    <div className="form-section"><strong>Business address</strong></div>
    <div className="field" style={{ gridColumn: "1/-1" }}><label>Street address</label><input className="input" name="addressLine1" required/></div>
    <div className="field"><label>Address line 2</label><input className="input" name="addressLine2"/></div><div/>
    <div className="field"><label>City</label><input className="input" name="city" required/></div>
    <div className="field"><label>State</label><input className="input" name="state" required maxLength={2} placeholder="NY"/></div>
    <div className="field"><label>ZIP code</label><input className="input" name="postalCode" required placeholder="10001"/></div>
    <div className="form-section"><strong>Control person</strong><p style={{ color: "#6a7972", fontSize: ".78rem", marginTop: 6 }}>Identity fields are sent directly to Column and are not stored in Trellis.</p></div>
    <div className="field"><label>First name</label><input className="input" name="ownerFirstName" required/></div>
    <div className="field"><label>Last name</label><input className="input" name="ownerLastName" required/></div>
    <div className="field"><label>Date of birth</label><input className="input" type="date" name="ownerDob" required/></div>
    <div className="field"><label>Social security number</label><input className="input" name="ownerSsn" type="password" inputMode="numeric" pattern="[0-9]{9}" required placeholder="9 digits"/></div>
    <input type="hidden" name="ownerEmail" value={email}/>
    <div className="alert" style={{ gridColumn: "1/-1", display: "flex", gap: 10 }}><LockKeyhole size={18}/><span>Encrypted in transit. Full EIN, SSN, and date of birth are never persisted in the Trellis database.</span></div>
    {error && <div className="alert" style={{ gridColumn: "1/-1", background: "#ffe5df", color: "#96341f" }}>{error}</div>}
    <div style={{ gridColumn: "1/-1", display: "flex", justifyContent: "flex-end", marginTop: 12 }}><button className="btn btn-dark" disabled={loading}>{loading ? "Creating account…" : "Submit application"}<ArrowRight size={17}/></button></div>
  </form>;
}
