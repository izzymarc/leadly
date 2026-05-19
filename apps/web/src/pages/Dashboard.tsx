import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { DashboardStats } from "@leadly/shared";
import { formatNaira } from "@leadly/shared";
import { IconMessage, IconTrending, IconUpload, IconUsers, IconWallet } from "../components/Icons";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  in_progress: "In progress",
  converted: "Converted",
  lost: "Lost",
};

export default function Dashboard() {
  const { business } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error);
  }, []);

  if (!stats) {
    return (
      <div className="page">
        <div className="skeleton" style={{ height: 28, width: "60%", marginBottom: 8 }} />
        <div className="stat-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card skeleton" style={{ height: 100 }} />
          ))}
        </div>
      </div>
    );
  }

  const totalLeads = stats.leadCount || 1;
  const pipeline = (["new", "in_progress", "converted", "lost"] as const).map((key) => ({
    key,
    label: STATUS_LABELS[key],
    count: stats.leadsByStatus[key],
    pct: Math.round((stats.leadsByStatus[key] / totalLeads) * 100),
  }));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="greeting">
            {greeting}, <strong>{business?.name?.split("'")[0] ?? "there"}</strong>
          </p>
          <h1>Dashboard</h1>
        </div>
      </header>

      <div className="stat-grid">
        <div className="card stat-card">
          <div className="stat-card-icon"><IconWallet /></div>
          <p className="stat-value">{formatNaira(stats.totalRevenue)}</p>
          <p className="stat-label">Total revenue</p>
        </div>
        <div className="card stat-card">
          <div className="stat-card-icon"><IconTrending /></div>
          <p className="stat-value">{formatNaira(stats.pendingPayments)}</p>
          <p className="stat-label">Pending payments</p>
        </div>
        <div className="card stat-card">
          <div className="stat-card-icon"><IconUsers /></div>
          <p className="stat-value">{stats.leadCount}</p>
          <p className="stat-label">Total leads</p>
        </div>
        <div className="card stat-card">
          <div className="stat-card-icon"><IconMessage /></div>
          <p className="stat-value">{stats.conversionRate}%</p>
          <p className="stat-label">Conversion rate</p>
        </div>
      </div>

      <div className="quick-actions">
        <Link to="/leads" className="quick-action">
          <span className="quick-action-icon"><IconUsers /></span>
          View leads
        </Link>
        <Link to="/invoices" className="quick-action">
          <span className="quick-action-icon"><IconWallet /></span>
          Invoices
        </Link>
        <Link to="/import" className="quick-action">
          <span className="quick-action-icon"><IconUpload /></span>
          Import chats
        </Link>
        <Link to="/settings" className="quick-action">
          <span className="quick-action-icon"><IconMessage /></span>
          Settings
        </Link>
      </div>

      <section className="card">
        <p className="section-title">Lead pipeline</p>
        <div className="pipeline-list">
          {pipeline.map((row) => (
            <div key={row.key} className="pipeline-row">
              <span className="pipeline-label">{row.label}</span>
              <span className="pipeline-count">{row.count}</span>
              <div className="pipeline-bar-wrap">
                <div className="pipeline-bar" style={{ width: `${row.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="meta-text">
          {stats.liveCount} live · {stats.importedCount} imported
        </p>
      </section>

      <div className="tip-card">
        <strong>WhatsApp quick commands</strong>
        <code>/invoice 85000 Catering for 30 guests</code>
        <code>/deposit 40000 Catering — deposit only</code>
        <code>/status — revenue snapshot</code>
      </div>
    </div>
  );
}
