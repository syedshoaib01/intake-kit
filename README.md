# Studio Brief

**Client discovery, website onboarding, and structured project preparation for interior designers, architecture practices, and creative studios.**

Studio Brief replaces scattered discovery calls, WhatsApp threads, and ad-hoc notes with a private invitation-based discovery experience for clients and a focused studio workspace for the developer.

---

## 1. Product Overview

After signing a new client, a freelance web developer sends a single-use, expiring discovery link (`/d/<token>`). The client completes a calm, six-stage discovery conversation in their browser (with automatic local draft saving) without needing an account. Upon submission, Studio Brief validates and stores the structured response in Supabase PostgreSQL, queues a transactional outbox job, and lets an outbound Google Apps Script polling worker append an operational row to a Google Sheet (`Intake Inbox`).

---

## 2. Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack, `cacheComponents: true`)
- **Frontend**: React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (`@base-ui/react`)
- **Forms & Validation**: React Hook Form + Zod v4
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth, `@supabase/ssr`, `@supabase/supabase-js`
- **Operational Workflow**: Google Apps Script outbound polling worker + Google Sheets
- **Hosting**: Vercel
- **Package Manager**: `pnpm`
- **Testing**: Vitest, Testing Library, Playwright

---

## 3. Architecture Overview

Studio Brief is structured as a **modular monolith**:

- **Supabase PostgreSQL** is the primary source of truth for workspaces, clients, projects, immutable questionnaire versions, hashed invitation links, submissions, and outbox jobs.
- **Next.js App Router** handles Server Components for authenticated studio routes, Route Handlers for `/api/studio/*`, `/api/public/*`, and `/api/internal/*`, and the public `/d/[token]` discovery experience.
- **Google Apps Script** polls `/api/internal/google-workspace/jobs` every 5 minutes using a shared Bearer secret, writes idempotent rows keyed by `Event ID` into Google Sheets, and calls `/ack` or `/fail`.
- **Google Sheets** owns only the manual operator columns (`Review Stage`, `Next Action`, `Internal Notes`) — never synced back to Supabase in V1.

See [`docs/architecture.md`](docs/architecture.md), [`docs/database-design.md`](docs/database-design.md), [`docs/api-contracts.md`](docs/api-contracts.md), [`docs/integrations.md`](docs/integrations.md), and [`docs/security.md`](docs/security.md).

---

## 4. Project Directory Structure

```text
intake-kit/
├── docs/                                # Architecture, DB, API, security, deployment docs
├── integrations/google-apps-script/     # Code.gs, appsscript.json, Apps Script setup guide
├── supabase/
│   ├── config.toml                      # Supabase CLI configuration
│   ├── migrations/                      # Version-controlled SQL schema, RLS & RPCs
│   ├── seed.sql                         # Verification seed reference
│   └── tests/                           # SQL RLS and outbox verification script
├── src/
│   ├── proxy.ts                         # Next.js 16 session refresh & route guard proxy
│   ├── app/
│   │   ├── (auth)/login/                # Studio owner login
│   │   ├── (auth)/onboarding/           # First-run workspace bootstrap
│   │   ├── (studio)/                    # Protected studio pages (dashboard, clients, projects, submissions)
│   │   ├── (public)/d/[token]/          # Client-facing discovery questionnaire
│   │   └── api/                         # public/, studio/, internal/google-workspace/, auth/, health/
│   ├── features/
│   │   ├── clients/                     # Client schemas, services, dialogs, edit forms
│   │   ├── projects/                    # Project & invitation services, controls
│   │   ├── questionnaire/               # website-discovery-v1 definitions, Zod schemas, draft hook, wizard
│   │   └── submissions/                 # Submission queries, status updates, structured viewer
│   ├── integrations/google-workspace/   # Formula sanitizer, payload builder, retry backoff
│   ├── components/                      # ui/, layouts/, shared/
│   ├── lib/                             # env.ts, supabase/, security/, auth/, utilities/
│   └── types/database.ts                # Supabase TypeScript schema definitions
├── tests/
│   ├── unit/                            # Vitest unit & interactive wizard tests
│   ├── integration/                     # API Route Handler tests
│   └── e2e/                             # Playwright desktop + mobile browser tests
├── .env.example
├── package.json
├── playwright.config.ts
├── vitest.config.mts
└── vercel.json
```

