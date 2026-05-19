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

  function load() {
    if (!id) return;
    api.getLead(id).then((d) => {
      setLead(d.lead);
      setMessages(d.messages);
      setInvoices(d.invoices);
      setPayments(d.payments);
    });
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

  if (!lead) return <div className="page"><p>Loading…</p></div>;

  return (
    <div className="page">
      <Link to="/leads" className="back-link">← Leads</Link>
      <h1>{lead.contactName}</h1>
      <p className="subtitle">{LEAD_STATUS_LABELS[lead.status]}</p>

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
        <div className="card highlight">{lead.recommendedAction}</div>
      )}

      <section className="card section">
        <h2>Customer history</h2>
        <div className="timeline">
          {messages.map((m) => (
            <div key={m.id} className={`timeline-item ${m.direction}`}>
              <p>{m.body}</p>
              <time>{new Date(m.createdAt).toLocaleString()}</time>
            </div>
          ))}
          {messages.length === 0 && <p className="empty">No messages logged yet.</p>}
        </div>
      </section>

      <section className="card section">
        <div className="section-header">
          <h2>Invoices</h2>
          <button type="button" className="btn-text" onClick={() => setShowInvoice(!showInvoice)}>
            + New
          </button>
        </div>
        {showInvoice && (
          <form className="form-stack" onSubmit={createInvoice}>
            <input placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} required />
            <input type="number" placeholder="Total amount" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            <input type="number" placeholder="Deposit (optional)" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            <button type="submit" className="btn btn-primary">Send invoice via WhatsApp</button>
          </form>
        )}
        {invoices.map((inv) => (
          <div key={inv.id} className="invoice-row">
            <div>
              <strong>{inv.reference}</strong>
              <p>{inv.description}</p>
              <p>{formatNaira(inv.amountPaid)} / {formatNaira(inv.totalAmount)} · {INVOICE_STATUS_LABELS[inv.status]}</p>
            </div>
            {inv.paymentLink && inv.status !== "paid" && (
              <a href={inv.paymentLink} target="_blank" rel="noreferrer" className="btn-text">
                Pay link
              </a>
            )}
          </div>
        ))}
      </section>

      {payments.length > 0 && (
        <section className="card section">
          <h2>Payments</h2>
          {payments.map((p) => (
            <p key={p.id}>{formatNaira(p.amount)} · {new Date(p.paidAt).toLocaleDateString()}</p>
          ))}
        </section>
      )}
    </div>
  );
}
