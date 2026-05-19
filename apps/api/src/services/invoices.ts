import {
  INVOICE_COMMAND_PREFIX,
  INVOICE_DEPOSIT_PREFIX,
} from "@leadly/shared";
import { config } from "../config.js";
import { store } from "../store/index.js";

export interface ParsedInvoiceCommand {
  description: string;
  amount: number;
  isDeposit: boolean;
}

export function parseInvoiceCommand(text: string): ParsedInvoiceCommand | null {
  const trimmed = text.trim();
  const isDeposit = trimmed.toLowerCase().startsWith(INVOICE_DEPOSIT_PREFIX);
  const prefix = isDeposit ? INVOICE_DEPOSIT_PREFIX : INVOICE_COMMAND_PREFIX;

  if (!trimmed.toLowerCase().startsWith(prefix)) return null;

  const rest = trimmed.slice(prefix.length).trim();
  const match = rest.match(/^(\d+(?:\.\d{1,2})?)\s+(.+)$/);
  if (!match) return null;

  return {
    amount: Number(match[1]),
    description: match[2].trim(),
    isDeposit,
  };
}

export function formatInvoiceMessage(params: {
  businessName: string;
  reference: string;
  description: string;
  amount: number;
  totalAmount?: number;
  isDeposit?: boolean;
  paymentLink?: string;
}): string {
  const lines = [
    `*Invoice from ${params.businessName}*`,
    ``,
    `Ref: ${params.reference}`,
    `Service: ${params.description}`,
  ];

  if (params.isDeposit && params.totalAmount) {
    lines.push(
      `Deposit due: ₦${params.amount.toLocaleString("en-NG")}`,
      `Total: ₦${params.totalAmount.toLocaleString("en-NG")}`,
    );
  } else {
    lines.push(`Amount: ₦${params.amount.toLocaleString("en-NG")}`);
  }

  if (params.paymentLink) {
    lines.push(``, `Pay here: ${params.paymentLink}`);
  }

  return lines.join("\n");
}

export async function initializePaystackPayment(params: {
  amount: number;
  email: string;
  reference: string;
  metadata: Record<string, string>;
}): Promise<string | undefined> {
  if (!config.paystackSecretKey) return undefined;

  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.paystackSecretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amount * 100),
      reference: params.reference,
      metadata: params.metadata,
      callback_url: `${config.webAppUrl}/payments/callback`,
    }),
  });

  const json = (await response.json()) as {
    status: boolean;
    data?: { authorization_url: string };
    message?: string;
  };

  if (!response.ok || !json.data?.authorization_url) {
    throw new Error(json.message ?? "Paystack initialization failed");
  }

  return json.data.authorization_url;
}

export async function createInvoiceRecord(params: {
  businessId: string;
  leadId: string;
  description: string;
  totalAmount: number;
  depositAmount?: number;
  dueAt?: string;
}) {
  const reference = `LD-${Date.now().toString(36).toUpperCase()}`;
  const chargeAmount = params.depositAmount ?? params.totalAmount;

  const paymentLink = await initializePaystackPayment({
    amount: chargeAmount,
    email: `customer+${params.leadId}@leadly.app`,
    reference,
    metadata: {
      business_id: params.businessId,
      lead_id: params.leadId,
    },
  });

  return await store.createInvoice({
    businessId: params.businessId,
    leadId: params.leadId,
    reference,
    description: params.description,
    totalAmount: params.totalAmount,
    depositAmount: params.depositAmount,
    status: paymentLink ? "sent" : "draft",
    paymentLink,
    paystackReference: reference,
    dueAt: params.dueAt,
  });
}

export async function recordPayment(params: {
  reference: string;
  paidAmount: number;
}) {
  const invoice = await store.getInvoiceByReference(params.reference);
  if (!invoice) return null;

  const newPaid = invoice.amountPaid + params.paidAmount;
  const total = invoice.totalAmount;
  const status =
    newPaid >= total ? "paid" : newPaid > 0 ? "partial" : invoice.status;

  await store.updateInvoice(invoice.id, { amountPaid: newPaid, status });
  await store.addPayment({
    invoiceId: invoice.id,
    amount: params.paidAmount,
    paystackReference: params.reference,
    paidAt: new Date().toISOString(),
  });

  if (status === "paid") {
    await store.updateLeadStatus(invoice.leadId, "converted");
  }

  return { invoice: { ...invoice, amountPaid: newPaid, status }, business: invoice.business };
}
