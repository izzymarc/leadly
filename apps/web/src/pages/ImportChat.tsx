import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

export default function ImportChat() {
  const [ownerName, setOwnerName] = useState("Amaka");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [imported, setImported] = useState(0);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setStatus("loading");
    setMessage("");
    try {
      if (files.length === 1) {
        const file = files[0];
        const rawText = await file.text();
        const data = await api.importChat({ fileName: file.name, rawText, ownerNameHint: ownerName });
        setMessage(`Imported ${data.lead.contactName}: ${data.lead.recommendedAction ?? "Ready to follow up"}`);
        setImported(1);
      } else {
        const fileData = await Promise.all(
          Array.from(files).map(async (f) => ({
            fileName: f.name,
            rawText: await f.text(),
          })),
        );
        const data = await api.importBulk({ files: fileData, ownerNameHint: ownerName });
        setImported(data.imported);
        setMessage(`Imported ${data.imported} of ${files.length} chats`);
      }
      setStatus("done");
    } catch (e) {
      setStatus("error");
      setMessage(e instanceof Error ? e.message : "Import failed");
    }
  }

  return (
    <div className="page">
      <h1>Import WhatsApp chats</h1>
      <p className="subtitle">
        Export chats from WhatsApp (More → Export chat), then upload .txt files here.
      </p>

      <div className="card form-stack">
        <label>
          Your name in chats
          <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Amaka" />
        </label>
        <label className="file-upload">
          <span className="btn btn-secondary">Choose .txt files</span>
          <input
            type="file"
            accept=".txt"
            multiple
            hidden
            onChange={(e) => void handleFiles(e.target.files)}
          />
        </label>
      </div>

      {status === "loading" && <p>Processing with AI extraction…</p>}
      {message && (
        <p className={`card ${status === "error" ? "error-card" : "success-card"}`}>{message}</p>
      )}
      {imported > 0 && (
        <Link to="/leads?source=imported" className="btn btn-primary full-width">
          View imported leads
        </Link>
      )}

      <div className="tip-card">
        <strong>Why import?</strong>
        <p>WhatsApp API only captures new messages. Import unlocks months of buried leads on day one.</p>
      </div>
    </div>
  );
}
