# Studio Brief — Database Design

## 1. Core Principles

- **PostgreSQL** hosted on Supabase with UUID primary keys (`gen_random_uuid()`).
- **Workspace-scoped relational integrity**: Core tables include `workspace_id`, and child entities use **composite foreign keys** `(workspace_id, parent_id)` where appropriate so cross-workspace linking is impossible at the database layer.
- **Immutable questionnaire definitions**: Published versions (`questionnaire_versions`) are protected by a trigger preventing updates to `definition`, `version_number`, or `response_schema_version` once published.
- **Zero raw tokens stored**: `intake_links` stores only `token_hash` (64-char hex SHA-256 digest of a 256-bit CSPRNG token).
- **Consistent `updated_at`**: Managed via a shared `set_updated_at()` `BEFORE UPDATE` trigger.

## 2. Entity Relationship Summary

- `auth.users` 1──1 `profiles`
- `workspaces` 1──N `workspace_members` N──1 `profiles`
- `workspaces` 1──N `clients` 1──N `projects`
- `workspaces` 1──N `questionnaire_templates` 1──N `questionnaire_versions`
- `projects` + `questionnaire_versions` ──▶ `intake_links`
- `intake_links` + `projects` + `clients` + `questionnaire_versions` ──▶ `submissions`
- `submissions` 1──N `integration_jobs` 1──N `integration_job_attempts`

## 3. Enums

- `workspace_role`: `'owner' | 'admin' | 'member'`
- `project_status`: `'discovery' | 'planning' | 'in_progress' | 'completed' | 'on_hold' | 'cancelled'`
- `questionnaire_version_status`: `'draft' | 'published' | 'archived'`
- `intake_link_status`: `'active' | 'revoked' | 'exhausted' | 'expired'`
- `submission_status`: `'received' | 'reviewing' | 'brief_ready' | 'archived'`
- `integration_job_status`: `'pending' | 'processing' | 'succeeded' | 'dead_letter'`
- `integration_attempt_status`: `'succeeded' | 'failed'`

## 4. Tables & Key Constraints

### `profiles`
- `id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`
- `full_name text`, `avatar_url text`, `created_at timestamptz`, `updated_at timestamptz`
- Auto-populated via trigger on `auth.users` insert (when created in Supabase Auth).

### `workspaces`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `name text NOT NULL`, `slug text NOT NULL UNIQUE`
- `created_by uuid NOT NULL REFERENCES auth.users(id)`
- `created_at timestamptz`, `updated_at timestamptz`

### `workspace_members`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE`
- `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
- `role workspace_role NOT NULL DEFAULT 'owner'`
- `created_at timestamptz`
- `UNIQUE (workspace_id, user_id)`

### `clients`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE`
- `business_name`, `business_category`, `contact_name`, `email`, `phone`, `website_url`, `location`, `notes`
- `UNIQUE (workspace_id, id)` for composite FK referencing from `projects` and `submissions`.

### `projects`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `workspace_id uuid NOT NULL`
- `client_id uuid NOT NULL`
- `name text NOT NULL`, `description text`, `status project_status NOT NULL DEFAULT 'discovery'`
- Composite FK `(workspace_id, client_id) REFERENCES clients(workspace_id, id) ON DELETE CASCADE`
- `UNIQUE (workspace_id, id)` for composite FK referencing from `intake_links` and `submissions`.

### `questionnaire_templates` & `questionnaire_versions`
- `questionnaire_templates`: `id`, `workspace_id` (nullable for system-seeded global templates or workspace-owned templates), `name`, `slug`, `description`.
- `questionnaire_versions`: `id`, `template_id`, `version_number` (`UNIQUE (template_id, version_number)`), `status`, `definition jsonb`, `response_schema_version integer`, `published_at`.
- Immutability trigger blocks editing `definition`, `version_number`, `response_schema_version`, or reverting `status` when `OLD.status = 'published'`.

### `intake_links`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `workspace_id uuid NOT NULL`, `project_id uuid NOT NULL`, `questionnaire_version_id uuid NOT NULL REFERENCES questionnaire_versions(id)`
- `token_hash text NOT NULL UNIQUE` (64 hex chars)
- `status intake_link_status NOT NULL DEFAULT 'active'`
- `expires_at timestamptz NOT NULL`
- `max_submissions integer NOT NULL DEFAULT 1 CHECK (max_submissions >= 1)`
- `submission_count integer NOT NULL DEFAULT 0 CHECK (submission_count >= 0 AND submission_count <= max_submissions)`
- `created_by uuid NOT NULL REFERENCES auth.users(id)`
- `revoked_at timestamptz`, `created_at timestamptz`, `updated_at timestamptz`
- Composite FK `(workspace_id, project_id) REFERENCES projects(workspace_id, id) ON DELETE CASCADE`.

