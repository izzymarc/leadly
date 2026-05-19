import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const STEPS = ["Business", "WhatsApp", "Messages", "Go live"];

export default function Onboarding() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [autoReply, setAutoReply] = useState(
    "Hi! Thanks for reaching out. We will get back to you shortly. 🙏",
  );
  const [followUp, setFollowUp] = useState(
    "Hi! Just checking in — are you still interested? Happy to help with any questions!",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function finish() {
    setLoading(true);
    setError("");
    try {
      try {
        await api.createBusiness({ name, phone, autoReplyMessage: autoReply });
      } catch {
        /* business may exist */
      }
      await api.updateBusiness({
        name,
        phone,
        autoReplyMessage: autoReply,
        followUpMessage: followUp,
        onboardingComplete: true,
        followUpHours: 24,
      });
      await refresh();
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
    } finally {
      setLoading(false);
    }
  }

  function next() {
    if (step < STEPS.length - 1) {
      if (step === 0 && (!name || phone.length < 10)) {
        setError("Enter your business name and WhatsApp number");
        return;
      }
      setError("");
      setStep(step + 1);
    } else {
      void finish();
    }
  }

  return (
    <div className="page" style={{ maxWidth: 480, margin: "0 auto", paddingTop: "1.5rem" }}>
      <Logo />

      <div className="onboarding-progress" style={{ marginTop: "1.5rem" }}>
        {STEPS.map((_, i) => (
          <div key={i} className={`progress-dot${i <= step ? " active" : ""}${i < step ? " done" : ""}`} />
        ))}
      </div>

      <p className="step-label">Step {step + 1} of {STEPS.length}</p>
      <h1 style={{ marginBottom: "1.25rem" }}>{STEPS[step]}</h1>
      {error && <p className="error">{error}</p>}

      {step === 0 && (
        <div className="card form-stack">
          <label>
            Business name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Amaka's Catering" />
          </label>
          <label>
            WhatsApp phone number
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="2348012345678" />
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="card">
          <p style={{ color: "var(--neutral-500)", marginBottom: "1rem", lineHeight: 1.6 }}>
            Connect your WhatsApp Business number through 360Dialog. You can configure this in Settings after signup.
          </p>
          <button type="button" className="btn btn-secondary full-width">
            Connect WhatsApp (in Settings)
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="card form-stack">
          <label>
            Welcome message (new customers)
            <textarea value={autoReply} onChange={(e) => setAutoReply(e.target.value)} rows={4} />
          </label>
          <label>
            Follow-up after 24h silence
            <textarea value={followUp} onChange={(e) => setFollowUp(e.target.value)} rows={4} />
          </label>
        </div>
      )}

      {step === 3 && (
        <div className="card center-text">
          <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>🎉</div>
          <h2 style={{ marginBottom: "0.5rem" }}>You are live!</h2>
          <p style={{ color: "var(--neutral-500)" }}>
            New DMs will be captured automatically. Import old chats next to unlock buried revenue.
          </p>
        </div>
      )}

      <button type="button" className="btn btn-primary full-width" style={{ marginTop: "1.25rem" }} onClick={next} disabled={loading}>
        {loading ? "Saving…" : step === STEPS.length - 1 ? "Open dashboard" : "Continue"}
      </button>
    </div>
  );
}
