import { useEffect, useState } from "react";
import type { Lead, LeadStatus } from "@leadly/shared";
import { api } from "../lib/api";
import { LeadCard } from "../components/LeadCard";

const FILTERS: Array<{ key: string; label: string }> = [
  { key: "", label: "All" },
  { key: "new", label: "New" },
  { key: "in_progress", label: "In Progress" },
  { key: "converted", label: "Converted" },
  { key: "lost", label: "Lost" },
  { key: "imported", label: "Imported" },
];

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const params =
      filter === "imported"
        ? { source: "imported" }
        : filter
          ? { status: filter as LeadStatus }
          : undefined;
    api.getLeads(params).then((d) => setLeads(d.leads)).catch(console.error);
  }, [filter]);

  return (
    <div className="page">
      <h1>Leads</h1>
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
      <div className="lead-list">
        {leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} />
        ))}
        {leads.length === 0 && (
          <p className="empty">No leads yet. Connect WhatsApp or import chats.</p>
        )}
      </div>
    </div>
  );
}
