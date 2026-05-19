import { useEffect, useState } from "react";
import { INVOICE_STATUS_LABELS, formatNaira, type Invoice } from "@leadly/shared";
import { api } from "../lib/api";

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    api.getInvoices().then((d) => setInvoices(d.invoices)).catch(console.error);
  }, []);

  async function remind(id: string) {
    await api.sendReminder(id);
    alert("Reminder sent via WhatsApp");
  }

  return (
    <div className="page">
      <h1>Invoices</h1>
      <p className="subtitle">Payment collection via Paystack</p>

      <div className="lead-list">
        {invoices.map((inv) => {
          const balance = inv.totalAmount - inv.amountPaid;
          return (
            <article key={inv.id} className="card">
              <div className="invoice-row">
                <div>
                  <strong>{inv.reference}</strong>
                  <p>{inv.leadName ?? "Customer"}</p>
                  <p>{inv.description}</p>
                  <p className="meta-text">
                    {formatNaira(inv.amountPaid)} paid · {formatNaira(balance)} balance
                  </p>
                  <span className={`badge badge-${inv.status}`}>
                    {INVOICE_STATUS_LABELS[inv.status]}
                  </span>
                </div>
                <div className="invoice-actions">
                  {inv.paymentLink && (
                    <a href={inv.paymentLink} target="_blank" rel="noreferrer" className="btn-text">
                      Link
                    </a>
                  )}
                  {balance > 0 && inv.status !== "paid" && (
                    <button type="button" className="btn-text" onClick={() => remind(inv.id)}>
                      Remind
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {invoices.length === 0 && <p className="empty">No invoices yet.</p>}
      </div>
    </div>
  );
}
