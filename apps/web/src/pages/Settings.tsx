import { useEffect, useState } from "react";
import { PLAN_LIMITS, type PlanTier } from "@leadly/shared";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Settings() {
  const { business, refresh } = useAuth();
  const [autoReply, setAutoReply] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [reminder, setReminder] = useState("");
  const [dialogKey, setDialogKey] = useState("");
  const [waId, setWaId] = useState("");
  const [plan, setPlan] = useState<PlanTier>("growth");
  const [saved, setSaved] = useState(false);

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
    await api.updateBusiness({
      autoReplyMessage: autoReply,
      followUpMessage: followUp,
      paymentReminderMessage: reminder,
      dialogApiKey: dialogKey || undefined,
      whatsappNumberId: waId || undefined,
      plan,
    });
    await refresh();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="page">
      <h1>Settings</h1>

      <section className="card form-stack">
        <h2>Plan</h2>
        {(["free", "growth", "pro"] as const).map((p) => (
          <label key={p} className="radio-row">
            <input type="radio" name="plan" checked={plan === p} onChange={() => setPlan(p)} />
            <span>
              <strong>{p}</strong> — {p === "free" ? "₦0" : p === "growth" ? "₦5,000/mo" : "₦12,000/mo"}
              <br />
              <small>{PLAN_LIMITS[p].features.join(", ")}</small>
            </span>
          </label>
        ))}
      </section>

      <section className="card form-stack">
        <h2>WhatsApp (360Dialog)</h2>
        <label>Phone number ID<input value={waId} onChange={(e) => setWaId(e.target.value)} /></label>
        <label>API key<input value={dialogKey} onChange={(e) => setDialogKey(e.target.value)} type="password" /></label>
      </section>

      <section className="card form-stack">
        <h2>Messages</h2>
        <label>Auto-reply<textarea value={autoReply} onChange={(e) => setAutoReply(e.target.value)} rows={3} /></label>
        <label>Follow-up (24h)<textarea value={followUp} onChange={(e) => setFollowUp(e.target.value)} rows={3} /></label>
        <label>Payment reminder<textarea value={reminder} onChange={(e) => setReminder(e.target.value)} rows={3} /></label>
      </section>

      <button type="button" className="btn btn-primary full-width" onClick={save}>
        {saved ? "Saved ✓" : "Save settings"}
      </button>
    </div>
  );
}
