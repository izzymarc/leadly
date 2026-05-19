import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireBusiness } from "../middleware/auth.js";
import { store } from "../store/index.js";

export const businessRouter = Router();

businessRouter.use(requireAuth);

const createSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  email: z.string().email().optional(),
  autoReplyMessage: z.string().optional(),
});

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(10).optional(),
  autoReplyMessage: z.string().optional(),
  followUpMessage: z.string().optional(),
  followUpHours: z.number().min(1).max(168).optional(),
  paymentReminderMessage: z.string().optional(),
  whatsappNumberId: z.string().optional(),
  dialogApiKey: z.string().optional(),
  onboardingComplete: z.boolean().optional(),
  plan: z.enum(["free", "growth", "pro"]).optional(),
});

businessRouter.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await store.getBusinessByOwner(req.user!.id);
  if (existing) {
    res.status(409).json({ error: "Business already exists", business: existing });
    return;
  }

  const business = await store.createBusiness({
    ownerId: req.user!.id,
    name: parsed.data.name,
    phone: parsed.data.phone,
    email: parsed.data.email,
    autoReplyMessage:
      parsed.data.autoReplyMessage ??
      "Hi! Thanks for reaching out. We will get back to you shortly. 🙏",
    followUpHours: 24,
    plan: "growth",
  });

  res.status(201).json({ business });
});

businessRouter.get("/", async (req, res) => {
  const business = await store.getBusinessByOwner(req.user!.id);
  if (!business) {
    res.status(404).json({ error: "No business found" });
    return;
  }
  res.json({ business });
});

businessRouter.patch("/", requireBusiness, async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const updated = await store.updateBusiness(req.businessId!, parsed.data);
  res.json({ business: updated });
});

businessRouter.get("/stats", requireBusiness, async (req, res) => {
  res.json(await store.getStats(req.businessId!));
});
