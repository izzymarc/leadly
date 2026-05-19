import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Lead, LeadStatus } from "@leadly/shared";
import { api } from "../lib/api";
import { EmptyState } from "../components/EmptyState";
import { LeadCard } from "../components/LeadCard";
import { PageHeader } from "../components/PageHeader";

const FILTERS: Array<{ key: string; label: string }> = [
  { key: "", label: "All" },
  { key: "new", label: "New" },
  { key: "in_progress", label: "In progress" },
  { key: "converted", label: "Converted" },
  { key: "lost", label: "Lost" },
  { key: "imported", label: "Imported" },
];

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params =
      filter === "imported"
        ? { source: "imported" }
        : filter
          ? { status: filter as LeadStatus }
          : undefined;
    api
      .getLeads(params)
      .then((d) => setLeads(d.leads))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <div className="page">
      <PageHeader
        title="Leads"
        subtitle="Every WhatsApp conversation, tracked in one place"
        action={
          <Link to="/import" className="btn btn-secondary btn-sm">
            Import
          </Link>
        }
      />

      <div className="filter-row">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`filter-chip${filter === f.key ? " active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="lead-list">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card skeleton" style={{ height: 96 }} />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          title="No leads yet"
          description="Connect WhatsApp during onboarding or import past chats to populate your pipeline."
          action={
            <Link to="/import" className="btn btn-primary">
              Import chats
            </Link>
          }
        />
      ) : (
        <div className="lead-list">
          {leads.map((lead) => (
            <LeadCard key={lead.id} lead={lead} />
          ))}
        </div>
      )}
    </div>
  );
}
