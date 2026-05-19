import type {
  Business,
  ChatImport,
  DashboardStats,
  Invoice,
  Lead,
  LeadStatus,
  Message,
  Payment,
  User,
} from "@leadly/shared";
import { getSupabaseAdmin } from "../lib/supabase.js";
import {
  businessToRow,
  invoiceToRow,
  leadToRow,
  rowToBusiness,
  rowToImport,
  rowToInvoice,
  rowToLead,
  rowToMessage,
  rowToPayment,
  rowToUser,
} from "./mappers.js";

const db = () => getSupabaseAdmin();

export const supabaseStore = {
  async findUserByEmail(email: string) {
    const { data, error } = await db().auth.admin.listUsers({ perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    return match ? rowToUser({ id: match.id, email: match.email ?? undefined, created_at: match.created_at }) : undefined;
  },

  async findUserById(id: string) {
    const { data, error } = await db().auth.admin.getUserById(id);
    if (error || !data.user) return undefined;
    return rowToUser({
      id: data.user.id,
      email: data.user.email,
      created_at: data.user.created_at,
      phone: data.user.user_metadata?.phone as string | undefined,
    });
  },

  async createUser(data: { email: string; password: string; phone?: string }): Promise<User> {
    const { data: created, error } = await db().auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: data.phone ? { phone: data.phone } : undefined,
    });
    if (error) throw error;
    return rowToUser({
      id: created.user.id,
      email: created.user.email ?? data.email,
      created_at: created.user.created_at,
      phone: data.phone,
    });
  },

  async getBusinessByOwner(ownerId: string): Promise<Business | undefined> {
    const { data, error } = await db()
      .from("businesses")
      .select("*")
      .eq("owner_id", ownerId)
      .maybeSingle();
    if (error) throw error;
    return data ? rowToBusiness(data) : undefined;
  },

  async getBusinessById(id: string): Promise<Business | undefined> {
    const { data, error } = await db().from("businesses").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? rowToBusiness(data) : undefined;
  },

  async getBusinessByWhatsAppId(whatsappNumberId: string): Promise<Business | undefined> {
    const { data, error } = await db()
      .from("businesses")
      .select("*")
      .eq("whatsapp_number_id", whatsappNumberId)
      .maybeSingle();
    if (error) throw error;
    return data ? rowToBusiness(data) : undefined;
  },

  async createBusiness(
    data: Omit<Business, "id" | "createdAt" | "leadsThisMonth" | "onboardingComplete">,
  ): Promise<Business> {
    const row = {
      ...businessToRow(data),
      owner_id: data.ownerId,
      name: data.name,
      phone: data.phone,
      auto_reply_message: data.autoReplyMessage,
      follow_up_hours: data.followUpHours ?? 24,
      plan: data.plan ?? "free",
      leads_this_month: 0,
      onboarding_complete: false,
    };
    const { data: inserted, error } = await db().from("businesses").insert(row).select("*").single();
    if (error) throw error;
    return rowToBusiness(inserted);
  },

  async updateBusiness(id: string, patch: Partial<Business>): Promise<Business | undefined> {
    const { data, error } = await db()
      .from("businesses")
      .update(businessToRow(patch))
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? rowToBusiness(data) : undefined;
  },

  async listLeads(businessId: string, filters?: { status?: LeadStatus; source?: string }): Promise<Lead[]> {
    let query = db().from("leads").select("*").eq("business_id", businessId);
    if (filters?.status) query = query.eq("status", filters.status);
    if (filters?.source) query = query.eq("source", filters.source);
    const { data, error } = await query.order("last_interaction_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => rowToLead(r));
  },

  async getLead(id: string): Promise<Lead | undefined> {
    const { data, error } = await db().from("leads").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? rowToLead(data) : undefined;
  },

  async upsertLead(
    data: Omit<Lead, "id" | "createdAt"> & { id?: string },
  ): Promise<{ lead: Lead; isNew: boolean }> {
    const { data: existing } = await db()
      .from("leads")
      .select("*")
      .eq("business_id", data.businessId)
      .eq("phone", data.phone)
      .maybeSingle();

    if (existing) {
      const { data: updated, error } = await db()
        .from("leads")
        .update(leadToRow({ ...data, lastInteractionAt: data.lastInteractionAt ?? new Date().toISOString() }))
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw error;
      return { lead: rowToLead(updated), isNew: false };
    }

    const { data: inserted, error } = await db()
      .from("leads")
      .insert({
        ...leadToRow(data),
        business_id: data.businessId,
        contact_name: data.contactName,
        phone: data.phone,
        status: data.status ?? "new",
        source: data.source ?? "live",
        last_interaction_at: data.lastInteractionAt ?? new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) throw error;

    if (data.source === "live") {
      const biz = await this.getBusinessById(data.businessId);
      if (biz) {
        await db()
          .from("businesses")
          .update({ leads_this_month: biz.leadsThisMonth + 1 })
          .eq("id", data.businessId);
      }
    }

    return { lead: rowToLead(inserted), isNew: true };
  },

  async updateLeadStatus(id: string, status: LeadStatus): Promise<Lead | undefined> {
    const { data, error } = await db()
      .from("leads")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? rowToLead(data) : undefined;
  },

  async getStaleLeads(hours: number): Promise<Lead[]> {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    const { data, error } = await db()
      .from("leads")
      .select("*")
      .in("status", ["new", "in_progress"])
      .is("follow_up_sent_at", null)
      .lt("last_interaction_at", cutoff);
    if (error) throw error;
    return (data ?? []).map((r) => rowToLead(r));
  },

  async addMessage(data: Omit<Message, "id" | "createdAt">): Promise<Message> {
    const { data: inserted, error } = await db()
      .from("messages")
      .insert({ lead_id: data.leadId, direction: data.direction, body: data.body })
      .select("*")
      .single();
    if (error) throw error;
    return rowToMessage(inserted);
  },

  async getMessagesForLead(leadId: string): Promise<Message[]> {
    const { data, error } = await db()
      .from("messages")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => rowToMessage(r));
  },

  async listInvoices(businessId: string): Promise<Invoice[]> {
    const { data: invoices, error } = await db()
      .from("invoices")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const { data: leads } = await db().from("leads").select("id, contact_name").eq("business_id", businessId);
    const nameById = new Map((leads ?? []).map((l) => [l.id, l.contact_name as string]));
    return (invoices ?? []).map((inv) => rowToInvoice(inv, nameById.get(inv.lead_id)));
  },

  async getInvoice(id: string): Promise<Invoice | undefined> {
    const { data, error } = await db().from("invoices").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? rowToInvoice(data) : undefined;
  },

  async getInvoiceByReference(ref: string): Promise<(Invoice & { business?: Business }) | undefined> {
    const { data: inv, error } = await db()
      .from("invoices")
      .select("*")
      .or(`reference.eq.${ref},paystack_reference.eq.${ref}`)
      .maybeSingle();
    if (error) throw error;
    if (!inv) return undefined;
    const business = await this.getBusinessById(inv.business_id);
    return { ...rowToInvoice(inv), business };
  },

  async createInvoice(
    data: Omit<Invoice, "id" | "createdAt"> & { amountPaid?: number; status?: Invoice["status"] },
  ): Promise<Invoice> {
    const { data: inserted, error } = await db()
      .from("invoices")
      .insert({
        ...invoiceToRow(data),
        business_id: data.businessId,
        lead_id: data.leadId,
        reference: data.reference,
        description: data.description,
        total_amount: data.totalAmount,
        amount_paid: data.amountPaid ?? 0,
        status: data.status ?? "draft",
      })
      .select("*")
      .single();
    if (error) throw error;
    return rowToInvoice(inserted);
  },

  async updateInvoice(id: string, patch: Partial<Invoice>): Promise<Invoice | undefined> {
    const { data, error } = await db()
      .from("invoices")
      .update(invoiceToRow(patch))
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? rowToInvoice(data) : undefined;
  },

  async getUnpaidInvoicesDueSoon(hoursBeforeDue = 24): Promise<Invoice[]> {
    const now = Date.now();
    const window = hoursBeforeDue * 60 * 60 * 1000;
    const { data, error } = await db()
      .from("invoices")
      .select("*")
      .in("status", ["sent", "partial", "overdue"])
      .is("reminder_sent_at", null)
      .not("due_at", "is", null);
    if (error) throw error;
    return (data ?? [])
      .map((r) => rowToInvoice(r))
      .filter((inv) => {
        if (!inv.dueAt) return false;
        const due = new Date(inv.dueAt).getTime();
        return due > now && due - now <= window;
      });
  },

  async addPayment(data: Omit<Payment, "id">): Promise<Payment> {
    const { data: inserted, error } = await db()
      .from("payments")
      .insert({
        invoice_id: data.invoiceId,
        amount: data.amount,
        paystack_reference: data.paystackReference,
        paid_at: data.paidAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return rowToPayment(inserted);
  },

  async getPaymentsForLead(leadId: string): Promise<Payment[]> {
    const { data: invoices } = await db().from("invoices").select("id").eq("lead_id", leadId);
    const ids = (invoices ?? []).map((i) => i.id);
    if (!ids.length) return [];
    const { data, error } = await db().from("payments").select("*").in("invoice_id", ids);
    if (error) throw error;
    return (data ?? []).map((r) => rowToPayment(r));
  },

  async createImport(data: Omit<ChatImport, "id" | "createdAt">): Promise<ChatImport> {
    const { data: inserted, error } = await db()
      .from("chat_imports")
      .insert({
        business_id: data.businessId,
        file_name: data.fileName,
        status: data.status,
        leads_extracted: data.leadsExtracted ?? 0,
        raw_text: null,
      })
      .select("*")
      .single();
    if (error) throw error;
    return rowToImport(inserted);
  },

  async updateImport(id: string, patch: Partial<ChatImport>): Promise<void> {
    const row: Record<string, unknown> = {};
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.leadsExtracted !== undefined) row.leads_extracted = patch.leadsExtracted;
    const { error } = await db().from("chat_imports").update(row).eq("id", id);
    if (error) throw error;
  },

  async listImports(businessId: string): Promise<ChatImport[]> {
    const { data, error } = await db()
      .from("chat_imports")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => rowToImport(r));
  },

  async getStats(businessId: string): Promise<DashboardStats> {
    const leads = await this.listLeads(businessId);
    const invoices = await this.listInvoices(businessId);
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
  },

  seed(): void {
    /* no-op for Supabase */
  },
};
