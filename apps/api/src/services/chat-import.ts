/**
 * Parses WhatsApp exported .txt chat files.
 * Format: "DD/MM/YYYY, HH:MM - Sender: Message"
 */

export interface ParsedChatMessage {
  timestamp: Date;
  sender: string;
  body: string;
  isOwner: boolean;
}

export interface ExtractedLead {
  contactName: string;
  serviceInterest?: string;
  quotedPrice?: number;
  lastInteractionAt: Date;
  status: "new" | "in_progress" | "converted" | "lost";
  recommendedAction: string;
  messagePreview: string;
}

const MESSAGE_LINE =
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s+(\d{1,2}:\d{2})\s+-\s+([^:]+):\s+(.+)$/;

export function parseWhatsAppExport(
  rawText: string,
  ownerNameHint?: string,
): ParsedChatMessage[] {
  const messages: ParsedChatMessage[] = [];

  for (const line of rawText.split("\n")) {
    const match = line.trim().match(MESSAGE_LINE);
    if (!match) continue;

    const [, datePart, timePart, sender, body] = match;
    const [day, month, year] = datePart.split("/").map(Number);
    const fullYear = year < 100 ? 2000 + year : year;
    const [hour, minute] = timePart.split(":").map(Number);
    const timestamp = new Date(fullYear, month - 1, day, hour, minute);

    const isOwner = ownerNameHint
      ? sender.trim().toLowerCase() === ownerNameHint.toLowerCase()
      : false;

    messages.push({
      timestamp,
      sender: sender.trim(),
      body: body.trim(),
      isOwner,
    });
  }

  return messages;
}

/** Rule-based extraction; swap for LLM when OPENAI_API_KEY is set */
export function extractLeadFromChat(
  messages: ParsedChatMessage[],
): ExtractedLead | null {
  if (messages.length === 0) return null;

  const customerMessages = messages.filter((m) => !m.isOwner);
  const ownerMessages = messages.filter((m) => m.isOwner);
  const contactName =
    customerMessages[0]?.sender ?? messages[0]?.sender ?? "Unknown";

  const last = messages[messages.length - 1];
  const lastCustomer = customerMessages[customerMessages.length - 1];
  const daysSince =
    (Date.now() - last.timestamp.getTime()) / (1000 * 60 * 60 * 24);

  const inquiry = customerMessages.find((m) =>
    /\b(how much|price|cost|available|quote)\b/i.test(m.body),
  );

  const priceMatch = ownerMessages
    .map((m) => m.body.match(/(?:₦|N)?\s?([\d,]+(?:\.\d{2})?)/))
    .find(Boolean);
  const quotedPrice = priceMatch
    ? Number(priceMatch[1].replace(/,/g, ""))
    : undefined;

  let status: ExtractedLead["status"] = "in_progress";
  let recommendedAction = "Follow up — check in on this conversation";

  if (/\b(paid|payment received|thank you for paying)\b/i.test(last.body)) {
    status = "converted";
    recommendedAction = "Customer converted — offer repeat booking";
  } else if (daysSince > 7 && lastCustomer && !last.isOwner) {
    status = "lost";
    recommendedAction = "Re-engage — conversation went cold";
  } else if (inquiry && daysSince > 3) {
    status = "in_progress";
    recommendedAction = "Follow up — potential lost sale";
  }

  return {
    contactName,
    serviceInterest: inquiry?.body.slice(0, 200),
    quotedPrice,
    lastInteractionAt: last.timestamp,
    status: status === "lost" ? "lost" : status,
    recommendedAction,
    messagePreview: lastCustomer?.body ?? last.body,
  };
}
