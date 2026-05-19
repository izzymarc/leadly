import { Link } from "react-router-dom";
import { LEAD_STATUS_LABELS, formatNaira, type Lead } from "@leadly/shared";

const statusClass: Record<Lead["status"], string> = {
  new: "badge-new",
  in_progress: "badge-progress",
  converted: "badge-converted",
  lost: "badge-lost",
};

export function LeadCard({ lead }: { lead: Lead }) {
  return (
    <Link to={`/leads/${lead.id}`} className="card lead-card">
      <div className="lead-card-header">
        <strong>{lead.contactName}</strong>
        <span className={`badge ${statusClass[lead.status]}`}>
          {LEAD_STATUS_LABELS[lead.status]}
        </span>
      </div>
      {lead.source === "imported" && <span className="badge badge-imported">Imported</span>}
      <p className="lead-preview">{lead.messagePreview}</p>
      {lead.quotedPrice != null && (
        <p className="lead-meta">Quoted: {formatNaira(lead.quotedPrice)}</p>
      )}
      {lead.recommendedAction && (
        <p className="lead-action">→ {lead.recommendedAction}</p>
      )}
    </Link>
  );
}
