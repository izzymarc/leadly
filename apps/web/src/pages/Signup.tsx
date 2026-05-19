import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await signup(email, password, phone || undefined);
      navigate("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-brand">
        <Logo light />
        <div>
          <h2>Start free. No card required.</h2>
          <p>Join thousands of Nigerian business owners turning WhatsApp DMs into revenue.</p>
        </div>
        <p style={{ fontSize: "0.8125rem", opacity: 0.5 }}>© 2026 Leadly</p>
      </aside>

      <div className="auth-page">
        <Link to="/" className="back-link">← Back to home</Link>
        <h1>Create your account</h1>
        <p className="subtitle">Get set up in under 60 seconds</p>

        <form className="card auth-form" onSubmit={handleSubmit}>
          {error && <p className="error">{error}</p>}
          <div className="form-stack">
            <label>
              Email address
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.com" required />
            </label>
            <label>
              WhatsApp number
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="234 801 234 5678" />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} placeholder="Min. 6 characters" required />
            </label>
          </div>
          <button type="submit" className="btn btn-primary full-width" disabled={loading} style={{ marginTop: "0.5rem" }}>
            {loading ? "Creating account…" : "Get started free"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
