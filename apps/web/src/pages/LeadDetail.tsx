import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  INVOICE_STATUS_LABELS,
  LEAD_STATUS_LABELS,
  formatNaira,
  type Invoice,
  type Lead,
  type LeadStatus,
  type Message,
  type Payment,
} from "@leadly/shared";
import { api } from "../lib/api";
import { EmptyState } from "../components/EmptyState";

const statusClass: Record<LeadStatus, string> = {
  new: "badge-new",
  in_progress: "badge-progress",
  converted: "badge-converted",
  lost: "badge-lost",
};

const invoiceStatusClass: Record<Invoice["status"], string> = {
  draft: "badge-invoice-draft",
  sent: "badge-invoice-sent",
  partial: "badge-invoice-partial",
  paid: "badge-invoice-paid",
  overdue: "badge-invoice-overdue",
};

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const [lead, setLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [showInvoice, setShowInvoice] = useState(false);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [deposit, setDeposit] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    if (!id) return;
    setLoading(true);
    api
      .getLead(id)
      .then((d) => {
        setLead(d.lead);
        setMessages(d.messages);
        setInvoices(d.invoices);
        setPayments(d.payments);
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, [id]);

  async function setStatus(status: LeadStatus) {
    if (!id) return;
    await api.updateLeadStatus(id, status);
    load();
  }

  async function createInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !desc || !amount) return;
    await api.createInvoice({
      leadId: id,
      description: desc,
      totalAmount: Number(amount),
      depositAmount: deposit ? Number(deposit) : undefined,
      sendViaWhatsApp: true,
    });
    setShowInvoice(false);
    setDesc("");
    setAmount("");
    setDeposit("");
    load();
  }

  if (loading || !lead) {
    return (
      <div className="page">
        <div className="skeleton" style={{ height: 20, width: 80, marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 32, width: "50%", marginBottom: 8 }} />
        <div className="card skeleton" style={{ height: 120, marginTop: 16 }} />
        <div className="card skeleton" style={{ height: 200, marginTop: 12 }} />
      </div>
    );
  }

  const initial = lead.contactName.charAt(0).toUpperCase();

  return (
    <div className="page">
      <Link to="/leads" className="back-link">
        ← Back to leads
      </Link>

      <header className="lead-detail-header">
        <div className="lead-avatar lead-avatar-lg">{initial}</div>
        <div>
          <h1>{lead.contactName}</h1>
          <span className={`badge ${statusClass[lead.status]}`}>
            {LEAD_STATUS_LABELS[lead.status]}
          </span>
          {lead.source === "imported" && (
            <span className="badge badge-imported" style={{ marginLeft: 6 }}>
              Imported
            </span>
          )}
        </div>
      </header>

      <div className="status-actions">
        {(["new", "in_progress", "converted", "lost"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className={`filter-chip${lead.status === s ? " active" : ""}`}
            onClick={() => setStatus(s)}
          >
            {LEAD_STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {lead.recommendedAction && (
        <div className="card highlight-card">
          <strong>Recommended next step</strong>
          <p>{lead.recommendedAction}</p>
        </div>
      )}

      <section className="card section">
        <h2>Conversation</h2>
        <div className="timeline">
          {messages.map((m) => (
            <div key={m.id} className={`timeline-item ${m.direction}`}>
              <p>{m.body}</p>
              <time>{new Date(m.createdAt).toLocaleString()}</time>
            </div>
          ))}
        </div>
        {messages.length === 0 && (
          <EmptyState
            title="No messages yet"
            description="Messages from WhatsApp will appear here once connected."
          />
        )}
      </section>

      <section className="card section">
        <div className="section-header">
          <h2>Invoices</h2>
          <button type="button" className="btn-text" onClick={() => setShowInvoice(!showInvoice)}>
            {showInvoice ? "Cancel" : "+ New invoice"}
          </button>
        </div>
        {showInvoice && (
          <form className="form-stack invoice-form" onSubmit={createInvoice}>
            <label>
              Description
              <input
                placeholder="e.g. Wedding cake — 2 tiers"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                required
              />
            </label>
            <label>
              Total amount (₦)
              <input
                type="number"
                placeholder="50000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
            <label>
              Deposit (optional)
              <input
                type="number"
                placeholder="20000"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary full-width">
              Send via WhatsApp
            </button>
          </form>
        )}
        {invoices.length === 0 && !showInvoice ? (
          <p className="meta-text">No invoices for this lead yet.</p>
        ) : (
          invoices.map((inv) => (
            <div key={inv.id} className="invoice-row">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong>{inv.reference}</strong>
                  <span className={`badge ${invoiceStatusClass[inv.status]}`}>
                    {INVOICE_STATUS_LABELS[inv.status]}
                  </span>
                </div>
                <p>{inv.description}</p>
                <p className="meta-text">
                  {formatNaira(inv.amountPaid)} paid · {formatNaira(inv.totalAmount)} total
                </p>
              </div>
              {inv.paymentLink && inv.status !== "paid" && (
                <a href={inv.paymentLink} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  Pay link
                </a>
              )}
            </div>
          ))
        )}
      </section>

      {payments.length > 0 && (
        <section className="card section">
          <h2>Payments</h2>
          {payments.map((p) => (
            <div key={p.id} className="payment-row">
              <strong>{formatNaira(p.amount)}</strong>
              <span className="meta-text">{new Date(p.paidAt).toLocaleDateString()}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
