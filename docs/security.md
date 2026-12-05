# Studio Brief — Security Architecture

## 1. Authentication & Access Control

- **Studio Authentication**: Powered by Supabase Auth (`@supabase/ssr`). Public account signup is disabled; the studio owner account is provisioned in Supabase Dashboard.
- **Session Handling**: `src/proxy.ts` refreshes auth cookies on every non-static request via `supabase.auth.getUser()`, preventing stale sessions and protecting `/dashboard`, `/clients`, `/projects`, `/submissions`, and `/onboarding`.
- **Server-side verification**: Every studio Server Component and `/api/studio/*` Route Handler calls `requireStudioContext()` which verifies `supabase.auth.getUser()` and active workspace membership.

## 2. Supabase Key Separation

- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Used only in browser and user-scoped SSR server clients. Governed strictly by PostgreSQL RLS.
- `SUPABASE_SECRET_KEY`: Server-only client (`src/lib/supabase/admin.ts`) using `import "server-only"` (or runtime window guard) and never prefixed with `NEXT_PUBLIC_`. Used strictly for:
  - Resolving public invitation token hashes (`intake_links` lookup without exposing table to `anon`).
  - Calling transactional submission RPC (`submit_intake_response`).
  - Executing internal outbox worker RPCs (`claim_google_workspace_jobs`, `ack_google_workspace_job`, `fail_google_workspace_job`).

## 3. Row Level Security (RLS)

- RLS is enabled on **all** application tables (`profiles`, `workspaces`, `workspace_members`, `clients`, `projects`, `questionnaire_templates`, `questionnaire_versions`, `intake_links`, `submissions`, `integration_jobs`, `integration_job_attempts`).
- Anonymous (`anon`) users have **zero** direct table access to business records.
- Authenticated users can access only records belonging to workspaces where `is_workspace_member(workspace_id)` is true.
- Non-recursive `SECURITY DEFINER` helpers (`is_workspace_member`, `has_workspace_role`) set `SET search_path = public, pg_temp` and revoke public execute permissions where appropriate.

## 4. Invitation Token Cryptography

- Generated using Node's `crypto.randomBytes(32)` (256 bits of entropy), base64url encoded.
- Hashed with SHA-256 (`crypto.createHash("sha256").update(token).digest("hex")`) before storage in `intake_links.token_hash`.
- Raw tokens are returned **only once** upon creation and never logged or stored.

## 5. Public Route & Submission Hardening

- Public pages (`/d/[token]`) and APIs (`/api/public/*`) emit:
  - `Referrer-Policy: no-referrer`
  - `X-Robots-Tag: noindex, nofollow`
  - `Cache-Control: no-store, max-age=0`
- No third-party analytics or scripts run on `/d/[token]`.
- Submissions are validated server-side with Zod (strict field length limits, bounded arrays, URL validation allowing only `http:` / `https:`), size-capped (`128 KB`), rate-limited, and deduplicated via `idempotency_key` + DB constraints.
- Client-supplied `workspace_id`, `client_id`, `project_id`, or status fields are ignored; all relationships are derived server-side from the validated invitation.

## 6. Internal Endpoint Protection

- `/api/internal/google-workspace/*` rejects requests without a valid `Authorization: Bearer <GOOGLE_SHEETS_SYNC_SECRET>` using constant-time comparison (`crypto.timingSafeEqual`).
- Error responses from `/api/internal/google-workspace/jobs/fail` sanitize error strings and strip control characters before storing in `last_error`.
