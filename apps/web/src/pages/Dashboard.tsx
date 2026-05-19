import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { DashboardStats } from "@leadly/shared";
import { formatNaira } from "@leadly/shared";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { business } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error);
  }, []);

  if (!stats) return <div className="page"><p>Loading…</p></div>;

  return (
    <div className="page">
      <h1>Dashboard</h1>
      <p className="subtitle">{business?.name}</p>

      <div className="stat-grid">
        <div className="card stat-card">
          <p className="stat-value">{formatNaira(stats.totalRevenue)}</p>
          <p className="stat-label">Total revenue</p>
        </div>
        <div className="card stat-card">
          <p className="stat-value">{formatNaira(stats.pendingPayments)}</p>
          <p className="stat-label">Pending</p>
        </div>
        <div className="card stat-card">
          <p className="stat-value">{stats.leadCount}</p>
          <p className="stat-label">Leads</p>
        </div>
        <div className="card stat-card">
          <p className="stat-value">{stats.conversionRate}%</p>
          <p className="stat-label">Conversion</p>
        </div>
      </div>

      <section className="card section">
        <h2>Pipeline</h2>
        {(["new", "in_progress", "converted", "lost"] as const).map((s) => (
          <div key={s} className="pipeline-row">
            <span>{s.replace("_", " ")}</span>
            <strong>{stats.leadsByStatus[s]}</strong>
          </div>
        ))}
        <p className="meta-text">
          {stats.importedCount} imported · {stats.liveCount} live
        </p>
      </section>

      <Link to="/leads" className="btn btn-primary full-width">View all leads</Link>
      <Link to="/invoices" className="btn btn-secondary full-width" style={{ marginTop: "0.5rem" }}>
        Invoices & payments
      </Link>

      <div className="tip-card">
        <strong>WhatsApp commands</strong>
        <code>/invoice 85000 Catering for 30 guests</code>
        <code>/deposit 40000 Catering for 30 guests</code>
        <code>/status</code>
      </div>
    </div>
  );
}
