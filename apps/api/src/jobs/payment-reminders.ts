import { store } from "../store/index.js";
import { sendWhatsAppText } from "../services/whatsapp.js";

export async function runPaymentReminderJob(): Promise<number> {
  const dueSoon = await store.getUnpaidInvoicesDueSoon(48);
  let sent = 0;

  for (const invoice of dueSoon) {
    const business = await store.getBusinessById(invoice.businessId);
    const lead = await store.getLead(invoice.leadId);
    if (!business?.dialogApiKey || !lead || lead.phone.startsWith("import-")) continue;

    const balance = invoice.totalAmount - invoice.amountPaid;
    const msg =
      business.paymentReminderMessage ??
      `Hi ${lead.contactName}! Your payment of ₦${balance.toLocaleString("en-NG")} for ${invoice.description} is due soon.\n\nPay here: ${invoice.paymentLink}`;

    await sendWhatsAppText({ apiKey: business.dialogApiKey, to: lead.phone, body: msg });
    await store.updateInvoice(invoice.id, { reminderSentAt: new Date().toISOString() });
    sent++;
  }

  return sent;
}
