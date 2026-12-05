# Studio Brief — System Architecture

## 1. Overview

Studio Brief is a **modular monolith** built on **Next.js 16 (App Router)**, **React 19**, **TypeScript (strict)**, **Tailwind CSS v4**, **shadcn/ui**, and **Supabase PostgreSQL + Auth**, paired with an outbound **Google Apps Script** polling worker that mirrors intake records into **Google Sheets**.

The product solves the post-sale client discovery gap for freelance web developers working with interior designers, architecture practices, and creative studios.

## 2. Architectural Principles

1. **Modular monolith**: Features live in self-contained modules under `src/features/` (`clients`, `projects`, `questionnaire`, `submissions`, `integrations`) with server services decoupled from Next.js Route Handlers and UI components.
2. **Server Components by default**: Authenticated studio pages verify sessions and load workspace-scoped data on the server. Client Components are isolated to interactive forms, filters, copy dialogs, and the multi-stage discovery questionnaire.
3. **Single source of truth**: Supabase PostgreSQL owns all core business entities, submission records, questionnaire versions, invitation state, and integration outbox state. Google Sheets owns only manual operational annotations (`Review Stage`, `Next Action`, `Internal Notes`).
4. **Transactional integrity**: Questionnaire submission, invitation usage increment, and outbox job creation execute inside a single PostgreSQL transaction (`submit_intake_response` RPC).
5. **Defense in depth**: All studio tables enforce Row Level Security (RLS). Public invitation access never queries tables directly with browser credentials; it resolves tokens server-side via SHA-256 hash lookup and strict server-side Zod validation.

## 3. High-Level System Flow

```text
Studio Owner (Browser)
  ├── /login                ──▶ Supabase Auth (email + password, no public signup)
  ├── /onboarding           ──▶ Workspace bootstrap RPC (create_studio_workspace)
  └── /dashboard, /clients,
      /projects, /submissions
                            ──▶ Server Components & Studio API (/api/studio/*)
                                  └── @supabase/ssr Server Client (RLS-enforced)

Client (Browser / Mobile via WhatsApp link)
  └── /d/[token]            ──▶ Server resolves token_hash (service client, read-only metadata)
                            ──▶ Client Questionnaire Engine (RHF + Zod + localStorage draft)
                            ──▶ POST /api/public/intakes/[token]/submissions
                                  └── Transactional RPC: submit_intake_response()
                                        ├── Validates invitation, expiry, revocation, limit
                                        ├── Handles idempotency_key retries
                                        ├── Inserts submissions row
                                        ├── Increments intake_links.submission_count
                                        └── Inserts integration_jobs outbox row

Google Apps Script (5-minute time-driven trigger + manual sync)
  ├── GET  /api/internal/google-workspace/jobs?limit=10  (Bearer secret, SKIP LOCKED lease)
  ├── Google Sheets: LockService + Event ID dedupe + formula sanitization + appendRow
  ├── POST /api/internal/google-workspace/jobs/ack       (marks succeeded)
  └── POST /api/internal/google-workspace/jobs/fail      (logs attempt + backoff / dead_letter)
```

## 4. Directory Structure

```text
src/
├── proxy.ts                              # Next.js 16 session refresh & route guard proxy
├── app/
│   ├── (auth)/login/                     # Owner login page
│   ├── (auth)/onboarding/                # First-run workspace bootstrap page
│   ├── (studio)/                         # Authenticated studio workspace shell & pages
│   │   ├── dashboard/
│   │   ├── clients/
│   │   ├── projects/
│   │   └── submissions/
│   ├── (public)/d/[token]/               # Public client discovery questionnaire route
│   └── api/
│       ├── health/                       # Lightweight health check
│       ├── studio/                       # Authenticated studio JSON endpoints
│       ├── public/intakes/[token]/       # Public invitation lookup & submission endpoint
│       └── internal/google-workspace/    # Bearer-authenticated outbox worker endpoints
├── features/
│   ├── clients/                          # Client schemas, server queries/mutations, UI
│   ├── projects/                         # Project & invitation schemas, services, UI
│   ├── questionnaire/                    # Versioned definition, conditional logic, RHF wizard
│   ├── submissions/                      # Submission review, status updates, detail view
│   └── integrations/                     # Outbox status display & manual retry trigger
├── components/
│   ├── ui/                               # shadcn/ui primitives
│   ├── layouts/                          # Studio shell & navigation
│   └── shared/                           # Reusable status badges, empty states, copy controls
├── lib/
│   ├── env.ts                            # Strict Zod env validation
│   ├── supabase/                         # browser.ts, server.ts, admin.ts, proxy.ts
│   ├── security/                         # Token crypto, timing-safe bearer auth, rate limiter
│   └── utilities/                        # Date, reference, and formatting helpers
├── integrations/
│   └── google-workspace/                 # Outbox payload builder, retry backoff, sanitization
└── types/
    └── database.ts                       # Generated / schema-aligned Supabase TypeScript types
```

## 5. Source-of-Truth Boundary (V1)

| Domain | Owner | Notes |
|---|---|---|
| Profiles, Workspaces, Memberships | Supabase | Auth + workspace isolation |
| Clients, Projects, Intake Links | Supabase | Core studio entities |
| Questionnaire Templates & Versions | Supabase + Repo TS | Immutable snapshots in DB |
| Submissions & Submission Status | Supabase | `received`, `reviewing`, `brief_ready`, `archived` |
| Integration Jobs & Attempts | Supabase | Transactional outbox state |
| Review Stage, Next Action, Internal Notes | Google Sheets | Manual operator workflow; not synced back in V1 |
