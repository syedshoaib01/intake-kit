-- Studio Brief V1 — Row Level Security Policies & Transactional RPCs
-- Security rules:
-- 1. RLS enabled on all application tables; anon has zero direct access.
-- 2. SECURITY DEFINER helpers use restricted search_path and explicit EXECUTE grants.
-- 3. Public submission + outbox job claiming/acking execute atomically in PostgreSQL.

-- ---------------------------------------------------------------------------
-- 1. Enable RLS on All Application Tables
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.questionnaire_templates enable row level security;
alter table public.questionnaire_versions enable row level security;
alter table public.intake_links enable row level security;
alter table public.submissions enable row level security;
alter table public.integration_jobs enable row level security;
alter table public.integration_job_attempts enable row level security;

-- Belt-and-suspenders: unauthenticated callers have zero direct table access
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------------
-- 2. Non-Recursive Membership Helper Functions
-- ---------------------------------------------------------------------------

create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public;
grant execute on function public.is_workspace_member(uuid) to authenticated;

create or replace function public.has_workspace_role(
  p_workspace_id uuid,
  p_roles public.workspace_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = auth.uid()
      and wm.role = any(p_roles)
  );
$$;

revoke all on function public.has_workspace_role(uuid, public.workspace_role[]) from public;
grant execute on function public.has_workspace_role(uuid, public.workspace_role[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Row Level Security Policies
-- ---------------------------------------------------------------------------

-- profiles
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- workspaces (created via create_studio_workspace RPC; direct insert blocked)
create policy "workspaces_select_member"
  on public.workspaces for select
  to authenticated
  using (public.is_workspace_member(id));

create policy "workspaces_update_owner"
  on public.workspaces for update
  to authenticated
  using (public.has_workspace_role(id, array['owner']::public.workspace_role[]))
  with check (public.has_workspace_role(id, array['owner']::public.workspace_role[]));

-- workspace_members
create policy "workspace_members_select_member"
  on public.workspace_members for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- clients
create policy "clients_select_member"
  on public.clients for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "clients_insert_member"
  on public.clients for insert
  to authenticated
  with check (public.is_workspace_member(workspace_id));

create policy "clients_update_member"
  on public.clients for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "clients_delete_owner"
  on public.clients for delete
  to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- projects
create policy "projects_select_member"
  on public.projects for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "projects_insert_member"
  on public.projects for insert
  to authenticated
  with check (public.is_workspace_member(workspace_id));

create policy "projects_update_member"
  on public.projects for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "projects_delete_owner"
  on public.projects for delete
  to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- questionnaire_templates
create policy "questionnaire_templates_select_member"
  on public.questionnaire_templates for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "questionnaire_templates_insert_owner"
  on public.questionnaire_templates for insert
  to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- questionnaire_versions
create policy "questionnaire_versions_select_member"
  on public.questionnaire_versions for select
  to authenticated
  using (
    exists (
      select 1
      from public.questionnaire_templates qt
      where qt.id = questionnaire_versions.template_id
        and public.is_workspace_member(qt.workspace_id)
    )
  );

create policy "questionnaire_versions_insert_owner"
  on public.questionnaire_versions for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.questionnaire_templates qt
      where qt.id = questionnaire_versions.template_id
        and public.has_workspace_role(qt.workspace_id, array['owner', 'admin']::public.workspace_role[])
    )
  );

-- intake_links (authenticated workspace members only; public access happens via server-side token_hash lookup)
create policy "intake_links_select_member"
  on public.intake_links for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "intake_links_insert_member"
  on public.intake_links for insert
  to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  );

create policy "intake_links_update_member"
  on public.intake_links for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- submissions
create policy "submissions_select_member"
  on public.submissions for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "submissions_update_member"
  on public.submissions for update
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- integration_jobs
create policy "integration_jobs_select_member"
  on public.integration_jobs for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- integration_job_attempts
