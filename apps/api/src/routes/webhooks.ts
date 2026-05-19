import { Router } from "express";
import { config } from "../config.js";
import {
  createInvoiceRecord,
  formatInvoiceMessage,
  parseInvoiceCommand,
  recordPayment,
} from "../services/invoices.js";
import { upsertLeadFromMessage } from "../services/leads.js";
import { store } from "../store/index.js";
import { parseIncomingMessage, sendWhatsAppText } from "../services/whatsapp.js";

export const webhooksRouter = Router();

webhooksRouter.get("/whatsapp", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === config.dialogWebhookVerifyToken) {
    res.status(200).send(challenge);
    return;
  }
  res.sendStatus(403);
});

webhooksRouter.post("/whatsapp", async (req, res) => {
  res.sendStatus(200);

  try {
    const incoming = parseIncomingMessage(req.body);
    if (!incoming) return;

    const business = await store.getBusinessByWhatsAppId(incoming.businessPhoneId);
    if (!business?.dialogApiKey) return;

    const apiKey = business.dialogApiKey;
    const ownerPhone = business.phone.replace(/\D/g, "");
    const isOwner = incoming.from === ownerPhone;

    if (isOwner) {
      const command = parseInvoiceCommand(incoming.text);
      if (command) {
        const leads = await store.listLeads(business.id);
        const lead = leads[0];
        if (lead) {
          const invoice = await createInvoiceRecord({
            businessId: business.id,
            leadId: lead.id,
            description: command.description,
            totalAmount: command.amount,
            depositAmount: command.isDeposit ? command.amount : undefined,
          });

          const msg = formatInvoiceMessage({
            businessName: business.name,
            reference: invoice.reference,
            description: command.description,
            amount: command.amount,
            totalAmount: command.amount,
            isDeposit: command.isDeposit,
            paymentLink: invoice.paymentLink,
          });

          if (!lead.phone.startsWith("import-")) {
            await sendWhatsAppText({ apiKey, to: lead.phone, body: msg });
          }
          await sendWhatsAppText({ apiKey, to: ownerPhone, body: `Invoice sent to ${lead.contactName}\n${msg}` });
        }
      }

      if (incoming.text.toLowerCase().startsWith("/status")) {
        const stats = await store.getStats(business.id);
        await sendWhatsAppText({
          apiKey,
          to: ownerPhone,
          body: `📊 Leadly Stats\nRevenue: ₦${stats.totalRevenue.toLocaleString("en-NG")}\nLeads: ${stats.leadCount}\nPending: ₦${stats.pendingPayments.toLocaleString("en-NG")}\n\nDashboard: ${config.webAppUrl}/dashboard`,
        });
      }
      return;
    }

    const { leadId, isNew } = await upsertLeadFromMessage({
      businessId: business.id,
      contactName: incoming.name,
      phone: incoming.from,
      messagePreview: incoming.text.slice(0, 500),
    });

    if (isNew && business.autoReplyMessage) {
      await sendWhatsAppText({ apiKey, to: incoming.from, body: business.autoReplyMessage });
      await store.addMessage({ leadId, direction: "outbound", body: business.autoReplyMessage });
    }

    if (isNew) {
      await sendWhatsAppText({
        apiKey,
        to: ownerPhone,
        body: `🆕 New lead — ${incoming.name}\n"${incoming.text.slice(0, 120)}${incoming.text.length > 120 ? "…" : ""}"\n\n${config.webAppUrl}/leads/${leadId}`,
      });
    }
  } catch (err) {
    console.error("[whatsapp webhook]", err);
  }
});

webhooksRouter.post("/paystack", async (req, res) => {
  const event = req.body as {
    event?: string;
    data?: { reference?: string; amount?: number };
  };

  if (event.event !== "charge.success") {
    res.sendStatus(200);
    return;
  }

  try {
    const reference = event.data?.reference;
    if (!reference) {
      res.sendStatus(200);
      return;
    }

    const paidAmount = (event.data?.amount ?? 0) / 100;
    const result = await recordPayment({ reference, paidAmount });
    if (!result?.business?.dialogApiKey) {
      res.sendStatus(200);
      return;
    }

    const { invoice, business } = result;
    const apiKey = business.dialogApiKey!;
    const total = invoice.totalAmount;
    const balance = Math.max(0, total - invoice.amountPaid);
    const receipt = `✅ Payment received\nRef: ${invoice.reference}\nAmount: ₦${paidAmount.toLocaleString("en-NG")}\nBalance: ₦${balance.toLocaleString("en-NG")}`;

    await sendWhatsAppText({
      apiKey,
      to: business.phone.replace(/\D/g, ""),
      body: `💰 Payment alert\n${receipt}`,
    });

    const lead = await store.getLead(invoice.leadId);
    if (lead && !lead.phone.startsWith("import-")) {
      await sendWhatsAppText({
        apiKey,
        to: lead.phone,
        body: `Thank you! We received your payment of ₦${paidAmount.toLocaleString("en-NG")}.\n${receipt}`,
      });
    }
  } catch (err) {
    console.error("[paystack webhook]", err);
  }

  res.sendStatus(200);
});