### `submissions`
- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `workspace_id uuid NOT NULL`, `client_id uuid NOT NULL`, `project_id uuid NOT NULL`
- `questionnaire_version_id uuid NOT NULL REFERENCES questionnaire_versions(id)`
- `intake_link_id uuid NOT NULL REFERENCES intake_links(id)`
- `submission_reference text NOT NULL UNIQUE` (e.g. `SB-2026-XXXXXX`)
- `answers jsonb NOT NULL`
- `status submission_status NOT NULL DEFAULT 'received'`
- `idempotency_key text NOT NULL`
- `submitted_at timestamptz NOT NULL DEFAULT now()`, `created_at`, `updated_at`
- `UNIQUE (intake_link_id, idempotency_key)` for idempotent retry safety
- Partial unique index or trigger enforcing `submission_count <= max_submissions` (and for V1 `max_submissions = 1`, `UNIQUE (intake_link_id)` prevents duplicate submissions even under concurrent requests).
- Composite FKs `(workspace_id, client_id)` and `(workspace_id, project_id)`.

### `integration_jobs` & `integration_job_attempts`
- `integration_jobs`:
  - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
  - `workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE`
  - `submission_id uuid NOT NULL REFERENCES submissions(id) ON DELETE CASCADE`
  - `event_type text NOT NULL` (e.g. `'submission.received'`)
  - `event_version integer NOT NULL DEFAULT 1`
  - `payload jsonb NOT NULL`
  - `status integration_job_status NOT NULL DEFAULT 'pending'`
  - `attempts integer NOT NULL DEFAULT 0`
  - `max_attempts integer NOT NULL DEFAULT 5`
  - `available_at timestamptz NOT NULL DEFAULT now()`
  - `locked_until timestamptz`
  - `last_error text`
  - `processed_at timestamptz`, `created_at`, `updated_at`
  - `UNIQUE (submission_id, event_type, event_version)` so outbox rows are not duplicated per submission event.
- `integration_job_attempts`:
  - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
  - `integration_job_id uuid NOT NULL REFERENCES integration_jobs(id) ON DELETE CASCADE`
  - `attempt_number integer NOT NULL`
  - `status integration_attempt_status NOT NULL`
  - `attempted_at timestamptz NOT NULL DEFAULT now()`
  - `duration_ms integer`
  - `error_message text`
  - `response_metadata jsonb`

## 5. Key PostgreSQL Functions (SECURITY DEFINER)

All `SECURITY DEFINER` functions set `SET search_path = public, pg_temp`, qualify table references, and restrict `EXECUTE` privileges appropriately:

1. `is_workspace_member(p_workspace_id uuid) returns boolean`: Checks `workspace_members` for `auth.uid()`. Granted to `authenticated`.
2. `has_workspace_role(p_workspace_id uuid, p_roles workspace_role[]) returns boolean`: Checks role membership for `auth.uid()`. Granted to `authenticated`.
3. `create_studio_workspace(p_name text, p_slug text) returns uuid`: Bootstraps a workspace and `'owner'` membership atomically for `auth.uid()`, only if the caller has no existing workspace membership (V1 single-workspace bootstrap guard) and also ensures a default `'Website Discovery Questionnaire'` template + published v1 definition exist if not already seeded.
4. `submit_intake_response(...)`: Executed only by `service_role` from the Next.js server route handler. Locks the `intake_links` row (`FOR UPDATE`), verifies status/expiry/submission_count/version, checks `idempotency_key`, inserts `submissions`, increments `intake_links.submission_count` (and marks `'exhausted'` when reaching `max_submissions`), and inserts `integration_jobs` atomically.
5. `claim_google_workspace_jobs(p_limit integer, p_lease_seconds integer)`: Executed only by `service_role`. Selects eligible `'pending'` or lease-expired `'processing'` jobs (`available_at <= now() AND attempts < max_attempts`) with `FOR UPDATE SKIP LOCKED`, updates `status = 'processing'`, `locked_until = now() + interval`, and returns claimed rows.
6. `ack_google_workspace_job(p_job_id uuid, p_event_id uuid)`: Marks job `'succeeded'`, sets `processed_at = now()`, clears `locked_until`, and records a `'succeeded'` attempt row.
7. `fail_google_workspace_job(p_job_id uuid, p_event_id uuid, p_error text, p_backoff_seconds integer)`: Increments `attempts`, records a `'failed'` attempt row, sets `status = 'dead_letter'` if `attempts >= max_attempts` else `'pending'` with `available_at = now() + backoff`.
8. `retry_integration_job(p_job_id uuid)`: Executed by authenticated workspace owners/admins (`has_workspace_role`) to reset a `'dead_letter'` or failed job back to `'pending'` with `available_at = now()` and reset/extended attempts if needed.
