import { Link } from "react-router-dom";

const features = [
  { title: "Never lose a lead", desc: "Every DM auto-captured with instant welcome reply" },
  { title: "Get paid faster", desc: "Invoice + Paystack link sent inside WhatsApp" },
  { title: "Know your numbers", desc: "Revenue, pipeline, and pending payments at a glance" },
  { title: "Unlock old leads", desc: "Import WhatsApp chat exports — recover buried revenue" },
];

const pricing = [
  { name: "Free", price: "₦0", items: ["20 leads/mo", "Auto-reply", "Manual invoices"] },
  { name: "Growth", price: "₦5,000", items: ["Unlimited leads", "Follow-ups", "Payments", "Dashboard"], highlight: true },
  { name: "Pro", price: "₦12,000", items: ["Everything in Growth", "Customer history", "Payment reminders"] },
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header container-wide">
        <strong className="logo">Leadly</strong>
        <Link to="/login" className="btn-text">Sign in</Link>
      </header>

      <section className="hero container-wide">
        <p className="eyebrow">For Nigerian SMEs</p>
        <h1>Turn your WhatsApp into a business machine</h1>
        <p className="hero-sub">
          Capture leads, send invoices, collect payment with Paystack — all inside WhatsApp.
          No app download for your customers.
        </p>
        <div className="hero-cta">
          <Link to="/signup" className="btn btn-gold">Get Started — Free</Link>
          <Link to="/login" className="btn btn-outline-light">Demo login</Link>
        </div>
      </section>

      <section className="container-wide features-grid">
        {features.map((f) => (
          <article key={f.title} className="feature-card">
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </article>
        ))}
      </section>

      <section className="container-wide pricing-section">
        <h2>Simple pricing</h2>
        <p className="subtitle">+ 0.8% on payments processed</p>
        <div className="pricing-grid">
          {pricing.map((tier) => (
            <article key={tier.name} className={`price-card${tier.highlight ? " highlight" : ""}`}>
              <h3>{tier.name}</h3>
              <p className="price">{tier.price}<span>/mo</span></p>
              <ul>
                {tier.items.map((i) => (
                  <li key={i}>✓ {i}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="container-wide faq">
        <h2>How it works</h2>
        <ol className="steps-list">
          <li>Sign up at leadly.io and connect WhatsApp via 360Dialog</li>
          <li>Every customer DM becomes a lead with auto-reply</li>
          <li>Type <code>/invoice 85000 Catering for 30</code> in WhatsApp</li>
          <li>Customer pays via Paystack — you get instant alert + receipt</li>
        </ol>
      </section>

      <footer className="landing-footer container-wide">
        <p>Leadly © 2026 · Built for Lagos, Abuja, Port Harcourt</p>
      </footer>
    </div>
  );
}
