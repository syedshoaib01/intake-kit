-- Studio Brief V1 — Initial Relational Schema
-- Enforces workspace isolation via composite foreign keys, immutable published questionnaire versions,
-- hashed invitation tokens, idempotent submissions, and transactional outbox tables.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- 1. Enumerated Types
-- ---------------------------------------------------------------------------

create type public.workspace_role as enum ('owner', 'admin', 'member');

create type public.project_status as enum (
  'discovery',
  'planning',
  'in_progress',
  'completed',
  'on_hold',
  'cancelled'
);

create type public.questionnaire_version_status as enum (
  'draft',
  'published',
  'archived'
);

create type public.intake_link_status as enum (
  'active',
  'revoked',
  'exhausted',
  'expired'
);

create type public.submission_status as enum (
  'received',
  'reviewing',
  'brief_ready',
  'archived'
);

create type public.integration_job_status as enum (
  'pending',
  'processing',
  'succeeded',
  'dead_letter'
);

create type public.integration_attempt_status as enum (
  'succeeded',
  'failed'
);

-- ---------------------------------------------------------------------------
-- 2. Shared Trigger Functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Core Identity & Workspace Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_workspaces_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'owner',
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index idx_workspace_members_workspace_id on public.workspace_members(workspace_id);
create index idx_workspace_members_user_id on public.workspace_members(user_id);

-- ---------------------------------------------------------------------------
-- 4. Clients & Projects (Workspace-Isolated via Composite Keys)
-- ---------------------------------------------------------------------------

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  business_name text not null check (char_length(trim(business_name)) between 1 and 160),
  business_category text not null check (char_length(trim(business_category)) between 1 and 80),
  contact_name text not null check (char_length(trim(contact_name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  phone text,
  website_url text,
  location text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);

create index idx_clients_workspace_id on public.clients(workspace_id);
create index idx_clients_workspace_business on public.clients(workspace_id, business_name);

create trigger set_clients_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 160),
  description text,
  status public.project_status not null default 'discovery',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  constraint fk_projects_client_same_workspace
    foreign key (workspace_id, client_id)
    references public.clients(workspace_id, id)
    on delete cascade
);

create index idx_projects_workspace_id on public.projects(workspace_id);
create index idx_projects_client_id on public.projects(client_id);
create index idx_projects_workspace_status on public.projects(workspace_id, status);

create trigger set_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Questionnaire Templates & Immutable Versions
-- ---------------------------------------------------------------------------

create table public.questionnaire_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$'),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, slug),
  unique (workspace_id, id)
);

create index idx_questionnaire_templates_workspace_id on public.questionnaire_templates(workspace_id);

create trigger set_questionnaire_templates_updated_at
before update on public.questionnaire_templates
for each row execute function public.set_updated_at();

create table public.questionnaire_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.questionnaire_templates(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  status public.questionnaire_version_status not null default 'draft',
  definition jsonb not null,
  response_schema_version integer not null default 1 check (response_schema_version >= 1),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (template_id, version_number)
);

create index idx_questionnaire_versions_template_id on public.questionnaire_versions(template_id);

create or replace function public.prevent_published_questionnaire_mutation()
returns trigger
language plpgsql
as $$
begin
  if old.status = 'published' then
    if new.definition is distinct from old.definition
       or new.version_number is distinct from old.version_number
       or new.response_schema_version is distinct from old.response_schema_version
       or new.template_id is distinct from old.template_id
       or new.published_at is distinct from old.published_at
       or new.status = 'draft' then
      raise exception 'Published questionnaire versions are immutable. Create a new version instead.';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_published_questionnaire_version
before update on public.questionnaire_versions
for each row execute function public.prevent_published_questionnaire_mutation();

-- ---------------------------------------------------------------------------
-- 6. Intake Invitation Links (Hashed Tokens Only)
-- ---------------------------------------------------------------------------

create table public.intake_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null,
  questionnaire_version_id uuid not null references public.questionnaire_versions(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  status public.intake_link_status not null default 'active',
  expires_at timestamptz not null,
  max_submissions integer not null default 1 check (max_submissions >= 1),
  submission_count integer not null default 0 check (submission_count >= 0 and submission_count <= max_submissions),
  created_by uuid not null references auth.users(id) on delete restrict,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fk_intake_links_project_same_workspace
    foreign key (workspace_id, project_id)
    references public.projects(workspace_id, id)
    on delete cascade
);

create index idx_intake_links_workspace_id on public.intake_links(workspace_id);
create index idx_intake_links_project_id on public.intake_links(project_id);
create index idx_intake_links_questionnaire_version_id on public.intake_links(questionnaire_version_id);
create unique index idx_intake_links_token_hash on public.intake_links(token_hash);

create trigger set_intake_links_updated_at
before update on public.intake_links
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Submissions
-- ---------------------------------------------------------------------------

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id uuid not null,
  project_id uuid not null,
  questionnaire_version_id uuid not null references public.questionnaire_versions(id) on delete restrict,
  intake_link_id uuid not null references public.intake_links(id) on delete restrict,
  submission_reference text not null unique check (submission_reference ~ '^SB-[0-9]{4}-[A-Z0-9]{6}$'),
  answers jsonb not null,
  status public.submission_status not null default 'received',
  idempotency_key text not null check (char_length(trim(idempotency_key)) between 8 and 128),
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fk_submissions_client_same_workspace
    foreign key (workspace_id, client_id)
    references public.clients(workspace_id, id)
    on delete cascade,
  constraint fk_submissions_project_same_workspace
    foreign key (workspace_id, project_id)
    references public.projects(workspace_id, id)
    on delete cascade,
  unique (intake_link_id, idempotency_key),
  -- V1 enforces one successful submission per invitation link at the constraint level
  unique (intake_link_id)
);

create index idx_submissions_workspace_id on public.submissions(workspace_id);
create index idx_submissions_client_id on public.submissions(client_id);
create index idx_submissions_project_id on public.submissions(project_id);
create index idx_submissions_questionnaire_version_id on public.submissions(questionnaire_version_id);
create index idx_submissions_status on public.submissions(workspace_id, status);
create index idx_submissions_submitted_at on public.submissions(workspace_id, submitted_at desc);

create trigger set_submissions_updated_at
before update on public.submissions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. Transactional Outbox Tables (Google Workspace Integration)
-- ---------------------------------------------------------------------------

create table public.integration_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  submission_id uuid not null references public.submissions(id) on delete cascade,
  event_type text not null check (char_length(trim(event_type)) between 3 and 80),
  event_version integer not null default 1 check (event_version >= 1),
  payload jsonb not null,
  status public.integration_job_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts >= 1),
  available_at timestamptz not null default now(),
  locked_until timestamptz,
  last_error text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (submission_id, event_type, event_version)
);

create index idx_integration_jobs_workspace_id on public.integration_jobs(workspace_id);
create index idx_integration_jobs_status_available on public.integration_jobs(status, available_at);
create index idx_integration_jobs_locked_until on public.integration_jobs(locked_until)
  where status = 'processing';

create trigger set_integration_jobs_updated_at
before update on public.integration_jobs
for each row execute function public.set_updated_at();

create table public.integration_job_attempts (
  id uuid primary key default gen_random_uuid(),
  integration_job_id uuid not null references public.integration_jobs(id) on delete cascade,
  attempt_number integer not null check (attempt_number >= 1),
  status public.integration_attempt_status not null,
  attempted_at timestamptz not null default now(),
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  error_message text,
  response_metadata jsonb
);

create index idx_integration_job_attempts_job_id on public.integration_job_attempts(integration_job_id, attempt_number desc);
