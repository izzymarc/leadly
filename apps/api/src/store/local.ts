import { randomUUID } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import type {
  Business,
  ChatImport,
  DashboardStats,
  Invoice,
  Lead,
  LeadStatus,
  Message,
  Payment,
  PlanTier,
  User,
} from "@leadly/shared";
import type { DbSchema } from "./types.js";
import { EMPTY_DB } from "./types.js";

const __dir = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dir, "../../data/db.json");

function load(): DbSchema {
  if (!existsSync(DB_PATH)) {
    const dir = dirname(DB_PATH);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(DB_PATH, JSON.stringify(EMPTY_DB, null, 2));
    return structuredClone(EMPTY_DB);
  }
  return JSON.parse(readFileSync(DB_PATH, "utf-8")) as DbSchema;
}

function save(db: DbSchema): void {
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function mutate<T>(fn: (db: DbSchema) => T): T {
  const db = load();
  const result = fn(db);
  save(db);
  return result;
}

function read<T>(fn: (db: DbSchema) => T): T {
  return fn(load());
}

export const localStore = {
  // Users
  findUserByEmail(email: string) {
    return read((db) => db.users.find((u) => u.email === email.toLowerCase()));
  },
  findUserById(id: string) {
    return read((db) => db.users.find((u) => u.id === id));
  },
  createUser(data: { email: string; passwordHash: string; phone?: string }): User {
    return mutate((db) => {
      const user: User & { passwordHash: string } = {
        id: randomUUID(),
        email: data.email.toLowerCase(),
        phone: data.phone,
        passwordHash: data.passwordHash,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      const { passwordHash: _, ...safe } = user;
      return safe;
    });
  },

  // Business
  getBusinessByOwner(ownerId: string): Business | undefined {
    return read((db) => db.businesses.find((b) => b.ownerId === ownerId));
  },
  getBusinessById(id: string): Business | undefined {
    return read((db) => db.businesses.find((b) => b.id === id));
  },
  getBusinessByWhatsAppId(whatsappNumberId: string): Business | undefined {
    return read((db) => db.businesses.find((b) => b.whatsappNumberId === whatsappNumberId));
  },
  createBusiness(data: Omit<Business, "id" | "createdAt" | "leadsThisMonth" | "onboardingComplete">): Business {
    return mutate((db) => {
      const business: Business = {
        ...data,
        id: randomUUID(),
        leadsThisMonth: 0,
        onboardingComplete: false,
        createdAt: new Date().toISOString(),
      };
      db.businesses.push(business);
      return business;
    });
  },
  updateBusiness(id: string, patch: Partial<Business>): Business | undefined {
    return mutate((db) => {
      const idx = db.businesses.findIndex((b) => b.id === id);
      if (idx < 0) return undefined;
      db.businesses[idx] = { ...db.businesses[idx], ...patch };
      return db.businesses[idx];
    });
  },

  // Leads
  listLeads(businessId: string, filters?: { status?: LeadStatus; source?: string }) {
    return read((db) => {
      let items = db.leads.filter((l) => l.businessId === businessId);
      if (filters?.status) items = items.filter((l) => l.status === filters.status);
      if (filters?.source) items = items.filter((l) => l.source === filters.source);
      return items.sort(
        (a, b) => new Date(b.lastInteractionAt).getTime() - new Date(a.lastInteractionAt).getTime(),
      );
    });
  },
  getLead(id: string): Lead | undefined {
    return read((db) => db.leads.find((l) => l.id === id));
  },
  upsertLead(data: Omit<Lead, "id" | "createdAt"> & { id?: string }): { lead: Lead; isNew: boolean } {
    return mutate((db) => {
      const existing = db.leads.find(
        (l) => l.businessId === data.businessId && l.phone === data.phone,
      );
      if (existing) {
        Object.assign(existing, {
          ...data,
          lastInteractionAt: data.lastInteractionAt ?? new Date().toISOString(),
        });
        return { lead: existing, isNew: false };
      }
      const lead: Lead = {
        ...data,
        id: data.id ?? randomUUID(),
        createdAt: new Date().toISOString(),
      };
      db.leads.push(lead);
      const biz = db.businesses.find((b) => b.id === data.businessId);
      if (biz && data.source === "live") biz.leadsThisMonth += 1;
      return { lead, isNew: true };
    });
  },
  updateLeadStatus(id: string, status: LeadStatus): Lead | undefined {
    return mutate((db) => {
      const lead = db.leads.find((l) => l.id === id);
      if (!lead) return undefined;
      lead.status = status;
      return lead;
    });
  },
  getStaleLeads(hours: number) {
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    return read((db) =>
      db.leads.filter(
        (l) =>
          ["new", "in_progress"].includes(l.status) &&
          !l.followUpSentAt &&
          new Date(l.lastInteractionAt).getTime() < cutoff,
      ),
    );
  },

  // Messages
  addMessage(data: Omit<Message, "id" | "createdAt">): Message {
    return mutate((db) => {
      const msg: Message = { ...data, id: randomUUID(), createdAt: new Date().toISOString() };
      db.messages.push(msg);
      return msg;
    });
  },
  getMessagesForLead(leadId: string): Message[] {
    return read((db) =>
      db.messages
        .filter((m) => m.leadId === leadId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    );
  },

  // Invoices
  listInvoices(businessId: string): Invoice[] {
    return read((db) => {
      const leads = db.leads;
      return db.invoices
        .filter((i) => i.businessId === businessId)
        .map((inv) => ({
          ...inv,
          leadName: leads.find((l) => l.id === inv.leadId)?.contactName,
        }))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    });
  },
  getInvoice(id: string): Invoice | undefined {
    return read((db) => db.invoices.find((i) => i.id === id));
  },
  getInvoiceByReference(ref: string): (Invoice & { business?: Business }) | undefined {
    return read((db) => {
      const inv = db.invoices.find((i) => i.paystackReference === ref || i.reference === ref);
      if (!inv) return undefined;
      const business = db.businesses.find((b) => b.id === inv.businessId);
      return { ...inv, business };
    });
  },
  createInvoice(
    data: Omit<Invoice, "id" | "createdAt" | "amountPaid"> & {
      amountPaid?: number;
      status?: Invoice["status"];
    },
  ): Invoice {
    return mutate((db) => {
      const invoice: Invoice = {
        ...data,
        id: randomUUID(),
        amountPaid: data.amountPaid ?? 0,
        status: data.status ?? "draft",
        createdAt: new Date().toISOString(),
      };
      db.invoices.push(invoice);
      return invoice;
    });
  },
  updateInvoice(id: string, patch: Partial<Invoice>): Invoice | undefined {
    return mutate((db) => {
      const idx = db.invoices.findIndex((i) => i.id === id);
      if (idx < 0) return undefined;
      db.invoices[idx] = { ...db.invoices[idx], ...patch };
      return db.invoices[idx];
    });
  },
  getUnpaidInvoicesDueSoon(hoursBeforeDue = 24) {
    const now = Date.now();
    const window = hoursBeforeDue * 60 * 60 * 1000;
    return read((db) =>
      db.invoices.filter((inv) => {
        if (!inv.dueAt || inv.reminderSentAt) return false;
        if (!["sent", "partial", "overdue"].includes(inv.status)) return false;
        const due = new Date(inv.dueAt).getTime();
        return due > now && due - now <= window;
      }),
    );
  },

  // Payments
  addPayment(data: Omit<Payment, "id">): Payment {
    return mutate((db) => {
      const payment: Payment = { ...data, id: randomUUID() };
      db.payments.push(payment);
      return payment;
    });
  },
  getPaymentsForLead(leadId: string): Payment[] {
    return read((db) => {
      const invoiceIds = db.invoices.filter((i) => i.leadId === leadId).map((i) => i.id);
      return db.payments.filter((p) => invoiceIds.includes(p.invoiceId));
    });
  },

  // Imports
  createImport(data: Omit<ChatImport, "id" | "createdAt">): ChatImport {
    return mutate((db) => {
      const row: ChatImport = { ...data, id: randomUUID(), createdAt: new Date().toISOString() };
      db.chatImports.push(row);
      return row;
    });
  },
  updateImport(id: string, patch: Partial<ChatImport>): void {
    mutate((db) => {
      const idx = db.chatImports.findIndex((i) => i.id === id);
      if (idx >= 0) db.chatImports[idx] = { ...db.chatImports[idx], ...patch };
    });
  },
  listImports(businessId: string): ChatImport[] {
    return read((db) =>
      db.chatImports
        .filter((i) => i.businessId === businessId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    );
  },

  // Stats
  getStats(businessId: string): DashboardStats {
    return read((db) => {
      const leads = db.leads.filter((l) => l.businessId === businessId);
      const invoices = db.invoices.filter((i) => i.businessId === businessId);
      const leadsByStatus = { new: 0, in_progress: 0, converted: 0, lost: 0 };
      for (const l of leads) leadsByStatus[l.status]++;
      const totalRevenue = invoices.reduce((s, i) => s + i.amountPaid, 0);
      const pendingPayments = invoices
        .filter((i) => ["sent", "partial", "overdue"].includes(i.status))
        .reduce((s, i) => s + (i.totalAmount - i.amountPaid), 0);
      const converted = leadsByStatus.converted;
      return {
        totalRevenue,
        pendingPayments,
        leadCount: leads.length,
        conversionRate: leads.length ? Math.round((converted / leads.length) * 100) : 0,
        leadsByStatus,
        importedCount: leads.filter((l) => l.source === "imported").length,
        liveCount: leads.filter((l) => l.source === "live").length,
      };
    });
  },

  seed(db: DbSchema): void {
    save(db);
  },
};
