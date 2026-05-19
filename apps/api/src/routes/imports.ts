import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireBusiness } from "../middleware/auth.js";
import {
  extractLeadFromChat,
  parseWhatsAppExport,
} from "../services/chat-import.js";
import { store } from "../store/index.js";

export const importsRouter = Router();

importsRouter.use(requireAuth, requireBusiness);

const importSchema = z.object({
  fileName: z.string(),
  rawText: z.string().min(10),
  ownerNameHint: z.string().optional(),
});

importsRouter.post("/chat", async (req, res) => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { fileName, rawText, ownerNameHint } = parsed.data;
  const businessId = req.businessId!;

  const importRow = await store.createImport({
    businessId,
    fileName,
    status: "processing",
    leadsExtracted: 0,
  });

  const messages = parseWhatsAppExport(rawText, ownerNameHint);
  const extracted = extractLeadFromChat(messages);

  if (!extracted) {
    await store.updateImport(importRow.id, { status: "failed" });
    res.status(422).json({ error: "Could not extract lead from chat" });
    return;
  }

  const phone = `import-${extracted.contactName.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;
  const { lead } = await store.upsertLead({
    businessId,
    contactName: extracted.contactName,
    phone,
    status: extracted.status,
    source: "imported",
    messagePreview: extracted.messagePreview,
    serviceInterest: extracted.serviceInterest,
    quotedPrice: extracted.quotedPrice,
    lastInteractionAt: extracted.lastInteractionAt.toISOString(),
    recommendedAction: extracted.recommendedAction,
  });

  for (const msg of messages.slice(-20)) {
    await store.addMessage({
      leadId: lead.id,
      direction: msg.isOwner ? "outbound" : "inbound",
      body: msg.body,
    });
  }

  await store.updateImport(importRow.id, { status: "completed", leadsExtracted: 1 });
  res.json({ ok: true, lead, extracted });
});

const bulkSchema = z.object({
  files: z.array(importSchema),
  ownerNameHint: z.string().optional(),
});

importsRouter.post("/bulk", async (req, res) => {
  const parsed = bulkSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const businessId = req.businessId!;
  const results: Array<{ fileName: string; ok: boolean; contactName?: string; error?: string }> = [];

  for (const file of parsed.data.files) {
    const messages = parseWhatsAppExport(file.rawText, parsed.data.ownerNameHint ?? file.ownerNameHint);
    const extracted = extractLeadFromChat(messages);
    if (!extracted) {
      results.push({ fileName: file.fileName, ok: false, error: "Extraction failed" });
      continue;
    }

    const phone = `import-${extracted.contactName.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await store.upsertLead({
      businessId,
      contactName: extracted.contactName,
      phone,
      status: extracted.status,
      source: "imported",
      messagePreview: extracted.messagePreview,
      serviceInterest: extracted.serviceInterest,
      quotedPrice: extracted.quotedPrice,
      lastInteractionAt: extracted.lastInteractionAt.toISOString(),
      recommendedAction: extracted.recommendedAction,
    });
    results.push({ fileName: file.fileName, ok: true, contactName: extracted.contactName });
  }

  await store.createImport({
    businessId,
    fileName: `bulk-${parsed.data.files.length}-files`,
    status: "completed",
    leadsExtracted: results.filter((r) => r.ok).length,
  });

  res.json({ results, imported: results.filter((r) => r.ok).length });
});

importsRouter.get("/history", async (req, res) => {
  res.json({ imports: await store.listImports(req.businessId!) });
});
