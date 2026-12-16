# KERVEN — Personal Knowledge & Portfolio Manager

A private admin for writing and organising notes, plus the public portfolio and
Learning Journal at `https://kerven.pages.dev/`.

> **Independent deployment:** This repository is the independent
> `vtvt-media-portfolio` copy of the KERVEN portfolio, imported from
> `hemrayevkerven6-sketch/KERVEN` at commit
> `2d449a9b26d113aee65a87bbe0953f481ad8c8d2`. The public site is deployed to
> Cloudflare Pages at `https://vtvt-media-portfolio.pages.dev/`. See
> [`ATTRIBUTION.md`](./ATTRIBUTION.md).

| Part | Stack | Where |
| --- | --- | --- |
| Public site | Astro 7 + Tailwind CSS 4 (compiled design system) | `src/`, `public/` |
| Admin | React 18 + Vite + TipTap | `admin/` |
| Backend | Supabase (Postgres, Auth, Storage, RLS) | `supabase/` |

The public design is a faithful rebuild of the live portfolio: same fonts
(Inter + Space Grotesk), brand cyan palette, header/footer, `prose` typography,
dark mode, RSS and sitemap. The Journal is generated from published notes.

---

## Priority 1 — Notes

- Unlimited create / edit / delete, autosave (900 ms debounce, `Ctrl/Cmd + S`).
- Rich text (TipTap) **and** Markdown source mode, with a preview.
- H1–H3, bold/italic/underline/strike, lists, quotes, code blocks, tables,
  links, inline images, cover photos.
- Optional learning template (What I learned → What I need to learn next).
- Status: `private` / `draft` / `published`. Only `published` is ever read by
  the public build; RLS enforces it at the database level.
- One language per note: `en`, `ru`, `tr`, `tk`, `de` (+ `ro` for the Romanian
  journal that already exists on the site).
- Full-text search (Postgres `tsvector`), status/tag filters, favourites,
  archive, recently edited ordering.
- Revision snapshots, per-note categories and tags, slug control.

### Image privacy

- Uploads go to the **private** `note-media` bucket, scoped to the owner.
- The editor renders 7-day signed URLs.
- On **publish**, every referenced image is copied to the public
  `public-media` bucket and the note HTML is rewritten to public URLs.
- Private and draft images are never served publicly.

---

## Repository layout

```
src/
  components/        Header, Footer, Journal cards, article, tag pages
  content/pages/     Portfolio page markup (home, about, experience, …)
  data/              notes.seed.json (committed) + notes.live.json (generated)
  layouts/           BaseLayout (head, meta, hreflang, OG, theme)
  lib/               site config, journal data + formatting
  pages/             Routes: /, /about, /blog, /ro/*, RSS, sitemap
admin/
  src/components/    Shell, Login, notes list/editor/toolbar
  src/lib/           Supabase client, notes + storage APIs, markdown helpers
supabase/
  migrations/        Schema, RLS policies, storage buckets
scripts/
  seed-supabase.mjs  Creates the owner account and imports the existing notes
  sync-notes.mjs     Pulls published notes into the static build
```

---

## Local development

Requirements: Node 20+, Docker Desktop, Supabase CLI.

```bash
# 1. Backend
npx supabase start          # prints API URL, anon key, service role key

# 2. Environment
cp .env.example .env.local         # PUBLIC_SUPABASE_URL / ANON_KEY
cp admin/.env.example admin/.env.local

# 3. Owner account + existing journal notes
SUPABASE_URL=http://127.0.0.1:54321 \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
node scripts/seed-supabase.mjs
# The generated password is written to admin/.seed-credentials.txt

# 4. Run
npm install && npm run dev            # public site  → http://localhost:4321
cd admin && npm install && npm run dev # admin       → http://127.0.0.1:4320
```

`npm run build` runs `scripts/sync-notes.mjs` first, so the static site always
contains the latest published notes. Without Supabase env vars the build falls
back to the committed seed notes.

---

## Using it on your phone every day

The admin is a PWA: it can be installed on the home screen and opens without
browser chrome. There are two ways to run it.

### A. Same Wi-Fi (works today, no accounts)

1. Keep the PC awake with `npx supabase start` and `npm run dev` running.
2. Put the PC's Wi-Fi address in `admin/.env.local`:

   ```env
   VITE_SUPABASE_URL=http://<PC-WIFI-IP>:54321
   VITE_PUBLIC_SITE_URL=http://<PC-WIFI-IP>:5000
   ```

