# SignedSeal

**SignedSeal** is a production-minded **scaffold** for a DocuSign-style product: upload PDFs, invite signers, track document status, keep an audit trail, and expose a public signing experience—all wired to **Supabase** (Postgres auth, database, and file storage) and **Next.js 14** (App Router).

The UI is intentionally **minimal and professional** (legal / fintech): deep navy as the primary brand tone, **emerald** accents, and shadcn-style components.

---

## Table of contents

1. [What you get](#what-you-get)
2. [Tech stack](#tech-stack)
3. [How it fits together](#how-it-fits-together)
4. [Project structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Local setup (step by step)](#local-setup-step-by-step)
7. [Environment variables](#environment-variables)
8. [Supabase: database](#supabase-database)
9. [Supabase: authentication](#supabase-authentication)
10. [Supabase: storage](#supabase-storage)
11. [Application routes](#application-routes)
12. [Auth and middleware](#auth-and-middleware)
13. [Document lifecycle and status](#document-lifecycle-and-status)
14. [Signing flow (public links)](#signing-flow-public-links)
15. [Audit log](#audit-log)
16. [Scripts](#scripts)
17. [Production build](#production-build)
18. [Deployment](#deployment)
19. [Troubleshooting](#troubleshooting)
20. [Security and compliance notes](#security-and-compliance-notes)
21. [What is stubbed / suggested next steps](#what-is-stubbed--suggested-next-steps)
22. [Repository and first push to GitHub](#repository-and-first-push-to-github)

---

## What you get

| Area | Behavior |
|------|----------|
| **Marketing** | Landing page with hero, feature blocks, and CTA. |
| **Auth** | Email + password via Supabase: sign up, sign in, forgot password, password reset after email link. |
| **Session** | Cookie-based session refresh in **middleware**; protected app sections require a logged-in user. |
| **Documents** | List on dashboard; create with PDF upload; detail view with signers and audit entries. |
| **Signers** | Add emails (and optional names) when creating a document; each signer gets a unique **`signing_token`** for `/sign/[token]`. |
| **Invites** | **Stubbed**: server logs a console message with the signing URL (no transactional email yet). |
| **Signing** | Public page: type name + accept; backend RPC updates signer + document + audit. |
| **Database** | SQL schema + RLS + two RPCs for anonymous signing. |

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | **Next.js 14** (App Router), **React 18**, **TypeScript** |
| Backend / data | **Supabase** — Auth (`auth.users`), Postgres (`public.*`), Storage (PDFs) |
| Server ↔ Supabase | **`@supabase/ssr`** — cookie-aware clients for middleware, Server Components, Route Handlers, and browser |
| Styling | **Tailwind CSS** + **tailwindcss-animate** |
| UI primitives | **shadcn/ui-style** components (Radix + `class-variance-authority` + `lucide-react`) |
| Validation / forms | Native forms + React state; server actions for document creation |

---

## How it fits together

```mermaid
flowchart LR
  subgraph Browser
    A[Next.js pages]
  end
  subgraph Edge
    M[Middleware: refresh session + gate routes]
  end
  subgraph Supabase
    Auth[GoTrue Auth]
    DB[(Postgres + RLS)]
    Storage[Storage: documents bucket]
  end
  A --> M
  M --> Auth
  A --> DB
  A --> Storage
```

- **Middleware** runs on most requests: it creates a Supabase server client bound to request cookies, calls `getUser()` (which refreshes the session when needed), then either allows the request or redirects (e.g. unauthenticated users away from `/dashboard` and `/documents`).
- **Server Components** and **server actions** use `lib/supabase/server.ts` to read/write data as the **current user** (subject to RLS).
- **Client Components** use `lib/supabase.ts` (browser client) for interactive auth forms and sign-out.
- **Public signing** uses **RPCs** (`SECURITY DEFINER`) so anonymous callers can load signer context and complete a signature without owning the document—while normal table access stays locked down by RLS.

---

## Project structure

```
SignedSeal/
├── app/
│   ├── (auth)/                 # Auth layout (centered card)
│   │   ├── login/              # /login (+ login-form + Suspense for searchParams)
│   │   ├── signup/             # /signup
│   │   └── forgot-password/    # /forgot-password
│   ├── (dashboard)/            # Shell with top nav
│   │   ├── dashboard/          # /dashboard — document list
│   │   └── documents/
│   │       ├── new/            # /documents/new — upload + signers
│   │       └── [id]/           # /documents/[id] — detail, audit, links
│   ├── auth/callback/route.ts # OAuth / PKCE code exchange → session cookies
│   ├── sign/[token]/           # Public signing UI + server actions
│   ├── reset-password/         # Set new password after recovery email
│   ├── layout.tsx              # Root layout, fonts, globals
│   ├── page.tsx                # Marketing landing
│   ├── globals.css             # CSS variables (navy / emerald theme)
│   └── not-found.tsx
├── components/
│   ├── dashboard-nav.tsx
│   └── ui/                     # Button, Card, Input, Label, Badge, etc.
├── lib/
│   ├── supabase.ts             # Re-exports browser `createClient`
│   ├── supabase/client.ts    # Browser Supabase client
│   ├── supabase/server.ts    # Server Supabase client (cookies)
│   ├── utils.ts                # `cn()` for class names
│   └── audit.ts                # Helper to insert `audit_log` rows
├── middleware.ts               # Session refresh + route protection
├── types/                      # Shared TS types (documents, signers, etc.)
├── utils/                      # e.g. `date.ts` formatting helpers
├── supabase/
│   └── schema.sql              # DDL, trigger, RLS, RPCs — run in Supabase SQL Editor
├── .env.local.example
├── components.json             # shadcn-style path aliases (optional for CLI)
└── next.config.mjs             # e.g. serverActions body size for PDF uploads
```

---

## Prerequisites

- **Node.js 18+** (LTS recommended)
- **npm** (or use your preferred package manager and translate commands)
- A **Supabase** project (free tier is fine for development)

---

## Local setup (step by step)

### 1. Install dependencies

From the project root:

```bash
npm install
```

If you see **permission errors** related to the global npm cache (for example root-owned files under `~/.npm`), use a project-local cache:

```bash
export NPM_CONFIG_CACHE=./.npm-cache
npm install
```

Long-term fix on your machine: repair ownership of `~/.npm` (see npm’s error message) so future installs work without this workaround.

### 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and fill in values from Supabase (**Project Settings → API**). See [Environment variables](#environment-variables) for full detail.

### 3. Apply the database schema

Open Supabase **SQL Editor**, paste the contents of **`supabase/schema.sql`**, and run it once. If something fails (e.g. trigger already exists), read the error, adjust, or run sections idempotently—see [Supabase: database](#supabase-database).

### 4. Create the Storage bucket

Create bucket **`documents`** and configure access as described in [Supabase: storage](#supabase-storage).

### 5. Configure Auth URLs

In Supabase **Authentication → URL configuration**, set Site URL and Redirect URLs as in [Supabase: authentication](#supabase-authentication).

### 6. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create an account, confirm email if required, then try **New document** with a small PDF.

---

## Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | **Yes** | Project URL, e.g. `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Yes** | Public **anon** key (safe in browser; RLS enforces access) |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Base URL of **this** app. Used when the server **logs stubbed invite links** so the URL matches your environment (local vs staging vs production). |

**Notes:**

- Only **`NEXT_PUBLIC_*`** variables are exposed to the browser bundle. Never put the **service role** key in `NEXT_PUBLIC_*` variables.
- This scaffold does **not** require the service role for normal operation. If you add admin scripts or bypass RLS, use server-only env vars (no `NEXT_PUBLIC_` prefix) and never commit them.

---

## Supabase: database

### Applying `schema.sql`

1. Supabase Dashboard → **SQL Editor** → New query.
2. Paste **`supabase/schema.sql`**.
3. Run.

The script is written to be re-runnable in parts where possible (`if not exists`, `create or replace`), but triggers and policies may need manual adjustment if you already ran an older version.

### Tables (overview)

| Table | Role |
|-------|------|
| **`public.users`** | Profile row per `auth.users` id (email, name, avatar). **Not** the same as `auth.users`—it mirrors identity for foreign keys and app queries. Populated by trigger on new signups. |
| **`public.documents`** | One row per envelope: owner, title, **`status`**, **`file_url`**, timestamps. |
| **`public.signers`** | Recipients: email, optional name, **`signing_token`** (unique), **`status`**, **`signed_at`**. |
| **`public.audit_log`** | Append-only style events: **`action`**, **`actor`**, **`timestamp`**, linked to **`document_id`**. |

### Extra column: `signing_token`

The product spec listed signers as `email`, `name`, `signed_at`, `status`. The app adds **`signing_token`** (unique) so each recipient has an unguessable URL segment for **`/sign/[token]`** without exposing internal UUIDs in query strings.

### Row Level Security (RLS)

RLS is **enabled** on these tables. Typical rules:

- Authenticated users can read/update their **own** `public.users` row (`id = auth.uid()`).
- **Documents**: full CRUD only when **`owner_id = auth.uid()`**.
- **Signers** and **audit_log**: readable/writable only when linked to a document the user owns.

Anonymous users **cannot** arbitrarily read `signers` or `documents` for someone else’s data; public access goes through **RPCs** below.

### RPC functions (public signing)

| Function | Who can call | Purpose |
|----------|----------------|---------|
| **`get_signer_by_token(text)`** | `anon`, `authenticated` | Returns signer + document fields for the public signing page. **`SECURITY DEFINER`** with a narrow `WHERE signing_token = $1`. |
| **`complete_signing(text, text)`** | `anon`, `authenticated` | Marks signer signed, writes audit rows, sets document **`completed`** when no pending signers remain. **`SECURITY DEFINER`**. |

Granting **`EXECUTE`** to **`anon`** is intentional so signers do not need accounts. Keep these functions **strict** (only touch rows matching the token).

---

## Supabase: authentication

### Providers

This app uses **email + password** via Supabase Auth. You can enable additional providers later in **Authentication → Providers**.

### Site URL and redirects

Under **Authentication → URL configuration**:

- **Site URL**: your canonical app URL (e.g. `http://localhost:3000` in dev, or `https://your-domain.com` in prod).
- **Redirect URLs**: allow at least:
  - `http://localhost:3000/auth/callback`
  - `https://your-production-domain/auth/callback`

The route **`app/auth/callback/route.ts`** exchanges `?code=` from the email link for a session and sets cookies. Optional query **`next=`** sends the user somewhere after login (for example **`/reset-password`** after a password recovery link).

### Email confirmation

If **Confirm email** is enabled, new users must click the link in their inbox before sessions behave as expected. For faster local iteration, you can disable confirmation in Supabase Auth settings (development only).

### Forgot password

**Forgot password** calls `resetPasswordForEmail` with `redirectTo` pointing at **`/auth/callback?next=/reset-password`**. Ensure that URL pattern is allowed in Redirect URLs. The **`/reset-password`** page then calls `updateUser({ password })` once the user has a valid recovery session.

---

## Supabase: storage

### Bucket name

Create a bucket named **`documents`**.

### Public vs private

The scaffold uses **`getPublicUrl`** after upload and stores that URL in **`documents.file_url`**.

- **Public bucket**: simplest for demos; anyone with the URL can fetch the PDF (still hard to guess if URLs are not leaked).
- **Private bucket**: better for real deployments; switch to **signed URLs** with a short TTL when serving downloads, and avoid storing long-lived public URLs in the database.

### Object path convention

Uploads use:

```text
{owner_user_id}/{uuid}.pdf
```

So objects are naturally partitioned per account. Add **Storage policies** that allow:

- `INSERT` / `SELECT` (and optionally `DELETE`) only under `documents/{auth.uid()}/...` for authenticated users.

Exact policy SQL depends on whether the bucket is public or private; start from [Supabase Storage docs](https://supabase.com/docs/guides/storage).

### Upload size

**`next.config.mjs`** sets **`experimental.serverActions.bodySizeLimit`** to **10mb** so PDFs can be posted through server actions. Adjust if you need larger files (and consider direct-to-storage uploads for very large files).

---

## Application routes

| Path | Access | Description |
|------|--------|-------------|
| `/` | Public | Marketing landing. |
| `/login`, `/signup`, `/forgot-password` | Public (logged-in users redirected to `/dashboard`) | Auth forms. |
| `/auth/callback` | Public | Supabase OAuth/PKCE callback. |
| `/reset-password` | Public | New password after recovery (needs valid session from email flow). |
| `/dashboard` | **Protected** | Document list with status badges. |
| `/documents/new` | **Protected** | Upload PDF, add signers, create document + audit entries. |
| `/documents/[id]` | **Protected** | Detail: signers, signing links, audit log. |
| `/sign/[token]` | **Public** | Recipient signing experience (no app account required). |

---

## Auth and middleware

**File:** `middleware.ts`

1. Builds a Supabase server client with cookie get/set on the **response** so refreshed tokens persist.
2. Calls **`getUser()`** to validate/refresh the session.
3. **Protected prefixes:** `/dashboard`, `/documents` — if no user, redirect to **`/login?redirect=...`**.
4. If **already logged in** and visiting **`/login`**, **`/signup`**, or **`/forgot-password`**, redirect to **`/dashboard`** to avoid confusing loops.

**Matcher** excludes static assets (`_next`, images, `favicon.ico`).

---

## Document lifecycle and status

| Status | Meaning in this scaffold |
|--------|---------------------------|
| **`draft`** | Document created **without** signers (or you could extend logic so drafts are explicitly “not sent”). |
| **`pending`** | At least one signer exists; invitations are stubbed to the console. |
| **`completed`** | All signers for that document have **`status = signed`** (enforced in **`complete_signing`** RPC). |

When you add signers on **New document**, the server sets **`pending`** if there is at least one email; otherwise **`draft`**.

---

## Signing flow (public links)

1. Owner creates signers; each row gets a unique **`signing_token`**.
2. Stubbed “invite” logs:  
   `{NEXT_PUBLIC_SITE_URL}/sign/{signing_token}`  
   (default `http://localhost:3000` if unset).
3. Recipient opens **`/sign/[token]`**:
   - Server calls **`get_signer_by_token`**.
   - Client submits name + **Accept** → server action calls **`complete_signing`**.
4. RPC updates signer, appends **`audit_log`**, and may set the document to **`completed`**.

---

## Audit log

The app records events such as:

- Document creation
- Signer invite (stub)
- Send for signature (when signers exist)
- Signer completion and document completion (via RPC)

**Implementation detail:** `lib/audit.ts` inserts rows using the **authenticated** server client (subject to RLS). RPC **`complete_signing`** inserts additional rows as the **definer**—appropriate for system-level events.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js in development (hot reload). |
| `npm run build` | Production build (typecheck + lint + static generation where applicable). |
| `npm run start` | Serve the production build locally. |
| `npm run lint` | Run ESLint (Next.js config). |

---

## Production build

```bash
npm run build
```

Fix any TypeScript or ESLint errors before deploying. The build also catches common App Router issues (for example **`useSearchParams`** without **`Suspense`** on `/login`).

---

## Deployment

### Vercel (typical)

1. Push the repo to GitHub/GitLab/Bitbucket.
2. Import the project in Vercel.
3. Set **Environment Variables** to match `.env.local` (production Supabase URL/keys and **`NEXT_PUBLIC_SITE_URL`** = your Vercel URL).
4. Add your production **`/auth/callback`** URL to Supabase **Redirect URLs** and set **Site URL**.

### Supabase production checklist

- [ ] RLS enabled and tested for all tables.
- [ ] **Redirect URLs** and **Site URL** match production.
- [ ] Storage policies and bucket privacy match your threat model.
- [ ] Email templates (confirm, reset) branded and correct.
- [ ] Rate limiting / abuse controls considered (Auth hooks, edge middleware, or API gateways).

---

## Troubleshooting

| Symptom | Things to check |
|---------|------------------|
| **“Invalid API key” / client errors** | `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`; restart dev server after changes. |
| **Redirect loop or always logged out** | Site URL / redirect allowlist in Supabase; cookie domain on custom domains; HTTPS in production. |
| **RLS / permission denied on insert** | Schema applied? User logged in? `owner_id` matches `auth.uid()`? |
| **Bucket upload fails** | Bucket **`documents`** exists; Storage policies allow upload path; file under size limit. |
| **`useSearchParams` / Suspense build error** | Login uses **`Suspense`** around the client form—keep that pattern if you add more `useSearchParams` pages. |
| **npm cache EPERM** | Use `NPM_CONFIG_CACHE=./.npm-cache` or fix `~/.npm` ownership. |
| **`fatal: not a git repository`** when running `scripts/push-initial.sh` | You may have a broken or partial **`.git`** (only the folder exists). Remove it and retry: `rm -rf .git` then run the script again. Ensure you are in the folder that contains **`package.json`** and **`app/`** (the real project), not an empty directory you created with **`mkdir SignedSeal`**. |

---

## Security and compliance notes

This repository is a **scaffold**, not legal advice.

- **Typed signatures** are a **UI stub**. Real e-sign products need jurisdiction-specific flows, intent, identity, retention, and often tamper-evident PDFs or third-party providers.
- **Service role key**: do not expose in client or public env vars. Use only in trusted server contexts if you add admin bypass.
- **Signing tokens** are unguessable UUIDs, but you should still **rate-limit** `/sign/[token]` and monitor abuse in production.
- **Audit log** helps operational traceability; it does not by itself prove non-repudiation in court—consult counsel for your use case.

---

## What is stubbed / suggested next steps

| Area | Current behavior | Next step ideas |
|------|------------------|-----------------|
| **Email invites** | `console.log` with URL | Supabase Edge Function + Resend/Postmark, or Auth hooks. |
| **PDF display** | Link to stored file | In-browser PDF viewer, field placement, sequential signing. |
| **Signatures** | Typed name | Capture method, IP, user agent, ESIGN/UETA/eIDAS considerations. |
| **Private files** | Optional public bucket | Signed URLs, virus scan, retention policies. |
| **Teams / orgs** | Single user | Organizations, roles, shared templates. |

---

## Repository and first push to GitHub

Upstream repo: **[github.com/Schless09/SignedSeal](https://github.com/Schless09/SignedSeal)**.

From your **local machine** (Terminal or Cursor’s integrated terminal—not the restricted agent sandbox), run:

```bash
cd /path/to/SignedSeal
./scripts/push-initial.sh https://github.com/Schless09/SignedSeal.git
```

Or manually:

```bash
git init -b main
git add -A
git commit -m "Initial commit: SignedSeal Next.js + Supabase scaffold"
git remote add origin https://github.com/Schless09/SignedSeal.git
git push -u origin main
```

Use HTTPS with a [personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token) or configure SSH (`git@github.com:Schless09/SignedSeal.git`) if you prefer.

---

## License

Add a **LICENSE** file appropriate for your use (proprietary, MIT, etc.). This scaffold ships as **private** `package.json` by default.
