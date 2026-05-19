import { useEffect, useState } from "react";
import { PLAN_LIMITS, type PlanTier } from "@leadly/shared";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { PageHeader } from "../components/PageHeader";

const PLAN_META: Record<PlanTier, { price: string; label: string }> = {
  free: { price: "₦0", label: "Free" },
  growth: { price: "₦5,000/mo", label: "Growth" },
  pro: { price: "₦12,000/mo", label: "Pro" },
};

export default function Settings() {
  const { business, refresh } = useAuth();
  const [autoReply, setAutoReply] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [reminder, setReminder] = useState("");
  const [dialogKey, setDialogKey] = useState("");
  const [waId, setWaId] = useState("");
  const [plan, setPlan] = useState<PlanTier>("growth");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setAutoReply(business.autoReplyMessage);
      setFollowUp(business.followUpMessage ?? "");
      setReminder(business.paymentReminderMessage ?? "");
      setDialogKey(business.dialogApiKey ?? "");
      setWaId(business.whatsappNumberId ?? "");
      setPlan(business.plan);
    }
  }, [business]);

  async function save() {
    setSaving(true);
    await api.updateBusiness({
      autoReplyMessage: autoReply,
      followUpMessage: followUp,
      paymentReminderMessage: reminder,
      dialogApiKey: dialogKey || undefined,
      whatsappNumberId: waId || undefined,
      plan,
    });
    await refresh();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="page">
      <PageHeader title="Settings" subtitle="WhatsApp, messaging, and your plan" />

      <section className="card form-stack settings-section">
        <h2>Plan</h2>
        <p className="meta-text">Choose the tier that fits your business volume.</p>
        {(["free", "growth", "pro"] as const).map((p) => (
          <label key={p} className="radio-row">
            <input type="radio" name="plan" checked={plan === p} onChange={() => setPlan(p)} />
            <span>
              <strong>
                {PLAN_META[p].label} — {PLAN_META[p].price}
              </strong>
              <br />
              <small>{PLAN_LIMITS[p].features.join(" · ")}</small>
            </span>
          </label>
        ))}
      </section>

      <section className="card form-stack settings-section">
        <h2>WhatsApp (360Dialog)</h2>
        <p className="meta-text">Connect your Business API credentials.</p>
        <label>
          Phone number ID
          <input value={waId} onChange={(e) => setWaId(e.target.value)} placeholder="From Meta Business Suite" />
        </label>
        <label>
          API key
          <input value={dialogKey} onChange={(e) => setDialogKey(e.target.value)} type="password" placeholder="••••••••" />
        </label>
      </section>

      <section className="card form-stack settings-section">
        <h2>Automated messages</h2>
        <p className="meta-text">Templates sent on new leads, follow-ups, and payment reminders.</p>
        <label>
          Auto-reply
          <textarea value={autoReply} onChange={(e) => setAutoReply(e.target.value)} rows={3} placeholder="Thanks for reaching out! …" />
        </label>
        <label>
          Follow-up (24h)
          <textarea value={followUp} onChange={(e) => setFollowUp(e.target.value)} rows={3} placeholder="Hi! Just checking in…" />
        </label>
        <label>
          Payment reminder
          <textarea value={reminder} onChange={(e) => setReminder(e.target.value)} rows={3} placeholder="Friendly reminder about your invoice…" />
        </label>
      </section>

      <button type="button" className="btn btn-primary full-width" onClick={save} disabled={saving}>
        {saved ? "Saved" : saving ? "Saving…" : "Save settings"}
      </button>
    </div>
  );
}
