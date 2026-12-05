# Studio Brief — Implementation Plan

## Phase 0 — Workspace & Foundation (Complete)
- Initialise Next.js 16.5 App Router, TypeScript strict, Tailwind CSS v4, shadcn/ui (`base-nova`), Vitest, Playwright.
- Configure `next.config.ts` security headers and `cacheComponents: true`.
- Add `src/lib/env.ts` and `.env.example`.
- Configure warm architectural typography (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`) and color tokens.

## Phase 1 — Architecture Documentation (Complete)
- Author `architecture.md`, `database-design.md`, `api-contracts.md`, `integrations.md`, `security.md`, `implementation-plan.md`, and `implementation-status.md`.

## Phase 2 — Database & Authentication
- Author SQL migrations under `supabase/migrations/`:
  - `0001_initial_schema.sql`: Enums, tables, composite FKs, indexes, triggers, immutability guards.
  - `0002_rls_and_functions.sql`: RLS policies, `SECURITY DEFINER` membership helpers, workspace bootstrap, transactional submission RPC, outbox claim/ack/fail/retry RPCs.
- Author `supabase/seed.sql` (default template + v1 snapshot + local dev guidance).
- Author database verification tests under `supabase/tests/`.
- Implement `src/types/database.ts`, `src/lib/supabase/{browser,server,admin,proxy}.ts`, `src/proxy.ts`, `/login`, `/onboarding`, and logout flow.

## Phase 3 — Internal Studio Workspace
- Build studio layout shell (`StudioShell`) with editorial navigation and mobile drawer.
- Implement Dashboard overview (metrics, awaiting review queue, outbox sync health, recent activity).
- Implement Clients CRUD + search + project/submission history.
- Implement Projects CRUD + invitation generator modal + copy-once URL + revoke/status tracking.
- Implement Submissions list, filters, full structured response viewer, status updates, and outbox job retry action.

## Phase 4 — Questionnaire Engine (`website-discovery-v1`)
- Modularize under `src/features/questionnaire/`:
  - `definitions/website-discovery-v1.ts`: Stable IDs, 6 stages, category-driven service options, design style cards, readiness options.
  - `schemas/website-discovery-v1.ts`: Per-stage and complete Zod schemas + conditional validation (`existing_website_status`, `business_category`, `reference_websites`, etc.).
  - `hooks/use-questionnaire-draft.ts`: Invitation-scoped localStorage persistence (`v1` schema, 7-day expiry, clear-draft confirmation, SSR-safe hydration).
  - `components/`: Welcome screen, progress rail, interactive choice cards/chips, dynamic reference website builder (up to 3), review screen with per-stage jump-to-edit, confirmation screen with reference number.

## Phase 5 — Secure Submission Lifecycle
- Implement `src/lib/security/tokens.ts`, `rate-limit.ts`, `internal-auth.ts`.
- Implement `GET /api/public/intakes/[token]` and `POST /api/public/intakes/[token]/submissions`.
- Connect public `/d/[token]` route to server-side token resolution and transactional submission RPC.

## Phase 6 — Google Workspace Integration
- Implement `src/integrations/google-workspace/` (payload formatter, exponential backoff calculator, formula-injection sanitizer).
- Implement `/api/internal/google-workspace/jobs`, `/jobs/ack`, `/jobs/fail`.
- Author `integrations/google-apps-script/Code.gs`, `appsscript.json`, and `README.md`.

## Phase 7 — Refinement, Testing & QA
- Unit tests (`tests/unit/`), API handler tests (`tests/integration/`), Playwright E2E flows across desktop (`1440x900`) and mobile (`390x844`) (`tests/e2e/`).
- Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and Playwright tests.

## Phase 8 — Deployment Documentation
- Author comprehensive root `README.md` covering setup, Supabase migrations, Vercel deployment, Apps Script deployment, and troubleshooting.
