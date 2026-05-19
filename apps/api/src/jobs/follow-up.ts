import { store } from "../store/index.js";
import { getStaleLeads } from "../services/leads.js";
import { sendWhatsAppText } from "../services/whatsapp.js";

export async function runFollowUpJob(): Promise<number> {
  const staleLeads = await getStaleLeads(24);
  let sent = 0;

  for (const lead of staleLeads) {
    const business = await store.getBusinessById(lead.businessId);
    if (!business?.followUpMessage || !business.dialogApiKey) continue;
    if (lead.phone.startsWith("import-")) continue;

    await sendWhatsAppText({
      apiKey: business.dialogApiKey,
      to: lead.phone,
      body: business.followUpMessage,
    });

    await store.upsertLead({
      ...lead,
      followUpSentAt: new Date().toISOString(),
    });
    await store.addMessage({ leadId: lead.id, direction: "outbound", body: business.followUpMessage });
    sent++;
  }

  return sent;
}
