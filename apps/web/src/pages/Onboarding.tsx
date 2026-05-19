import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const STEPS = ["Business", "WhatsApp", "Auto-reply", "Go live"];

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
        /* business may already exist */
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

  async function next() {
    if (step < STEPS.length - 1) {
      if (step === 0 && (!name || phone.length < 10)) {
        setError("Enter business name and phone");
        return;
      }
      setError("");
      setStep(step + 1);
    } else {
      await finish();
    }
  }

  return (
    <div className="page">
      <p className="step-label">Step {step + 1} of {STEPS.length} — {STEPS[step]}</p>
      <h1>Set up Leadly</h1>
      {error && <p className="error">{error}</p>}

      {step === 0 && (
        <div className="card form-stack">
          <label>
            Business name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Amaka's Catering" />
          </label>
          <label>
            WhatsApp phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="2348012345678" />
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="card">
          <p>Connect your WhatsApp Business number via 360Dialog (about 5 minutes).</p>
          <button type="button" className="btn btn-secondary full-width" style={{ marginTop: "1rem" }}>
            Connect WhatsApp (configure in Settings)
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="card form-stack">
          <label>
            Welcome message
            <textarea value={autoReply} onChange={(e) => setAutoReply(e.target.value)} rows={4} />
          </label>
          <label>
            Follow-up message (after 24h silence)
            <textarea value={followUp} onChange={(e) => setFollowUp(e.target.value)} rows={4} />
          </label>
        </div>
      )}

      {step === 3 && (
        <div className="card center-text">
          <p style={{ fontSize: "3rem" }}>🎉</p>
          <h2>You are live!</h2>
          <p>Every new customer DM is captured as a lead. Import old chats to unlock buried revenue.</p>
        </div>
      )}

      <button type="button" className="btn btn-primary full-width" onClick={next} disabled={loading}>
        {loading ? "Saving…" : step === STEPS.length - 1 ? "Open Dashboard" : "Continue"}
      </button>
    </div>
  );
}
