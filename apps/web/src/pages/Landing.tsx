import { Link } from "react-router-dom";
import { IconCheck } from "../components/Icons";
import { Logo } from "../components/Logo";

const features = [
  { icon: "📥", title: "Never lose a lead", desc: "Every WhatsApp DM is captured automatically with an instant welcome reply." },
  { icon: "💳", title: "Get paid faster", desc: "Send invoices with Paystack links directly inside the chat." },
  { icon: "📊", title: "Know your numbers", desc: "Track revenue, pipeline, and pending payments in one dashboard." },
  { icon: "🔄", title: "Unlock old leads", desc: "Import WhatsApp chat exports and recover revenue you left on the table." },
];

const pricing = [
  { name: "Free", price: "₦0", items: ["20 leads per month", "Auto-reply", "Manual invoices"] },
  { name: "Growth", price: "₦5,000", items: ["Unlimited leads", "Auto follow-ups", "Paystack payments", "Dashboard"], highlight: true },
  { name: "Pro", price: "₦12,000", items: ["Everything in Growth", "Customer history", "Payment reminders", "Priority support"] },
];

const steps = [
  "Sign up and connect your WhatsApp Business number via 360Dialog",
  "Every customer DM is captured as a lead with auto-reply",
  <>Type <code>/invoice 85000 Catering for 30 guests</code> in WhatsApp</>,
  "Customer pays via Paystack — you get an instant alert and receipt",
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header container-wide">
        <Logo light />
        <Link to="/login" className="btn-text">Sign in</Link>
      </header>

      <section className="hero container-wide">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">Built for Nigerian SMEs</p>
            <h1>
              Turn WhatsApp into your <span>business machine</span>
            </h1>
            <p className="hero-sub">
              Capture leads, send invoices, and collect payments with Paystack — all inside WhatsApp.
              Your customers never need to download an app.
            </p>
            <div className="hero-cta">
              <Link to="/signup" className="btn btn-gold">Start free — no card needed</Link>
              <Link to="/login" className="btn btn-outline-light">View demo</Link>
            </div>
            <div className="hero-trust">
              <div className="trust-item">
                <strong>39M+</strong>
                Nigerian SMEs on WhatsApp
              </div>
              <div className="trust-item">
                <strong>₦0</strong>
                To get started
              </div>
              <div className="trust-item">
                <strong>5 min</strong>
                Setup time
              </div>
            </div>
          </div>

          <div className="hero-mockup">
            <div className="phone-frame">
              <div className="phone-screen">
                <div className="phone-header">Amaka&apos;s Catering</div>
                <div className="phone-chat">
                  <div className="chat-bubble chat-in">
                    Hello! How much for catering 30 people?
                  </div>
                  <div className="chat-bubble chat-out">
                    Hi! ₦85,000 for 30 guests including serving 🍽️
                  </div>
                  <div className="chat-system">Leadly auto-reply sent</div>
                  <div className="chat-bubble chat-out">
                    Invoice LD-001 — Pay: paystack.com/pay/...
                  </div>
                  <div className="chat-system">Payment received ✓</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="container-wide">
          <div className="section-head">
            <h2>Everything you need to run WhatsApp like a business</h2>
            <p>Stop losing customers in your DMs. Leadly handles the busywork so you can focus on delivery.</p>
          </div>
          <div className="features-grid">
            {features.map((f) => (
              <article key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pricing-section">
        <div className="container-wide">
          <div className="section-head">
            <h2>Simple, honest pricing</h2>
            <p>Start free. Upgrade when you are ready. Plus 0.8% on payments processed.</p>
          </div>
          <div className="pricing-grid">
            {pricing.map((tier) => (
              <article key={tier.name} className={`price-card${tier.highlight ? " highlight" : ""}`}>
                <h3>{tier.name}</h3>
                <p className="price">
                  {tier.price}
                  <span>/month</span>
                </p>
                <ul>
                  {tier.items.map((i) => (
                    <li key={i}>
                      <IconCheck />
                      {i}
                    </li>
                  ))}
                </ul>
                {tier.highlight && (
                  <Link to="/signup" className="btn btn-primary full-width" style={{ marginTop: "1.25rem" }}>
                    Get Growth
                  </Link>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section">
        <div className="container-wide">
          <div className="section-head">
            <h2>How it works</h2>
            <p>From signup to first payment in under 10 minutes.</p>
          </div>
          <div className="steps-grid">
            {steps.map((step, i) => (
              <div key={i} className="step-card">
                <span className="step-num">{i + 1}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-cta container-wide">
        <h2>Ready to stop losing leads?</h2>
        <p>Join caterers, tailors, and event planners across Lagos using Leadly.</p>
        <Link to="/signup" className="btn btn-gold">Get started free</Link>
      </section>

      <footer className="landing-footer container-wide">
        <p>© 2026 Leadly · Built for Lagos, Abuja & Port Harcourt</p>
      </footer>
    </div>
  );
}
