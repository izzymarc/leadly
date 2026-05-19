import type {
  Business,
  DashboardStats,
  Invoice,
  Lead,
  LeadStatus,
  Message,
  Payment,
  User,
} from "@leadly/shared";

/** Empty = same-origin (Vite dev proxy or Netlify /api proxy). */
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

function getToken(): string | null {
  return localStorage.getItem("leadly_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const url = `${API_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 404 && import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
      throw new Error(
        "API is not connected. The site needs a hosted Leadly API (set LEADLY_API_URL on Netlify and redeploy).",
      );
    }
    throw new Error(data.error ?? data.message ?? `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  signup: (body: { email: string; password: string; phone?: string }) =>
    request<{ user: User; token: string }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: () =>
    request<{ user: User; business: Business | null }>("/api/auth/me"),

  createBusiness: (body: {
    name: string;
    phone: string;
    email?: string;
    autoReplyMessage?: string;
  }) =>
    request<{ business: Business }>("/api/business", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateBusiness: (body: Partial<Business>) =>
    request<{ business: Business }>("/api/business", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getBusiness: () => request<{ business: Business }>("/api/business"),

  getStats: () => request<DashboardStats>("/api/business/stats"),

  getLeads: (params?: { status?: LeadStatus; source?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.source) q.set("source", params.source);
    const qs = q.toString();
    return request<{ leads: Lead[] }>(`/api/leads${qs ? `?${qs}` : ""}`);
  },

  getLead: (id: string) =>
    request<{
      lead: Lead;
      messages: Message[];
      invoices: Invoice[];
      payments: Payment[];
    }>(`/api/leads/${id}`),

  updateLeadStatus: (id: string, status: LeadStatus) =>
    request<{ lead: Lead }>(`/api/leads/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getInvoices: () => request<{ invoices: Invoice[] }>("/api/invoices"),

  createInvoice: (body: {
    leadId: string;
    description: string;
    totalAmount: number;
    depositAmount?: number;
    dueAt?: string;
    sendViaWhatsApp?: boolean;
  }) =>
    request<{ invoice: Invoice }>("/api/invoices", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  sendReminder: (invoiceId: string) =>
    request<{ ok: boolean }>(`/api/invoices/${invoiceId}/remind`, { method: "POST" }),

  importChat: (body: {
    fileName: string;
    rawText: string;
    ownerNameHint?: string;
  }) =>
    request<{ ok: boolean; lead: Lead; extracted: unknown }>("/api/imports/chat", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  importBulk: (body: {
    files: Array<{ fileName: string; rawText: string }>;
    ownerNameHint?: string;
  }) =>
    request<{ results: Array<{ fileName: string; ok: boolean; contactName?: string }>; imported: number }>(
      "/api/imports/bulk",
      { method: "POST", body: JSON.stringify(body) },
    ),
};

export function setAuthToken(token: string | null) {
  if (token) localStorage.setItem("leadly_token", token);
  else localStorage.removeItem("leadly_token");
}
