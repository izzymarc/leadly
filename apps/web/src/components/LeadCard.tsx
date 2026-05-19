import { Link } from "react-router-dom";
import { LEAD_STATUS_LABELS, formatNaira, type Lead } from "@leadly/shared";

const statusClass: Record<Lead["status"], string> = {
  new: "badge-new",
  in_progress: "badge-progress",
  converted: "badge-converted",
  lost: "badge-lost",
};

export function LeadCard({ lead }: { lead: Lead }) {
  const initial = lead.contactName.charAt(0).toUpperCase();

  return (
    <Link to={`/leads/${lead.id}`} className="card lead-card card-interactive">
      <div className="lead-card-header">
        <div className="lead-avatar">{initial}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong>{lead.contactName}</strong>
          {lead.source === "imported" && (
            <span className="badge badge-imported" style={{ marginLeft: 6 }}>Imported</span>
          )}
        </div>
        <span className={`badge ${statusClass[lead.status]}`}>
          {LEAD_STATUS_LABELS[lead.status]}
        </span>
      </div>
      {lead.messagePreview && <p className="lead-preview">{lead.messagePreview}</p>}
      {lead.quotedPrice != null && (
        <p className="lead-meta">Quoted {formatNaira(lead.quotedPrice)}</p>
      )}
      {lead.recommendedAction && (
        <p className="lead-action">{lead.recommendedAction}</p>
      )}
    </Link>
  );
}
