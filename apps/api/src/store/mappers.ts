import type {
  Business,
  ChatImport,
  Invoice,
  Lead,
  Message,
  Payment,
  PlanTier,
  User,
} from "@leadly/shared";

export function rowToUser(row: { id: string; email?: string; created_at?: string; phone?: string }): User {
  return {
    id: row.id,
    email: row.email ?? "",
    phone: row.phone,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

export function rowToBusiness(row: Record<string, unknown>): Business {
  return {
    id: row.id as string,
    ownerId: row.owner_id as string,
    name: row.name as string,
    phone: row.phone as string,
    email: (row.email as string) ?? undefined,
    whatsappNumberId: (row.whatsapp_number_id as string) ?? undefined,
    dialogApiKey: (row.dialog_api_key_encrypted as string) ?? undefined,
    autoReplyMessage: row.auto_reply_message as string,
    followUpMessage: (row.follow_up_message as string) ?? undefined,
    followUpHours: (row.follow_up_hours as number) ?? 24,
    paymentReminderMessage: (row.payment_reminder_message as string) ?? undefined,
    plan: row.plan as PlanTier,
    leadsThisMonth: (row.leads_this_month as number) ?? 0,
    onboardingComplete: Boolean(row.onboarding_complete),
    createdAt: row.created_at as string,
  };
}

export function businessToRow(
  data: Partial<Business> & { ownerId?: string; name?: string; phone?: string },
): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (data.ownerId !== undefined) row.owner_id = data.ownerId;
  if (data.name !== undefined) row.name = data.name;
  if (data.phone !== undefined) row.phone = data.phone;
  if (data.email !== undefined) row.email = data.email;
  if (data.whatsappNumberId !== undefined) row.whatsapp_number_id = data.whatsappNumberId;
  if (data.dialogApiKey !== undefined) row.dialog_api_key_encrypted = data.dialogApiKey;
  if (data.autoReplyMessage !== undefined) row.auto_reply_message = data.autoReplyMessage;
  if (data.followUpMessage !== undefined) row.follow_up_message = data.followUpMessage;
  if (data.followUpHours !== undefined) row.follow_up_hours = data.followUpHours;
  if (data.paymentReminderMessage !== undefined) row.payment_reminder_message = data.paymentReminderMessage;
  if (data.plan !== undefined) row.plan = data.plan;
  if (data.leadsThisMonth !== undefined) row.leads_this_month = data.leadsThisMonth;
  if (data.onboardingComplete !== undefined) row.onboarding_complete = data.onboardingComplete;
  row.updated_at = new Date().toISOString();
  return row;
}

export function rowToLead(row: Record<string, unknown>): Lead {
  return {
    id: row.id as string,
    businessId: row.business_id as string,
    contactName: row.contact_name as string,
    phone: row.phone as string,
    status: row.status as Lead["status"],
    source: row.source as Lead["source"],
    messagePreview: (row.message_preview as string) ?? undefined,
    serviceInterest: (row.service_interest as string) ?? undefined,
    quotedPrice: row.quoted_price != null ? Number(row.quoted_price) : undefined,
    lastInteractionAt: row.last_interaction_at as string,
    recommendedAction: (row.recommended_action as string) ?? undefined,
    followUpSentAt: (row.follow_up_sent_at as string) ?? undefined,
    createdAt: row.created_at as string,
  };
}

export function leadToRow(data: Partial<Lead> & { businessId?: string }): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (data.businessId !== undefined) row.business_id = data.businessId;
  if (data.contactName !== undefined) row.contact_name = data.contactName;
  if (data.phone !== undefined) row.phone = data.phone;
  if (data.status !== undefined) row.status = data.status;
  if (data.source !== undefined) row.source = data.source;
  if (data.messagePreview !== undefined) row.message_preview = data.messagePreview;
  if (data.serviceInterest !== undefined) row.service_interest = data.serviceInterest;
  if (data.quotedPrice !== undefined) row.quoted_price = data.quotedPrice;
  if (data.lastInteractionAt !== undefined) row.last_interaction_at = data.lastInteractionAt;
  if (data.recommendedAction !== undefined) row.recommended_action = data.recommendedAction;
  if (data.followUpSentAt !== undefined) row.follow_up_sent_at = data.followUpSentAt;
  row.updated_at = new Date().toISOString();
  return row;
}

export function rowToMessage(row: Record<string, unknown>): Message {
  return {
    id: row.id as string,
    leadId: row.lead_id as string,
    direction: row.direction as Message["direction"],
    body: row.body as string,
    createdAt: row.created_at as string,
  };
}

export function rowToInvoice(row: Record<string, unknown>, leadName?: string): Invoice {
  return {
    id: row.id as string,
    businessId: row.business_id as string,
    leadId: row.lead_id as string,
    reference: row.reference as string,
    description: row.description as string,
    totalAmount: Number(row.total_amount),
    amountPaid: Number(row.amount_paid),
    depositAmount: row.deposit_amount != null ? Number(row.deposit_amount) : undefined,
    status: row.status as Invoice["status"],
    paystackReference: (row.paystack_reference as string) ?? undefined,
    paymentLink: (row.payment_link as string) ?? undefined,
    dueAt: (row.due_at as string) ?? undefined,
    reminderSentAt: (row.reminder_sent_at as string) ?? undefined,
    leadName,
    createdAt: row.created_at as string,
  };
}

export function invoiceToRow(data: Partial<Invoice>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (data.businessId !== undefined) row.business_id = data.businessId;
  if (data.leadId !== undefined) row.lead_id = data.leadId;
  if (data.reference !== undefined) row.reference = data.reference;
  if (data.description !== undefined) row.description = data.description;
  if (data.totalAmount !== undefined) row.total_amount = data.totalAmount;
  if (data.amountPaid !== undefined) row.amount_paid = data.amountPaid;
  if (data.depositAmount !== undefined) row.deposit_amount = data.depositAmount;
  if (data.status !== undefined) row.status = data.status;
  if (data.paystackReference !== undefined) row.paystack_reference = data.paystackReference;
  if (data.paymentLink !== undefined) row.payment_link = data.paymentLink;
  if (data.dueAt !== undefined) row.due_at = data.dueAt;
  if (data.reminderSentAt !== undefined) row.reminder_sent_at = data.reminderSentAt;
  row.updated_at = new Date().toISOString();
  return row;
}

export function rowToPayment(row: Record<string, unknown>): Payment {
  return {
    id: row.id as string,
    invoiceId: row.invoice_id as string,
    amount: Number(row.amount),
    paystackReference: row.paystack_reference as string,
    paidAt: row.paid_at as string,
  };
}

export function rowToImport(row: Record<string, unknown>): ChatImport {
  return {
    id: row.id as string,
    businessId: row.business_id as string,
    fileName: row.file_name as string,
    status: row.status as ChatImport["status"],
    leadsExtracted: (row.leads_extracted as number) ?? 0,
    createdAt: row.created_at as string,
  };
}
