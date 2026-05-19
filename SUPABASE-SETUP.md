# Supabase setup for Leadly

## 1. Create a project

1. Sign in at [supabase.com/dashboard](https://supabase.com/dashboard) with your account.
2. **New project** → name it `leadly` (or any name) → choose a region close to Nigeria (e.g. `eu-west-1`).
3. Wait until the project is **Active**.

## 2. Run database migrations

In the Supabase dashboard: **SQL Editor** → **New query**.

Run each file in order (copy/paste full contents):

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_messages_reminders.sql`
3. `supabase/migrations/003_business_profile.sql`

## 3. Copy API keys

**Project Settings** → **API**:

| Key | Use in |
|-----|--------|
| Project URL | `SUPABASE_URL` / `VITE_SUPABASE_URL` |
| `anon` `public` | `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` |
| `service_role` `secret` | `SUPABASE_SERVICE_ROLE_KEY` (API only, never in frontend) |

## 4. Configure environment files

**`apps/api/.env`**

```env
DEMO_MODE=false
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_BOOTSTRAP_EMAIL=your@email.com
SUPABASE_BOOTSTRAP_PASSWORD=your-secure-password
```

**`apps/web/.env`**

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_API_URL=http://localhost:3001
```

For production (Netlify): add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in site environment variables, then redeploy.

## 5. Create your login user

```bash
npm run supabase:bootstrap
```

This creates the bootstrap user in Supabase Auth (confirmed email).

## 6. Run locally

```bash
npm run dev:api
npm run dev:web
```

Sign in at http://localhost:5173/login with your bootstrap email and password.

## Auth modes

| `DEMO_MODE` | `SUPABASE_URL` | Behavior |
|-------------|----------------|----------|
| `true` | empty | Local JSON DB + JWT (demo@leadly.app) |
| `false` | set | Supabase Auth + PostgreSQL |

## Security

- Never commit `.env` files or share the **service_role** key.
- Rotate any password that was shared in chat or tickets.
