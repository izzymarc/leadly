import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { useAuth } from "../context/AuthContext";
import { isSupabaseAuth } from "../lib/supabase";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("demo@leadly.app");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-brand">
        <Logo light />
        <div>
          <h2>Run your WhatsApp business like a pro</h2>
          <p>
            Capture every lead, send invoices, and get paid — without leaving the chat your customers already use.
          </p>
        </div>
        <p style={{ fontSize: "0.8125rem", opacity: 0.5 }}>© 2026 Leadly</p>
      </aside>

      <div className="auth-page">
        <Link to="/" className="back-link">← Back to home</Link>
        <h1>Welcome back</h1>
        <p className="subtitle">Sign in to your dashboard</p>

        <form className="card auth-form" onSubmit={handleSubmit}>
          {error && <p className="error">{error}</p>}
          <div className="form-stack">
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                required
                autoComplete="email"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </label>
          </div>
          <button type="submit" className="btn btn-primary full-width" disabled={loading} style={{ marginTop: "0.5rem" }}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-footer">
          New to Leadly? <Link to="/signup">Create a free account</Link>
        </p>
        {import.meta.env.PROD && !import.meta.env.VITE_API_URL && !isSupabaseAuth && (
          <p className="error" style={{ marginTop: "1rem", fontSize: "0.875rem" }}>
            Live sign-in needs a hosted API or Supabase. Use{" "}
            <code>npm run dev:api</code> + <code>npm run dev:web</code> locally for the demo account.
          </p>
        )}
        <p className="demo-hint">
          <strong>Demo (local):</strong> demo@leadly.app / demo1234
        </p>
      </div>
    </div>
  );
}
