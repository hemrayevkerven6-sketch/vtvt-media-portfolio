# KERVEN — cloud setup (10 minutes)

Right now everything runs on your PC: the site, the admin, and the database.
That means the phone app only works while the PC is on and both are on the same
Wi-Fi. Moving the database to Supabase Cloud fixes that permanently.

You do the account steps below once; I can do the rest.

---

## 1. Create the Supabase project

1. Go to **https://supabase.com/dashboard** and sign in (GitHub or email).
2. **New project**:
   - Name: `kerven`
   - Database password: choose a strong one and keep it safe
   - Region: **Frankfurt (eu-central-1)** — closest to Romania
   - Plan: Free
3. Wait ~2 minutes for provisioning.

## 2. Copy two values

Dashboard → **Project Settings → API**:

| Value | Where it goes |
| --- | --- |
| **Project URL** (`https://xxxx.supabase.co`) | `PUBLIC_SUPABASE_URL` / `VITE_SUPABASE_URL` / app Connect screen |
| **anon public** key | `PUBLIC_SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` / app Connect screen |

Never share the **service_role** key in chat. If I need it, put it in a local
`.env` file or in Supabase secrets.

## 3. Create the tables

Dashboard → **SQL Editor** → **New query** → paste the whole contents of:

```
supabase/migrations/20261102000000_init.sql
```

→ **Run**. It creates the notes, tags, projects, experience and skills tables,
the row-level-security policies and the two storage buckets.

## 4. Create your owner account

Dashboard → **Authentication → Users → Add user**:

- Email: your email
- Password: your password
- ✅ **Auto Confirm User**

Then **Authentication → Sign In / Providers → Email**: turn off
**Allow new users to sign up** so nobody else can register.

## 5. Point the app and the site at the cloud project

In the iPhone app: **Settings → Change server**, then enter the Project URL and
the anon key. Sign in with the account from step 4.

On the PC, update these files and I will rebuild:

```env
# .env.local
PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJ...

# admin/.env.local
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_PUBLIC_SITE_URL=https://kerven.pages.dev
```

## 6. Deploy (optional, I can do it)

- **Cloudflare Pages** → project `kerven` (site) and `admin` (admin app).
- **Deploy hook** → copy the URL into `VITE_DEPLOY_HOOK_URL` so the
  **Rebuild site** button publishes notes to the public journal.

---

## What changes after this

| | Before (now) | After cloud |
| --- | --- | --- |
| Phone app | only at home, PC on | anywhere |
| Admin | only at home | anywhere |
| Journal update | manual rebuild | publish + rebuild button |

The existing 3 journal notes can be copied to the cloud project with
`node scripts/seed-supabase.mjs` (I will run it once the project exists).
