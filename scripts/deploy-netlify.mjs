/**
 * Deploy apps/web/dist to Netlify (file-digest method).
 * https://docs.netlify.com/api/get-started/#file-digest-method
 *
 * Usage: NETLIFY_AUTH_TOKEN=xxx node scripts/deploy-netlify.mjs
 */
import { createHash } from "crypto";
import { existsSync } from "fs";
import { readdir, readFile } from "fs/promises";
import { join, relative } from "path";

const SITE_ID = "f796a809-8df3-47f1-bf0e-448150ce004e";
const SITE_URL = "https://leadly-app.netlify.app";
const DIST = "apps/web/dist";
const TOKEN = process.env.NETLIFY_AUTH_TOKEN;

if (!TOKEN) {
  console.error("Set NETLIFY_AUTH_TOKEN");
  process.exit(1);
}

if (!existsSync(join(DIST, "index.html"))) {
  console.error(`Missing ${DIST}/index.html — run: npm run build -w @leadly/web`);
  process.exit(1);
}

if (!process.env.LEADLY_API_URL && !process.env.VITE_API_URL) {
  console.warn(
    "Warning: LEADLY_API_URL not set — deploy will not proxy /api. Login on Netlify will 404 until API is hosted.",
  );
}

async function walk(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(p, base)));
    else files.push(relative(base, p).replace(/\\/g, "/"));
  }
  return files;
}

function sha1(buffer) {
  return createHash("sha1").update(buffer).digest("hex");
}

function encodePath(relPath) {
  return relPath.split("/").map(encodeURIComponent).join("/");
}

const headers = { Authorization: `Bearer ${TOKEN}` };

const paths = await walk(DIST);
const files = {};
const shaToPath = new Map();
const buffers = new Map();

for (const p of paths) {
  const buf = await readFile(join(DIST, p));
  const hash = sha1(buf);
  const apiPath = `/${p}`;
  files[apiPath] = hash;
  shaToPath.set(hash, p);
  buffers.set(p, buf);
}

console.log(`Creating deploy with ${paths.length} files...`);
const createRes = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}/deploys`, {
  method: "POST",
  headers: { ...headers, "Content-Type": "application/json" },
  body: JSON.stringify({ files }),
});
if (!createRes.ok) throw new Error(`Create deploy failed: ${await createRes.text()}`);

const deploy = await createRes.json();
console.log("Deploy ID:", deploy.id);
console.log("Initial state:", deploy.state);

const required = deploy.required ?? [];
if (required.length === 0) {
  console.log("All files already on Netlify CDN — skipping uploads.");
} else {
  console.log(`Uploading ${required.length} file(s)...`);
  for (const hash of required) {
    const p = shaToPath.get(hash);
    if (!p) throw new Error(`Unknown required hash: ${hash}`);
    const up = await fetch(
      `https://api.netlify.com/api/v1/deploys/${deploy.id}/files/${encodePath(p)}`,
      {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/octet-stream" },
        body: buffers.get(p),
      },
    );
    if (!up.ok) throw new Error(`Upload /${p} failed: ${await up.text()}`);
    console.log("  ✓", p);
  }
}

console.log("Publishing...");
const deployId = deploy.id;
for (let i = 0; i < 60; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  const st = await fetch(`https://api.netlify.com/api/v1/deploys/${deployId}`, { headers });
  const d = await st.json();
  process.stdout.write(`\r  state: ${d.state}          `);
  if (d.state === "ready") {
    console.log(`\n\n✓ Live: ${SITE_URL}`);
    process.exit(0);
  }
  if (d.state === "error") {
    console.error(`\n\n✗ ${d.error_message ?? "Deploy failed"}`);
    process.exit(1);
  }
}
console.error(`\n\nTimed out. Check: https://app.netlify.com/projects/leadly-app/deploys/${deployId}`);
process.exit(1);
