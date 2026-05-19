import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { IconUpload } from "../components/Icons";
import { PageHeader } from "../components/PageHeader";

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
      <PageHeader
        title="Import chats"
        subtitle="Upload exported WhatsApp .txt files to recover buried leads"
      />

      <div className="card form-stack">
        <label>
          Your name in chats
          <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Amaka" />
        </label>

        <label className="file-upload">
          <span className="file-upload-icon" aria-hidden>
            <IconUpload />
          </span>
          <span className="file-upload-title">Drop or choose .txt files</span>
          <span className="meta-text">WhatsApp → Chat → More → Export chat</span>
          <span className="btn btn-secondary">Browse files</span>
          <input
            type="file"
            accept=".txt"
            multiple
            hidden
            onChange={(e) => void handleFiles(e.target.files)}
          />
        </label>
      </div>

      {status === "loading" && (
        <div className="card processing-card">
          <div className="spinner spinner-sm" />
          <p>Extracting leads with AI…</p>
        </div>
      )}

      {message && (
        <p className={`card ${status === "error" ? "error-card" : "success-card"}`}>{message}</p>
      )}

      {imported > 0 && (
        <Link to="/leads?source=imported" className="btn btn-primary full-width">
          View imported leads ({imported})
        </Link>
      )}

      <div className="tip-card">
        <strong>Why import?</strong>
        <p>
          The WhatsApp API only captures new messages. Importing past chats unlocks months of
          conversations — and revenue — on day one.
        </p>
      </div>
    </div>
  );
}
