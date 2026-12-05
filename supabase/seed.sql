-- Studio Brief V1 — Optional Local Development Seed
-- Note: Production workspaces and templates are created automatically by
-- public.create_studio_workspace() when the first studio owner completes onboarding.
-- This file documents how to inspect seeded questionnaire versions in local PostgreSQL.

-- Example verification query:
-- select qt.name, qv.version_number, qv.status, qv.published_at
-- from public.questionnaire_templates qt
-- join public.questionnaire_versions qv on qv.template_id = qt.id;
