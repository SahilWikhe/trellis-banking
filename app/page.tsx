import Link from "next/link";
import { ArrowRight, BarChart3, Building2, CheckCircle2, Landmark, MoveUpRight, ReceiptText, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";

const transactions = [
  ["Williams Supply Co.", "−$4,280.00"],
  ["Client payment", "+$12,450.00"],
  ["Equipment lease", "−$1,285.00"],
];

export default function HomePage() {
  return (
    <>
      <header className="hero">
        <nav className="site-nav container-shell">
          <Logo />
          <div className="nav-links"><a href="#platform">Platform</a><a href="#industries">Industries</a><a href="#stories">Customer stories</a></div>
          <Link className="btn btn-dark" href="/signin">Sign in <ArrowRight size={16} /></Link>
        </nav>
        <div className="hero-grid container-shell">
          <div>
            <div className="eyebrow">Financial control for the real economy</div>
            <h1 className="display">Your business deserves a better bank.</h1>
            <p>Trellis brings banking, payments, and cash-flow clarity into one modern workspace—built for the independent operators moving America forward.</p>
            <div className="hero-actions"><Link className="btn btn-primary" href="/signin">Open an account <ArrowRight size={17} /></Link><a className="btn btn-outline" href="#platform">Explore the platform</a></div>
          </div>
          <div className="hero-visual" aria-label="Trellis dashboard preview">
            <div className="bank-window">
              <div className="bank-window-top"><Logo /><span className="status status-success">Account active</span></div>
              <div className="balance-panel"><small>Operating account ···· 8204</small><strong>$287,450.18</strong><span style={{ opacity: .72, fontSize: ".8rem" }}>Available balance</span></div>
              <div style={{ padding: "10px 8px" }}>{transactions.map(([name, amount]) => <div className="mini-row" key={name}><span>{name}</span><strong>{amount}</strong></div>)}</div>
            </div>
            <div className="floating-card float-income"><small style={{ fontWeight: 800 }}>THIS MONTH</small><strong style={{ display: "block", font: "1.75rem Georgia", marginTop: 8 }}>+$32,860</strong><span style={{ fontSize: ".78rem" }}>Net cash flow</span></div>
            <div className="floating-card float-transfer"><CheckCircle2 size={22} color="#1f7a52" /><strong style={{ display: "block", margin: "10px 0 4px" }}>Payment settled</strong><span style={{ color: "#607068", fontSize: ".8rem" }}>$4,280 to Williams Supply</span></div>
          </div>
        </div>
      </header>

      <section className="trust-strip" id="industries"><div className="trust-row container-shell"><span>Made for businesses that build, repair, and serve.</span><div className="trade-list"><span>CONTRACTORS</span><span>HVAC</span><span>PHARMACY</span><span>AUTO</span><span>PROFESSIONALS</span></div></div></section>

      <main>
        <section className="section container-shell" id="platform">
          <div className="section-head"><div><div className="eyebrow">One financial operating system</div><h2 className="display">More control. Less financial busywork.</h2></div><p>Your bank account should do more than hold money. Trellis gives owners a clear view of every dollar and the tools to move it confidently.</p></div>
          <div className="feature-grid">
            <article className="feature-card"><div className="feature-icon"><Landmark /></div><div><h3>Business checking</h3><p>Open a dedicated operating account, receive payments, and see your available cash at a glance.</p></div></article>
            <article className="feature-card"><div className="feature-icon"><MoveUpRight /></div><div><h3>Fast money movement</h3><p>Pay vendors through ACH and move funds between Trellis accounts from one secure dashboard.</p></div></article>
            <article className="feature-card"><div className="feature-icon"><BarChart3 /></div><div><h3>Cash-flow clarity</h3><p>Understand what came in, what went out, and what is still pending without wrestling a spreadsheet.</p></div></article>
          </div>
        </section>

        <section className="section" style={{ background: "#f1f3ed" }}><div className="container-shell"><div className="section-head"><div><div className="eyebrow">Built around your work</div><h2 className="display">Banking that speaks business owner.</h2></div><p>Clear statuses, useful notifications, and simple payment workflows keep your team focused on customers—not banking complexity.</p></div><div className="feature-grid"><article className="feature-card" style={{ background: "white" }}><div className="feature-icon"><ReceiptText /></div><div><h3>Clean transaction history</h3><p>Track pending, settled, and returned payments with a complete event timeline.</p></div></article><article className="feature-card" style={{ background: "white", color: "inherit" }}><div className="feature-icon"><ShieldCheck /></div><div><h3>Secure by design</h3><p>Sensitive banking credentials stay server-side and every critical action is authenticated.</p></div></article><article className="feature-card" style={{ background: "white" }}><div className="feature-icon"><Building2 /></div><div><h3>Trade-first support</h3><p>A financial experience designed around how independent firms actually operate.</p></div></article></div></div></section>

        <section className="section container-shell" id="stories"><div className="quote-section"><div className="quote container-shell"><div className="eyebrow" style={{ color: "#dffb70" }}>From the field</div><blockquote>“For the first time, I can see our cash position and pay suppliers without jumping between three different tools.”</blockquote><strong>Maria Chen</strong><p style={{ color: "#b9cbc3" }}>Owner, Northline Electrical Services</p></div></div></section>

        <section className="section container-shell"><div className="cta"><h2 className="display">Put your business finances on stronger ground.</h2><Link className="btn btn-dark" href="/signin">Get started <ArrowRight size={17} /></Link></div></section>
      </main>

      <footer className="site-footer"><div className="footer-grid container-shell"><div><Logo /><p style={{ maxWidth: 500, marginTop: 22 }}>Trellis is a financial technology demonstration. Banking functionality in this MVP is provided through Column&apos;s sandbox and does not move real funds.</p></div><div><strong>Product</strong><p><a href="#platform">Platform</a><br/><a href="#industries">Industries</a><br/><Link href="/signin">Sign in</Link></p></div><div><strong>Legal</strong><p>Privacy<br/>Terms<br/>Sandbox disclosure</p></div></div><div className="container-shell" style={{ paddingTop: 24, color: "#687870", fontSize: ".8rem" }}>© 2026 Trellis Financial Technologies. Sandbox demonstration only.</div></footer>
    </>
  );
}
