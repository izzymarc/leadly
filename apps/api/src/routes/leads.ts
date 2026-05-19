import { Router } from "express";
import { z } from "zod";
import type { LeadStatus } from "@leadly/shared";
import { requireAuth, requireBusiness } from "../middleware/auth.js";
import { store } from "../store/index.js";

export const leadsRouter = Router();

leadsRouter.use(requireAuth, requireBusiness);

leadsRouter.get("/", async (req, res) => {
  const status = req.query.status as LeadStatus | undefined;
  const source = req.query.source as string | undefined;
  const leads = await store.listLeads(req.businessId!, { status, source });
  res.json({ leads });
});

leadsRouter.get("/:id", async (req, res) => {
  const lead = await store.getLead(req.params.id);
  if (!lead || lead.businessId !== req.businessId) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  const messages = await store.getMessagesForLead(lead.id);
  const invoices = (await store.listInvoices(req.businessId!)).filter((i) => i.leadId === lead.id);
  const payments = await store.getPaymentsForLead(lead.id);

  res.json({ lead, messages, invoices, payments });
});

const statusSchema = z.object({ status: z.enum(["new", "in_progress", "converted", "lost"]) });

leadsRouter.patch("/:id/status", async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const lead = await store.getLead(req.params.id);
  if (!lead || lead.businessId !== req.businessId) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  const updated = await store.updateLeadStatus(req.params.id, parsed.data.status);
  res.json({ lead: updated });
});
