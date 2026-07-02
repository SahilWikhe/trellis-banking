"use client";

import { useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";

export function DemoControls({ accountId }: { accountId?: string }) {
  const [loading, setLoading] = useState(""); const [message, setMessage] = useState("");
  async function settle(type: "settle-ach" | "settle-wire") { if (!accountId) return; setLoading(type); setMessage(""); const response = await fetch("/api/simulations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bankAccountId: accountId, type }) }); const data = await response.json(); setLoading(""); setMessage(response.ok ? `${type === "settle-ach" ? "ACH" : "Wire"} transfers settled.` : data.error); }
  return <div><div style={{ display: "flex", gap: 10, marginTop: 18 }}><button className="btn btn-dark" onClick={() => settle("settle-ach")} disabled={!accountId || Boolean(loading)}>{loading === "settle-ach" ? <LoaderCircle size={16}/> : <CheckCircle2 size={16}/>}Settle ACH</button><button className="btn btn-outline" onClick={() => settle("settle-wire")} disabled={!accountId || Boolean(loading)}>Settle wires</button></div>{message && <div className="alert" style={{ marginTop: 16 }}>{message}</div>}</div>;
}
