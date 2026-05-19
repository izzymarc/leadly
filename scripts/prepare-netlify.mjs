/**
 * Before Netlify build: proxy /api/* to hosted Leadly API when LEADLY_API_URL is set.
 * Browser uses same-origin /api (empty VITE_API_URL); Netlify proxies to the backend.
 */
import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, "..");
const publicDir = join(root, "apps/web/public");
const redirectsPath = join(publicDir, "_redirects");

const apiBase = (process.env.LEADLY_API_URL || process.env.VITE_API_URL || "").replace(/\/$/, "");

mkdirSync(publicDir, { recursive: true });

const lines = [];

if (apiBase) {
  lines.push(`/api/*  ${apiBase}/api/:splat  200`);
  lines.push(`/webhooks/*  ${apiBase}/webhooks/:splat  200`);
  console.log(`Netlify will proxy /api → ${apiBase}/api`);
} else {
  console.warn(
    "LEADLY_API_URL not set — login on Netlify will fail until you host the API and set this env var.",
  );
}

writeFileSync(redirectsPath, lines.length ? `${lines.join("\n")}\n` : "");
