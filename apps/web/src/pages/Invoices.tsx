import { useEffect, useState } from "react";
import { INVOICE_STATUS_LABELS, formatNaira, type Invoice } from "@leadly/shared";
import { api } from "../lib/api";
import { EmptyState } from "../components/EmptyState";
import { PageHeader } from "../components/PageHeader";

const invoiceStatusClass: Record<Invoice["status"], string> = {
  draft: "badge-invoice-draft",
  sent: "badge-invoice-sent",
  partial: "badge-invoice-partial",
  paid: "badge-invoice-paid",
  overdue: "badge-invoice-overdue",
};

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getInvoices()
      .then((d) => setInvoices(d.invoices))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function remind(id: string) {
    await api.sendReminder(id);
    alert("Reminder sent via WhatsApp");
  }

  return (
    <div className="page">
      <PageHeader
        title="Invoices"
        subtitle="Send payment links and track collections via Paystack"
      />

      {loading ? (
        <div className="lead-list">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card skeleton" style={{ height: 120 }} />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          title="No invoices yet"
          description="Create an invoice from any lead to send a Paystack payment link on WhatsApp."
        />
      ) : (
        <div className="lead-list">
          {invoices.map((inv) => {
            const balance = inv.totalAmount - inv.amountPaid;
            return (
              <article key={inv.id} className="card card-interactive">
                <div className="invoice-row">
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                      <strong>{inv.reference}</strong>
                      <span className={`badge ${invoiceStatusClass[inv.status]}`}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </span>
                    </div>
                    <p className="invoice-customer">{inv.leadName ?? "Customer"}</p>
                    <p>{inv.description}</p>
                    <p className="meta-text">
                      {formatNaira(inv.amountPaid)} paid · {formatNaira(balance)} balance
                    </p>
                  </div>
                  <div className="invoice-actions">
                    {inv.paymentLink && (
                      <a
                        href={inv.paymentLink}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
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
        </div>
      )}
    </div>
  );
}
