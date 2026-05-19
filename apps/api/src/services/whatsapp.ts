import { config } from "../config.js";

interface SendTextParams {
  apiKey: string;
  to: string;
  body: string;
}

export async function sendWhatsAppText({
  apiKey,
  to,
  body,
}: SendTextParams): Promise<void> {
  const response = await fetch(`${config.dialogApiUrl}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "D360-API-KEY": apiKey,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to.replace(/\D/g, ""),
      type: "text",
      text: { body },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`WhatsApp send failed: ${response.status} ${err}`);
  }
}

export function parseIncomingMessage(payload: unknown): {
  from: string;
  name: string;
  text: string;
  businessPhoneId: string;
} | null {
  const body = payload as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          metadata?: { phone_number_id?: string };
          contacts?: Array<{ profile?: { name?: string }; wa_id?: string }>;
          messages?: Array<{
            from?: string;
            type?: string;
            text?: { body?: string };
          }>;
        };
      }>;
    }>;
  };

  const change = body.entry?.[0]?.changes?.[0]?.value;
  const message = change?.messages?.[0];
  if (!change || !message?.from || message.type !== "text" || !message.text?.body) {
    return null;
  }

  const contact = change.contacts?.[0];
  return {
    from: message.from,
    name: contact?.profile?.name ?? message.from,
    text: message.text.body,
    businessPhoneId: change.metadata?.phone_number_id ?? "",
  };
}
