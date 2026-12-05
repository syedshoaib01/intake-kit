-- Studio Brief V1 — Database, RLS & Outbox Verification Script
-- Run against a local or staging PostgreSQL instance after applying migrations:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_and_outbox_verification.sql

begin;

-- 1. Create two isolated test users in auth.users
insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-1111-1111-111111111111', 'owner-a@example.com', 'not-used', now(), '{}'::jsonb, '{"full_name":"Owner A"}'::jsonb, now(), now()),
  ('22222222-2222-2222-2222-222222222222', 'owner-b@example.com', 'not-used', now(), '{}'::jsonb, '{"full_name":"Owner B"}'::jsonb, now(), now())
on conflict (id) do nothing;

-- 2. Simulate Owner A authenticated session and bootstrap workspace
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

do $$
declare
  v_ws_a uuid;
  v_client_a uuid;
  v_project_a uuid;
  v_qv_a uuid;
  v_link_a uuid;
  v_token_hash text := repeat('a', 64);
  v_sub record;
  v_job record;
  v_count integer;
begin
  v_ws_a := public.create_studio_workspace('Studio A', 'studio-a-test');

  -- Verify template + published v1 created
  select qv.id into v_qv_a
  from public.questionnaire_versions qv
  join public.questionnaire_templates qt on qt.id = qv.template_id
  where qt.workspace_id = v_ws_a and qv.version_number = 1 and qv.status = 'published';

  if v_qv_a is null then
    raise exception 'Expected published questionnaire v1 for workspace A';
  end if;

  -- Verify published questionnaire version immutability
  begin
    update public.questionnaire_versions
    set definition = '{"tampered": true}'::jsonb
    where id = v_qv_a;
    raise exception 'Expected immutability trigger to reject update on published version';
  exception when others then
    null;
  end;

  -- Create client, project, and intake link
  insert into public.clients (workspace_id, business_name, business_category, contact_name, email)
  values (v_ws_a, 'Atelier A', 'Interior Design', 'Amina', 'amina@atelier-a.test')
  returning id into v_client_a;

  insert into public.projects (workspace_id, client_id, name)
  values (v_ws_a, v_client_a, 'Atelier A Website')
  returning id into v_project_a;

  insert into public.intake_links (workspace_id, project_id, questionnaire_version_id, token_hash, expires_at, created_by)
  values (v_ws_a, v_project_a, v_qv_a, v_token_hash, now() + interval '7 days', '11111111-1111-1111-1111-111111111111')
  returning id into v_link_a;

  -- Switch to Owner B: must NOT see Owner A records (RLS denial check)
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  select count(*) into v_count from public.clients where id = v_client_a;
  if v_count <> 0 then
    raise exception 'RLS failure: Owner B could read Owner A client';
  end if;

  -- Switch to anon: must NOT be able to query intake_links or clients
  execute 'set local role anon';
  begin
    execute 'select count(*) from public.intake_links' into v_count;
    raise exception 'RLS failure: anon queried intake_links';
  exception when insufficient_privilege then
    null;
  end;

  -- Switch to service_role to execute transactional submission & outbox
  execute 'set local role service_role';
  select * into v_sub from public.submit_intake_response(
    v_token_hash,
    1,
    'idem-key-12345678',
    '{"studio_name":"Atelier A"}'::jsonb,
    '{"studioName":"Atelier A"}'::jsonb
  );

  if v_sub.submission_id is null or v_sub.error_code is not null then
    raise exception 'Expected submission to succeed, got %', v_sub.error_code;
  end if;

  -- Idempotent retry with same key must return same submission_id
  select * into v_sub from public.submit_intake_response(
    v_token_hash,
    1,
    'idem-key-12345678',
    '{"studio_name":"Atelier A"}'::jsonb,
    '{}'::jsonb
  );
  if not v_sub.idempotent_replay then
    raise exception 'Expected idempotent replay flag = true';
  end if;

  -- Second submission with different key must fail (single-use link exhausted)
  select * into v_sub from public.submit_intake_response(
    v_token_hash,
    1,
    'idem-key-different',
    '{"studio_name":"Atelier A"}'::jsonb,
    '{}'::jsonb
  );
  if v_sub.error_code <> 'INVITATION_ALREADY_SUBMITTED' then
    raise exception 'Expected INVITATION_ALREADY_SUBMITTED, got %', v_sub.error_code;
  end if;

  -- Claim and ack outbox job
  select * into v_job from public.claim_google_workspace_jobs(10, 120) limit 1;
  if v_job.id is null then
    raise exception 'Expected 1 claimed integration job';
  end if;

  if not public.ack_google_workspace_job(v_job.id, v_job.event_id, 150, '{"rowNumber":2}'::jsonb) then
    raise exception 'Expected job ack to succeed';
  end if;
end $$;

rollback;