---

## 5. Prerequisites

- **Node.js**: `20.19+` or `22 LTS` (Node 22 recommended for `@supabase/supabase-js`)
- **pnpm**: `10+` / `12+`
- **Supabase**: Hosted Supabase project (or Supabase CLI + Docker for local PostgreSQL)
- **Google Account**: For Google Apps Script and Google Sheets
- **Vercel Account**: For hosting the Next.js application

---

## 6. Installation

```bash
git clone <your-repo-url>
cd intake-kit
pnpm install
```

---

## 7. Local Development

1. Copy `.env.example` to `.env.local` and fill in your Supabase and secret values.
2. Ensure your Supabase migrations have been pushed (see Section 10).
3. Start the dev server:

```bash
pnpm dev
```

Visit `http://localhost:3000`.

---

## 8. Environment Variables

Configure in `.env.local` for local development and in **Vercel → Project Settings → Environment Variables** for production:

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable key (`sb_publishable_...`) |
| `SUPABASE_SECRET_KEY` | Server-only | Supabase secret key (`sb_secret_...`). **Never** prefix with `NEXT_PUBLIC_` |
| `APP_BASE_URL` | Server-only | Canonical app URL (e.g. `https://studiobrief.yourdomain.com`) used to build `/d/<token>` URLs |
| `GOOGLE_SHEETS_SYNC_SECRET` | Server-only | Shared Bearer token (`openssl rand -hex 32`) shared with Apps Script |

---

## 9. Supabase Configuration

