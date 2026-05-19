import bcrypt from "bcryptjs";
import type { DbSchema } from "./store/types.js";
import { localStore } from "./store/local.js";

const DEMO_EMAIL = "demo@leadly.app";
const DEMO_PASSWORD = "demo1234";

export async function seedDemoData(): Promise<void> {
  const existing = localStore.findUserByEmail(DEMO_EMAIL);
  if (existing) return;

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = localStore.createUser({
    email: DEMO_EMAIL,
    passwordHash,
    phone: "+2348012345678",
  });

  const business = localStore.createBusiness({
    ownerId: user.id,
    name: "Amaka's Catering",
    phone: "2348012345678",
    email: DEMO_EMAIL,
    autoReplyMessage:
      "Hi! Thanks for reaching out to Amaka's Catering. We will reply shortly with availability and pricing. 🍽️",
    followUpMessage:
      "Hi! Just checking in — are you still interested in our catering service? Happy to answer any questions!",
    followUpHours: 24,
    paymentReminderMessage:
      "Hi! Friendly reminder that your invoice balance is due soon. Tap the link to pay securely.",
    plan: "growth",
    whatsappNumberId: "demo-wa-id",
    dialogApiKey: "demo-key",
  });

  localStore.updateBusiness(business.id, { onboardingComplete: true });

  const leads = [
    {
      contactName: "Tunde Adeyemi",
      phone: "2348098765432",
      status: "in_progress" as const,
      source: "live" as const,
      messagePreview: "How much is catering for 30 people?",
      serviceInterest: "Catering for 30 guests",
      quotedPrice: 85000,
      recommendedAction: "Follow up — potential lost sale",
      daysAgo: 1,
    },
    {
      contactName: "Chioma Okonkwo",
      phone: "import-chioma-cold",
      status: "lost" as const,
      source: "imported" as const,
      messagePreview: "Okay let me think about it and get back to you",
      serviceInterest: "Birthday party catering",
      quotedPrice: 120000,
      recommendedAction: "Re-engage — conversation went cold",
      daysAgo: 45,
    },
    {
      contactName: "Blessing Eze",
      phone: "2348076543210",
      status: "converted" as const,
      source: "live" as const,
      messagePreview: "Paid! Thank you",
      serviceInterest: "Corporate lunch",
      quotedPrice: 45000,
      daysAgo: 3,
    },
    {
      contactName: "David Ibrahim",
      phone: "2348065432109",
      status: "new" as const,
      source: "live" as const,
      messagePreview: "Do you cater for weddings?",
      serviceInterest: "Wedding catering enquiry",
      daysAgo: 0,
    },
  ];

  for (const l of leads) {
    const lastInteractionAt = new Date(
      Date.now() - l.daysAgo * 24 * 60 * 60 * 1000,
    ).toISOString();
    const { lead } = localStore.upsertLead({
      businessId: business.id,
      contactName: l.contactName,
      phone: l.phone,
      status: l.status,
      source: l.source,
      messagePreview: l.messagePreview,
      serviceInterest: l.serviceInterest,
      quotedPrice: l.quotedPrice,
      recommendedAction: l.recommendedAction,
      lastInteractionAt,
    });

    localStore.addMessage({
      leadId: lead.id,
      direction: "inbound",
      body: l.messagePreview,
    });
  }

  const allLeads = localStore.listLeads(business.id);
  const tunde = allLeads.find((l) => l.contactName.includes("Tunde"));
  const blessing = allLeads.find((l) => l.contactName.includes("Blessing"));

  if (tunde) {
    localStore.createInvoice({
      businessId: business.id,
      leadId: tunde.id,
      reference: "LD-DEMO001",
      description: "Catering for 30 guests",
      totalAmount: 85000,
      depositAmount: 40000,
      status: "partial",
      amountPaid: 40000,
      paymentLink: "https://paystack.com/pay/demo",
      paystackReference: "LD-DEMO001",
      dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  if (blessing) {
    const inv = localStore.createInvoice({
      businessId: business.id,
      leadId: blessing.id,
      reference: "LD-DEMO002",
      description: "Corporate lunch platter",
      totalAmount: 45000,
      status: "paid",
      amountPaid: 45000,
      paystackReference: "LD-DEMO002",
    });
    localStore.addPayment({
      invoiceId: inv.id,
      amount: 45000,
      paystackReference: "LD-DEMO002",
      paidAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  console.log(`Demo seeded: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}
