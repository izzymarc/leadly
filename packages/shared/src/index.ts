export type LeadStatus = "new" | "in_progress" | "converted" | "lost";
export type LeadSource = "live" | "imported";
export type InvoiceStatus = "draft" | "sent" | "partial" | "paid" | "overdue";
export type PlanTier = "free" | "growth" | "pro";

export interface User {
  id: string;
  email: string;
  phone?: string;
  createdAt: string;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  email?: string;
  whatsappNumberId?: string;
  dialogApiKey?: string;
  autoReplyMessage: string;
  followUpMessage?: string;
  followUpHours: number;
  paymentReminderMessage?: string;
  plan: PlanTier;
  leadsThisMonth: number;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface Lead {
  id: string;
  businessId: string;
  contactName: string;
  phone: string;
  status: LeadStatus;
  source: LeadSource;
  messagePreview?: string;
  serviceInterest?: string;
  quotedPrice?: number;
  lastInteractionAt: string;
  recommendedAction?: string;
  followUpSentAt?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  leadId: string;
  direction: "inbound" | "outbound";
  body: string;
  createdAt: string;
}

export interface Invoice {
  id: string;
  businessId: string;
  leadId: string;
  leadName?: string;
  reference: string;
  description: string;
  totalAmount: number;
  depositAmount?: number;
  amountPaid: number;
  status: InvoiceStatus;
  paystackReference?: string;
  paymentLink?: string;
  dueAt?: string;
  reminderSentAt?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paystackReference: string;
  paidAt: string;
}

export interface ChatImport {
  id: string;
  businessId: string;
  fileName: string;
  status: "pending" | "processing" | "completed" | "failed";
  leadsExtracted: number;
  createdAt: string;
}

export interface DashboardStats {
  totalRevenue: number;
  pendingPayments: number;
  leadCount: number;
  conversionRate: number;
  leadsByStatus: Record<LeadStatus, number>;
  importedCount: number;
  liveCount: number;
}

export interface CustomerHistory {
  lead: Lead;
  messages: Message[];
  invoices: Invoice[];
  payments: Payment[];
}

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  in_progress: "In Progress",
  converted: "Converted",
  lost: "Lost",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  partial: "Partial",
  paid: "Paid",
  overdue: "Overdue",
};

export const PLAN_LIMITS: Record<PlanTier, { leadsPerMonth: number; features: string[] }> = {
  free: { leadsPerMonth: 20, features: ["auto_reply", "manual_invoice"] },
  growth: {
    leadsPerMonth: Infinity,
    features: ["auto_reply", "follow_up", "payments", "dashboard"],
  },
  pro: {
    leadsPerMonth: Infinity,
    features: ["auto_reply", "follow_up", "payments", "dashboard", "history", "reminders"],
  },
};

export const INVOICE_COMMAND_PREFIX = "/invoice";
export const INVOICE_DEPOSIT_PREFIX = "/deposit";

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}