3. Open `http://<PC-WIFI-IP>:4320` on the phone.
4. iPhone: Share → **Add to Home Screen**. Android: menu → **Install app**.

The address changes if the router hands out a different IP. This mode only
works while the computer is on and both devices share the network.

### B. Cloud (permanent, recommended)

Deploy the admin to Cloudflare Pages and point it at Supabase Cloud, then the
phone works from anywhere with no PC involved. See **Deployment** below.

The installed app has a **New note** shortcut that opens a blank note straight
away (`/?new=1`), and inside the app: `Ctrl/Cmd + N` new note, `Ctrl/Cmd + K`
search, `Ctrl/Cmd + S` save, `Esc` is not used (use the back arrow).

### Never losing a note

- Autosave after 900 ms, plus a forced save when you leave the editor.
- A local backup on the device on every change; if the tab crashes or the
  battery dies, the app offers to restore the unsaved version next time.
- A browser warning if you close the tab with unsaved changes.
- Failed saves keep the draft and show **Retry save**.

---

## Mobile app (iPhone)

`mobile/` is a native Expo app (SDK 58, React Native) for daily note capture.

- Notes list: search, status filters, pull to refresh.
- Markdown editor with formatting toolbar, autosave, tags, status, delete.
- Same Supabase tables and RLS as the web admin — publish here and the note
  appears in the Journal exactly like a web-published one.
- On first launch the app asks for the Supabase **Project URL** and **anon key**
  once; afterwards it goes straight to the login screen.
- Bundle identifier: `com.mroxy.kervennotes` (Expo project `@saryk/kerven-notes`).

```bash
cd mobile
npm install
npx expo start          # scan the QR with Expo Go while developing
```

Build and submit:

```bash
cd mobile
eas build --platform ios --profile production
eas submit --platform ios --profile production --latest
```

TestFlight needs an app record in App Store Connect:
**Apps → + → New App**, platform iOS, name `KERVEN Notes`, bundle ID
`com.mroxy.kervennotes`, SKU `KERVENNOTES`. Then put its Apple ID into
`mobile/eas.json` → `submit.production.ios.ascAppId`.

---

## Data model (highlights)

- `notes` — slug, language, title, excerpt, `content_html`, `content_md`,
  status, favourite/archive flags, reading time, published_at, full-text vector.
- `note_tags`, `tags`, `categories`
- `note_images`, `note_revisions`
- `projects` (+ `project_tech`, `project_images`)
- `experience`, `skills`, `profiles`

RLS summary:

- Owner (`auth.uid()`): full access to their own rows.
- Anonymous: `SELECT` only where `status = 'published'` (notes, projects) and
  public metadata (tags, categories, profile, experience, skills).
- Storage: `note-media` is owner-only; `public-media` is world-readable.

---

## Publishing flow

1. Write in the admin → autosave.
2. `Publish` → status becomes `published`, `published_at` set, images copied to
   the public bucket.
3. Rebuild the site. Either:
   - set `VITE_DEPLOY_HOOK_URL` (Cloudflare Pages deploy hook) and use
     **Rebuild site** in the admin, or
   - let the Pages project rebuild on push.
4. The note appears under `/blog/<slug>/` (`/ro/blog/<slug>/` for Romanian).

The Journal index (`/blog/`) lists notes in the five international languages
with a language filter; `/ro/blog/` lists Romanian notes.

---

## Deployment

**Site** — Cloudflare Pages project `kerven`:

- Build command: `npm run build`
- Output directory: `dist`
- Env: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`

**Admin** — Cloudflare Pages project `admin` (custom domain
`admin.kerven.pages.dev`):

- Root directory: `admin`
- Build command: `npm run build`
- Output directory: `dist`
- Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  `VITE_PUBLIC_SITE_URL=https://kerven.pages.dev`,
  optional `VITE_DEPLOY_HOOK_URL`

**Supabase Cloud** — create a project, then:

```bash
npx supabase link --project-ref <ref>
npx supabase db push
```

Then create the owner account (dashboard → Authentication, or run the seed
script against the cloud project) and disable public sign-ups.

---

## Roadmap

- [x] Rebuild the portfolio in Astro and match the live design
- [x] Data-driven Learning Journal (published only, 5-language filter, tags, RSS)
- [x] Supabase schema, RLS, storage and local stack
- [x] Admin auth, notes list, editor, autosave, template, images, publishing
- [ ] Projects, Experience, About & skills modules
- [ ] AI formatting (preview + accept/reject, never auto-save)
- [ ] Cloudflare + Supabase Cloud deployment