1. Create a new Supabase project at [https://supabase.com](https://supabase.com).
2. In **Authentication → Providers → Email**, keep **Email** enabled and **disable public signups** (**Confirm email** / **Allow new users to sign up: OFF**) so only manually created studio owners can log in.
3. Under **Project Settings → API Keys**, copy your **Project URL**, **Publishable key** (`sb_publishable_...`), and **Secret key** (`sb_secret_...`).

---

## 10. Database Migrations

Apply the SQL migrations under [`supabase/migrations/`](supabase/migrations/):

Using Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Or run the migration files in order inside the **Supabase SQL Editor**:
1. [`supabase/migrations/202612050001_initial_schema.sql`](supabase/migrations/202612050001_initial_schema.sql)
2. [`supabase/migrations/202612050002_rls_and_functions.sql`](supabase/migrations/202612050002_rls_and_functions.sql)

Optional RLS & outbox verification against a non-production database:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_and_outbox_verification.sql
```

---

## 11. Workspace Bootstrap

1. Sign in at `/login` using the owner account created in Supabase Auth.
2. Studio Brief checks `workspace_members`. Because no workspace exists yet, you are automatically redirected to `/onboarding`.
3. Enter your studio name and slug. Submitting invokes `create_studio_workspace()`, which atomically creates the `workspaces` record, assigns your `owner` role, and provisions the published `Website Discovery Questionnaire` (v1).

---

## 12. Authentication Setup

1. Open **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Enter the studio owner's email and password and check **Auto Confirm User**.
3. Public user registration and client accounts are intentionally disabled in V1.

---

## 13. Google Apps Script Configuration

Follow the complete step-by-step instructions in [`integrations/google-apps-script/README.md`](integrations/google-apps-script/README.md):
- Create a standalone Apps Script project.
- Paste [`Code.gs`](integrations/google-apps-script/Code.gs) and [`appsscript.json`](integrations/google-apps-script/appsscript.json).
- Set `STUDIO_BRIEF_API_BASE_URL` and `STUDIO_BRIEF_INTEGRATION_SECRET` in Script Properties.

---

## 14. Google Sheets Setup

Run `setupGoogleWorkflow()` once inside the Apps Script editor. It creates **`Studio Brief — Intake Operations`**, formats the **`Intake Inbox`** tab with all 14 columns, applies the `Review Stage` dropdown (`New`, `Reviewing`, `Meeting Scheduled`, `Brief Ready`, `Closed`), and stores `STUDIO_BRIEF_SPREADSHEET_ID` in Script Properties.

---

## 15. Integration Worker Setup

1. Run `testConnection()` in Apps Script and confirm `HTTP 200`.
2. Run `installSyncTrigger()` to schedule `syncPendingJobs()` every 5 minutes.
3. Run `syncPendingJobs()` manually anytime to process queued jobs immediately.

---

## 16. Vercel Deployment

1. Import the repository into Vercel (`pnpm` and Next.js are detected automatically; `vercel.json` is included).
2. Add all five environment variables from Section 8 in Vercel Project Settings.
3. Deploy and verify `GET /api/health` returns `{"status":"ok","service":"studio-brief"}`.
4. Update `APP_BASE_URL` to your production Vercel domain and redeploy if needed.
5. Update `STUDIO_BRIEF_API_BASE_URL` in Google Apps Script Script Properties to match your production URL.

See [`docs/deployment.md`](docs/deployment.md) for the complete production checklist.

---

## 17. Testing Commands

```bash
pnpm typecheck   # Strict TypeScript check (tsc --noEmit)
pnpm lint        # ESLint (eslint-config-next + React 19 rules)
pnpm test        # Vitest unit, schema, security, wizard UI, and API handler tests
pnpm build       # Production Next.js build
pnpm test:e2e    # Playwright desktop (1440x900) and mobile (390x844) browser tests
```

---

## 18. Common Errors

- **`Invalid server environment configuration`**: Ensure `.env.local` contains all variables from `.env.example`, especially `SUPABASE_SECRET_KEY` and a 32+ character `GOOGLE_SHEETS_SYNC_SECRET`.
- **`This discovery link has expired` / `not found`**: Confirm `APP_BASE_URL` matches the domain used when generating the link, and check invitation status in `/projects/<id>`.
- **Apps Script `HTTP 401`**: Verify `STUDIO_BRIEF_INTEGRATION_SECRET` in Script Properties matches `GOOGLE_SHEETS_SYNC_SECRET` in Vercel with no trailing spaces.
- **`next/font` offline warning during local build**: Environments without outbound access to `fonts.googleapis.com` cannot download Google Fonts during `pnpm build` (resolved automatically on Vercel or network-enabled builds).

---

## 19. Security Notes

- **RLS everywhere**: Every table in `public` has Row Level Security enabled, and `anon` privileges are revoked.
- **No raw invitation tokens stored**: Only 64-character SHA-256 digests are persisted; raw 256-bit CSPRNG tokens are shown once at creation.
- **No secret leakage**: `SUPABASE_SECRET_KEY` and `GOOGLE_SHEETS_SYNC_SECRET` are strictly server-only (`src/lib/env.ts` rejects browser execution).
- **Public route hardening**: `/d/[token]` and `/api/public/*` set `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow`, and `Cache-Control: no-store`.
- **Formula injection defense**: Both Next.js outbox payload generation and Apps Script sanitize leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters before writing to Google Sheets.

---

## 20. Known Limitations (V1)

- Single-operator workspace bootstrap (multi-tenant SaaS signup and team invitations are intentionally out of scope in V1).
- No file uploads; clients share Google Drive/Dropbox/Notion links with appropriate viewing permissions.
- One-way operational mirror to Google Sheets (`Review Stage`, `Next Action`, `Internal Notes` are not synced back to Supabase).
- Public API rate limiting uses an in-memory fixed window per server instance; for high-volume multi-region traffic, swap `src/lib/security/rate-limit.ts` to Upstash Redis.
