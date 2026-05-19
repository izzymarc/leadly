import { PLAN_LIMITS } from "@leadly/shared";
import { store } from "../store/index.js";

export async function upsertLeadFromMessage(params: {
  businessId: string;
  contactName: string;
  phone: string;
  messagePreview: string;
}) {
  const business = await store.getBusinessById(params.businessId);
  if (!business) throw new Error("Business not found");

  const limits = PLAN_LIMITS[business.plan];
  if (
    limits.leadsPerMonth !== Infinity &&
    business.leadsThisMonth >= limits.leadsPerMonth
  ) {
    throw new Error("Monthly lead limit reached. Upgrade to Growth plan.");
  }

  const { lead, isNew } = await store.upsertLead({
    businessId: params.businessId,
    contactName: params.contactName,
    phone: params.phone,
    messagePreview: params.messagePreview,
    status: "new",
    source: "live",
    lastInteractionAt: new Date().toISOString(),
  });

  await store.addMessage({
    leadId: lead.id,
    direction: "inbound",
    body: params.messagePreview,
  });

  return { leadId: lead.id, isNew };
}

export async function getStaleLeads(hours: number) {
  return store.getStaleLeads(hours);
}
