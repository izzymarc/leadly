import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireBusiness } from "../middleware/auth.js";
import { createInvoiceRecord, initializePaystackPayment } from "../services/invoices.js";
import { store } from "../store/index.js";
import { sendWhatsAppText } from "../services/whatsapp.js";

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth, requireBusiness);

invoicesRouter.get("/", async (req, res) => {
  res.json({ invoices: await store.listInvoices(req.businessId!) });
});

const createSchema = z.object({
  leadId: z.string().min(1),
  description: z.string().min(3),
  totalAmount: z.number().positive(),
  depositAmount: z.number().positive().optional(),
  dueAt: z.string().datetime().optional(),
  sendViaWhatsApp: z.boolean().optional(),
});

invoicesRouter.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const lead = await store.getLead(parsed.data.leadId);
  if (!lead || lead.businessId !== req.businessId) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  const business = await store.getBusinessById(req.businessId!);
  if (!business) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  try {
    const invoice = await createInvoiceRecord({
      businessId: req.businessId!,
      leadId: parsed.data.leadId,
      description: parsed.data.description,
      totalAmount: parsed.data.totalAmount,
      depositAmount: parsed.data.depositAmount,
      dueAt: parsed.data.dueAt,
    });

    if (parsed.data.sendViaWhatsApp && business.dialogApiKey && !lead.phone.startsWith("import-")) {
      const amount = parsed.data.depositAmount ?? parsed.data.totalAmount;
      const { formatInvoiceMessage } = await import("../services/invoices.js");
      const msg = formatInvoiceMessage({
        businessName: business.name,
        reference: invoice.reference,
        description: parsed.data.description,
        amount,
        totalAmount: parsed.data.totalAmount,
        isDeposit: !!parsed.data.depositAmount,
        paymentLink: invoice.paymentLink,
      });
      await sendWhatsAppText({
        apiKey: business.dialogApiKey,
        to: lead.phone,
        body: msg,
      });
      await store.addMessage({ leadId: lead.id, direction: "outbound", body: msg });
    }

    res.status(201).json({ invoice });
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Failed to create invoice" });
  }
});

invoicesRouter.post("/:id/remind", async (req, res) => {
  const invoice = await store.getInvoice(req.params.id);
  if (!invoice || invoice.businessId !== req.businessId) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const business = await store.getBusinessById(req.businessId!);
  const lead = await store.getLead(invoice.leadId);
  if (!business?.dialogApiKey || !lead || lead.phone.startsWith("import-")) {
    res.status(400).json({ error: "Cannot send reminder" });
    return;
  }

  const balance = invoice.totalAmount - invoice.amountPaid;
  const msg =
    business.paymentReminderMessage ??
    `Hi ${lead.contactName}! Friendly reminder: ₦${balance.toLocaleString("en-NG")} is still outstanding on invoice ${invoice.reference}. Pay here: ${invoice.paymentLink}`;

  await sendWhatsAppText({ apiKey: business.dialogApiKey, to: lead.phone, body: msg });
  await store.updateInvoice(invoice.id, { reminderSentAt: new Date().toISOString() });

  res.json({ ok: true });
});
