/**
 * One-time Supabase setup: verify connection and create bootstrap user.
 *
 * Required env (in apps/api/.env or shell):
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   SUPABASE_BOOTSTRAP_EMAIL
 *   SUPABASE_BOOTSTRAP_PASSWORD
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, "..");

function loadEnvFile(relPath) {
  try {
    const text = readFileSync(join(root, relPath), "utf-8");
    for (const line of text.split("\n")) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
    }
  } catch {
    /* optional */
  }
}

loadEnvFile("apps/api/.env");

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SUPABASE_BOOTSTRAP_EMAIL;
const password = process.env.SUPABASE_BOOTSTRAP_PASSWORD;

if (!url || !serviceKey) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in apps/api/.env");
  process.exit(1);
}

if (!email || !password) {
  console.error("Set SUPABASE_BOOTSTRAP_EMAIL and SUPABASE_BOOTSTRAP_PASSWORD");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: list, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listErr) {
  console.error("Cannot reach Supabase:", listErr.message);
  console.error("\n1. Create a project at https://supabase.com/dashboard");
  console.error("2. Run SQL files in supabase/migrations/ via SQL Editor");
  console.error("3. Copy Project URL + service_role key into apps/api/.env");
  process.exit(1);
}

const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
if (existing) {
  console.log(`User already exists: ${email} (${existing.id})`);
} else {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) {
    console.error("Create user failed:", error.message);
    process.exit(1);
  }
  console.log(`Created user: ${email} (${data.user.id})`);
}

console.log("\nNext:");
console.log("- Set DEMO_MODE=false in apps/api/.env");
console.log("- Set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in apps/web/.env");
console.log("- Restart API and web dev servers");
