# Host the Leadly API (required for Netlify login)

The Netlify site is **frontend only**. Sign-in calls `/api/auth/login`, which must reach a running Leadly API.

## Option A — Render (recommended, free tier)

### One-click deploy

1. Open **[Deploy Leadly on Render](https://render.com/deploy?repo=https://github.com/izzymarc/leadly)** (sign in with your Render account).
2. Click **Approve** to create services from `render.yaml`.
3. Wait for **leadly-api** to show **Live** and copy its URL (e.g. `https://leadly-api-xxxx.onrender.com`).

### Manual deploy

1. Push this repo to GitHub (already done).
2. Go to [render.com](https://render.com) → **New** → **Blueprint** or **Web Service**.
3. Connect repo `izzymarc/leadly` and use `render.yaml`, or manually:
   - **Build:** `npm install && npm run build -w @leadly/api`
   - **Start:** `npm run start -w @leadly/api`
   - **Env:** `DEMO_MODE=true`, `WEB_APP_URL=https://leadly-app.netlify.app`
4. After deploy, copy the service URL (e.g. `https://leadly-api.onrender.com`).

## Connect Netlify to the API

In [Netlify](https://app.netlify.com) → **leadly-app** → **Site configuration** → **Environment variables**:

| Variable | Value |
|----------|--------|
| `LEADLY_API_URL` | `https://your-api.onrender.com` (no trailing slash) |

Trigger **Deploys** → **Clear cache and deploy site** (or run locally):

```powershell
$env:LEADLY_API_URL = "https://your-api.onrender.com"
$env:NETLIFY_AUTH_TOKEN = "your-token"
.\deploy-netlify.ps1
```

## Option B — Local demo only

```bash
npm run dev:api   # :3001
npm run dev:web   # :5173
```

Use `demo@leadly.app` / `demo1234` at http://localhost:5173/login

## Verify API

```bash
curl https://your-api.onrender.com/api/health
```

Should return `{"ok":true,"service":"leadly-api","demoMode":true}`.