create policy "integration_job_attempts_select_member"
  on public.integration_job_attempts for select
  to authenticated
  using (
    exists (
      select 1
      from public.integration_jobs ij
      where ij.id = integration_job_attempts.integration_job_id
        and public.is_workspace_member(ij.workspace_id)
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Workspace Bootstrap RPC (Authenticated First-Run Owner Setup)
-- ---------------------------------------------------------------------------

create or replace function public.create_studio_workspace(
  p_name text,
  p_slug text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_workspace_id uuid;
  v_template_id uuid;
  v_clean_name text;
  v_clean_slug text;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required to create a studio workspace.'
      using errcode = '42501';
  end if;

  v_clean_name := trim(p_name);
  v_clean_slug := lower(trim(p_slug));

  if char_length(v_clean_name) < 2 or char_length(v_clean_name) > 120 then
    raise exception 'Workspace name must be between 2 and 120 characters.'
      using errcode = '22023';
  end if;

  if v_clean_slug !~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$' then
    raise exception 'Workspace slug must use lowercase alphanumeric characters and hyphens.'
      using errcode = '22023';
  end if;

  -- V1 guard: prevent arbitrary workspace creation once user belongs to a workspace
  if exists (select 1 from public.workspace_members where user_id = v_user_id) then
    raise exception 'A studio workspace already exists for this account.'
      using errcode = '23505';
  end if;

  -- Ensure profile exists even if user was created before trigger
  insert into public.profiles (id)
  values (v_user_id)
  on conflict (id) do nothing;

  insert into public.workspaces (name, slug, created_by)
  values (v_clean_name, v_clean_slug, v_user_id)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, v_user_id, 'owner');

  -- Provision the immutable Website Discovery Questionnaire v1 snapshot for the workspace
  insert into public.questionnaire_templates (workspace_id, name, slug, description)
  values (
    v_workspace_id,
    'Website Discovery Questionnaire',
    'website-discovery-v1',
    'Six-stage discovery questionnaire for interior designers, architecture practices, and creative studios.'
  )
  returning id into v_template_id;

  insert into public.questionnaire_versions (
    template_id,
    version_number,
    status,
    response_schema_version,
    published_at,
    definition
  )
  values (
    v_template_id,
    1,
    'published',
    1,
    now(),
    jsonb_build_object(
      'slug', 'website-discovery-v1',
      'title', 'Website Discovery Questionnaire',
      'versionNumber', 1,
      'stages', jsonb_build_array(
        jsonb_build_object('id', 'your-studio', 'title', 'Your Studio', 'order', 1),
        jsonb_build_object('id', 'your-work', 'title', 'Your Work & Audience', 'order', 2),
        jsonb_build_object('id', 'objectives', 'title', 'Website Objectives', 'order', 3),
        jsonb_build_object('id', 'creative-direction', 'title', 'Creative Direction', 'order', 4),
        jsonb_build_object('id', 'content-readiness', 'title', 'Content & Readiness', 'order', 5),
        jsonb_build_object('id', 'review-submit', 'title', 'Review & Submit', 'order', 6)
      )
    )
  );

  return v_workspace_id;
end;
$$;

revoke all on function public.create_studio_workspace(text, text) from public;
grant execute on function public.create_studio_workspace(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Transactional Submission + Outbox RPC (Service Role Only)
-- ---------------------------------------------------------------------------

create or replace function public.submit_intake_response(
  p_token_hash text,
  p_questionnaire_version integer,
  p_idempotency_key text,
  p_answers jsonb,
  p_outbox_payload jsonb default '{}'::jsonb
)
returns table (
  submission_id uuid,
  submission_reference text,
  submitted_at timestamptz,
  idempotent_replay boolean,
  error_code text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_link public.intake_links%rowtype;
  v_project public.projects%rowtype;
  v_client public.clients%rowtype;
  v_qv public.questionnaire_versions%rowtype;
  v_existing public.submissions%rowtype;
  v_submission_id uuid;
  v_reference text;
  v_submitted_at timestamptz := now();
  v_job_id uuid := gen_random_uuid();
  v_attempt integer := 0;
  v_merged_payload jsonb;
begin
  -- Lock the invitation row to serialize concurrent submissions on the same token
  select *
  into v_link
  from public.intake_links
  where token_hash = p_token_hash
  for update;

  if not found then
    return query select null::uuid, null::text, null::timestamptz, false, 'INVITATION_NOT_FOUND'::text;
    return;
  end if;

  -- Idempotent replay check before enforcing exhausted count
  select *
  into v_existing
  from public.submissions
  where intake_link_id = v_link.id
    and idempotency_key = p_idempotency_key;

  if found then
    return query select
      v_existing.id,
      v_existing.submission_reference,
      v_existing.submitted_at,
      true,
      null::text;
    return;
  end if;

  if v_link.status = 'revoked' or v_link.revoked_at is not null then
    return query select null::uuid, null::text, null::timestamptz, false, 'INVITATION_REVOKED'::text;
    return;
  end if;

  if v_link.expires_at <= now() or v_link.status = 'expired' then
    return query select null::uuid, null::text, null::timestamptz, false, 'INVITATION_EXPIRED'::text;
    return;
  end if;

  if v_link.status = 'exhausted' or v_link.submission_count >= v_link.max_submissions then
    return query select null::uuid, null::text, null::timestamptz, false, 'INVITATION_ALREADY_SUBMITTED'::text;
    return;
  end if;

  select *
  into v_qv
  from public.questionnaire_versions
  where id = v_link.questionnaire_version_id;

  if not found or v_qv.version_number <> p_questionnaire_version then
    return query select null::uuid, null::text, null::timestamptz, false, 'VERSION_MISMATCH'::text;
    return;
  end if;

  select *
  into v_project
  from public.projects
  where id = v_link.project_id
    and workspace_id = v_link.workspace_id;

  if not found then
    return query select null::uuid, null::text, null::timestamptz, false, 'PROJECT_NOT_FOUND'::text;
    return;
  end if;

  select *
  into v_client
  from public.clients
  where id = v_project.client_id
    and workspace_id = v_link.workspace_id;

  if not found then
    return query select null::uuid, null::text, null::timestamptz, false, 'CLIENT_NOT_FOUND'::text;
    return;
  end if;

  -- Generate a unique human-readable submission reference: SB-YYYY-XXXXXX
  loop
    v_attempt := v_attempt + 1;
    v_reference := 'SB-' || to_char(v_submitted_at at time zone 'UTC', 'YYYY') || '-' ||
      upper(substring(encode(extensions.gen_random_bytes(4), 'hex') from 1 for 6));
    exit when not exists (
      select 1 from public.submissions s where s.submission_reference = v_reference
    );
    if v_attempt > 10 then
      raise exception 'Unable to allocate unique submission reference';
    end if;
  end loop;

  insert into public.submissions (
    workspace_id,
    client_id,
    project_id,
    questionnaire_version_id,
    intake_link_id,
    submission_reference,
    answers,
    status,
    idempotency_key,
    submitted_at
  )
  values (
    v_link.workspace_id,
    v_client.id,
    v_project.id,
    v_qv.id,
    v_link.id,
    v_reference,
    p_answers,
    'received',
    p_idempotency_key,
    v_submitted_at
  )
  returning id into v_submission_id;

  update public.intake_links
  set
    submission_count = submission_count + 1,
    status = case
      when submission_count + 1 >= max_submissions then 'exhausted'::public.intake_link_status
      else status
    end
  where id = v_link.id;

  v_merged_payload := coalesce(p_outbox_payload, '{}'::jsonb) || jsonb_build_object(
    'eventId', v_job_id,
    'submissionId', v_submission_id,
    'submissionReference', v_reference,
    'submittedAt', v_submitted_at,
    'projectName', v_project.name,
    'clientBusinessName', v_client.business_name
  );

  insert into public.integration_jobs (
    id,
    workspace_id,
    submission_id,
    event_type,
    event_version,
    payload,
    status,
    available_at
  )
  values (
    v_job_id,
    v_link.workspace_id,
    v_submission_id,
    'submission.received',
    1,
    v_merged_payload,
    'pending',
    now()
  );

  return query select v_submission_id, v_reference, v_submitted_at, false, null::text;
end;
$$;

revoke all on function public.submit_intake_response(text, integer, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.submit_intake_response(text, integer, text, jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 6. Google Workspace Outbox Worker RPCs (Service Role Only)
-- ---------------------------------------------------------------------------

create or replace function public.claim_google_workspace_jobs(
  p_limit integer default 10,
  p_lease_seconds integer default 120
)
returns table (
  id uuid,
  event_id uuid,
  event_type text,
  event_version integer,
  attempts integer,
  max_attempts integer,
  payload jsonb
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 25));
  v_lease integer := greatest(30, least(coalesce(p_lease_seconds, 120), 600));
begin
  return query
  with candidate as (
    select ij.id
    from public.integration_jobs ij
    where (
      (ij.status = 'pending' and ij.available_at <= now())
      or (ij.status = 'processing' and ij.locked_until is not null and ij.locked_until < now())
    )
      and ij.attempts < ij.max_attempts
    order by ij.available_at asc, ij.created_at asc
    limit v_limit
    for update skip locked
  ),
  claimed as (
    update public.integration_jobs ij
    set
      status = 'processing',
      locked_until = now() + make_interval(secs => v_lease)
    from candidate c
    where ij.id = c.id
    returning ij.*
  )
  select
    claimed.id,
    claimed.id as event_id,
    claimed.event_type,
    claimed.event_version,
    claimed.attempts,
    claimed.max_attempts,
    claimed.payload
  from claimed;
end;
$$;

revoke all on function public.claim_google_workspace_jobs(integer, integer) from public, anon, authenticated;
grant execute on function public.claim_google_workspace_jobs(integer, integer) to service_role;

create or replace function public.ack_google_workspace_job(
  p_job_id uuid,
  p_event_id uuid,
  p_duration_ms integer default null,
  p_metadata jsonb default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_job public.integration_jobs%rowtype;
begin
  if p_job_id is null or p_event_id is null or p_job_id <> p_event_id then
    return false;
  end if;

  select *
  into v_job
  from public.integration_jobs
  where id = p_job_id
  for update;

  if not found then
    return false;
  end if;

  if v_job.status = 'succeeded' then
    return true;
  end if;

  update public.integration_jobs
  set
    status = 'succeeded',
    attempts = v_job.attempts + 1,
    locked_until = null,
    last_error = null,
    processed_at = now()
  where id = v_job.id;

  insert into public.integration_job_attempts (
    integration_job_id,
    attempt_number,
    status,
    duration_ms,
    response_metadata
  )
  values (
    v_job.id,
    v_job.attempts + 1,
    'succeeded',
    p_duration_ms,
    p_metadata
  );

  return true;
end;
$$;

revoke all on function public.ack_google_workspace_job(uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.ack_google_workspace_job(uuid, uuid, integer, jsonb) to service_role;

create or replace function public.fail_google_workspace_job(
  p_job_id uuid,
  p_event_id uuid,
  p_error text,
  p_backoff_seconds integer default 60,
  p_duration_ms integer default null
)
returns table (
  recorded boolean,
  next_status public.integration_job_status,
  next_available_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_job public.integration_jobs%rowtype;
  v_new_attempts integer;
  v_next_status public.integration_job_status;
  v_backoff integer := greatest(15, least(coalesce(p_backoff_seconds, 60), 3600));
  v_next_available timestamptz;
  v_safe_error text;
begin
  if p_job_id is null or p_event_id is null or p_job_id <> p_event_id then
    return query select false, null::public.integration_job_status, null::timestamptz;
    return;
  end if;

  select *
  into v_job
  from public.integration_jobs
  where id = p_job_id
  for update;

  if not found then
    return query select false, null::public.integration_job_status, null::timestamptz;
    return;
  end if;

  v_safe_error := left(regexp_replace(coalesce(p_error, 'Unknown worker error'), '[\x00-\x1F\x7F]', ' ', 'g'), 500);
  v_new_attempts := v_job.attempts + 1;

  if v_new_attempts >= v_job.max_attempts then
    v_next_status := 'dead_letter';
    v_next_available := v_job.available_at;
  else
    v_next_status := 'pending';
    v_next_available := now() + make_interval(secs => v_backoff);
  end if;

  update public.integration_jobs
  set
    status = v_next_status,
    attempts = v_new_attempts,
    available_at = v_next_available,
    locked_until = null,
    last_error = v_safe_error
  where id = v_job.id;

  insert into public.integration_job_attempts (
    integration_job_id,
    attempt_number,
    status,
    duration_ms,
    error_message
  )
  values (
    v_job.id,
    v_new_attempts,
    'failed',
    p_duration_ms,
    v_safe_error
  );

  return query select true, v_next_status, v_next_available;
end;
$$;

revoke all on function public.fail_google_workspace_job(uuid, uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.fail_google_workspace_job(uuid, uuid, text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- 7. Studio Owner Retry RPC (Authenticated Workspace Owner/Admin)
-- ---------------------------------------------------------------------------

create or replace function public.retry_integration_job(p_job_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_job public.integration_jobs%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select *
  into v_job
  from public.integration_jobs
  where id = p_job_id
  for update;

  if not found then
    return false;
  end if;

  if not public.has_workspace_role(v_job.workspace_id, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'Insufficient permissions to retry integration job.' using errcode = '42501';
  end if;

  if v_job.status = 'succeeded' then
    return false;
  end if;

  update public.integration_jobs
  set
    status = 'pending',
    available_at = now(),
    locked_until = null,
    max_attempts = greatest(v_job.max_attempts, v_job.attempts + 3)
  where id = v_job.id;

  return true;
end;
$$;

revoke all on function public.retry_integration_job(uuid) from public;
grant execute on function public.retry_integration_job(uuid) to authenticated;
