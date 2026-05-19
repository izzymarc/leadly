# Leadly

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/izzymarc/leadly)

**Turn your WhatsApp into a business machine** — for Nigerian SMEs.

Lead capture · Auto-reply · Follow-ups · Invoicing · Paystack payments · Revenue dashboard · WhatsApp chat import

## Run locally (demo mode)

Requires **Node.js 20+**.

```bash
npm install
npm run dev:api   # http://localhost:3001
npm run dev:web   # http://localhost:5173
```

**Demo account:** `demo@leadly.app` / `demo1234`

Demo mode uses a local JSON database (`apps/api/data/db.json`) — no Supabase required.

## Product architecture

| Layer | Tech |
|-------|------|
| Landing + dashboard | React (Vite), mobile-first |
| API + webhooks | Node.js, Express |
| Database (production) | Supabase PostgreSQL |
| WhatsApp | 360Dialog Business API |
| Payments | Paystack |

### Owner experience

- **Customers** — normal WhatsApp DM, zero friction
- **Owner day-to-day** — WhatsApp commands + notifications
- **Owner setup & analytics** — web app at leadly.io

### WhatsApp commands (owner)

```
/invoice 85000 Catering for 30 guests
/deposit 40000 Catering for 30 guests
/status
```

## MVP features

| Feature | Status |
|---------|--------|
| Lead capture + auto-reply | ✅ |
| Owner new-lead alerts | ✅ |
| 24h follow-up automation | ✅ (cron job) |
| Lead tagging (New / In Progress / Converted / Lost) | ✅ |
| Invoice + Paystack payment link | ✅ |
| Partial / deposit payments | ✅ |
| Payment notifications + auto-receipt | ✅ |
| Revenue dashboard | ✅ |
| WhatsApp chat import (.txt) | ✅ |
| Bulk chat import | ✅ |
| Customer history | ✅ |
| Payment reminders | ✅ (cron job) |
| Plan tiers (Free / Growth / Pro) | ✅ |

## Production setup

See **[SUPABASE-SETUP.md](./SUPABASE-SETUP.md)** for database + auth configuration.

1. Run SQL migrations in `supabase/migrations/`
2. Set `DEMO_MODE=false` and Supabase keys in `apps/api/.env` (see `SUPABASE-SETUP.md`)
3. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL` in `apps/web/.env`
4. Register webhooks:
   - WhatsApp: `https://your-api/webhooks/whatsapp`
   - Paystack: `https://your-api/webhooks/paystack`
5. Schedule cron jobs:
   - `POST /internal/jobs/follow-up` (hourly)
   - `POST /internal/jobs/payment-reminders` (daily)
   - Header: `x-job-secret: YOUR_INTERNAL_JOB_SECRET`

## Project structure

```
apps/api/       Backend, webhooks, jobs, local store
apps/web/       React app (landing, auth, dashboard)
packages/shared Types and constants
supabase/       PostgreSQL migrations + RLS
```

## Pricing (from PRD)

| Plan | Price | Highlights |
|------|-------|------------|
| Free | ₦0 | 20 leads/mo, auto-reply |
| Growth | ₦5,000/mo | Unlimited leads, payments, dashboard |
| Pro | ₦12,000/mo | + history, reminders, analytics |

+ **0.8%** transaction fee on payments

---

Leadly PRD v1.0 — May 2026
