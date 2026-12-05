# Studio Brief — Production Deployment Guide

## 1. Supabase Setup

1. Create a Supabase project in your target region.
2. Disable public signups under **Authentication → Providers → Email**.
3. Apply migrations:
   - [`supabase/migrations/202612050001_initial_schema.sql`](../supabase/migrations/202612050001_initial_schema.sql)
   - [`supabase/migrations/202612050002_rls_and_functions.sql`](../supabase/migrations/202612050002_rls_and_functions.sql)
4. Create the studio owner user manually under **Authentication → Users** with **Auto Confirm User** enabled.
5. Collect `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY`.

## 2. Generate Integration Secret

```bash
openssl rand -hex 32
```

Use this exact value for both `GOOGLE_SHEETS_SYNC_SECRET` (Vercel) and `STUDIO_BRIEF_INTEGRATION_SECRET` (Google Apps Script).

## 3. Vercel Deployment

1. Connect the repository to Vercel.
2. Set environment variables for **Production** (and Preview if desired):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `APP_BASE_URL` (e.g., `https://briefs.yourstudio.com`)
   - `GOOGLE_SHEETS_SYNC_SECRET`
3. Trigger deployment and verify `https://<your-domain>/api/health` returns `200 OK`.

## 4. First-Run Studio Bootstrap

1. Visit `https://<your-domain>/login`.
2. Sign in with the Supabase owner user created in Step 1.
3. Complete `/onboarding` to provision your workspace and `Website Discovery Questionnaire` v1.

## 5. Google Apps Script & Sheets Setup

Follow [`integrations/google-apps-script/README.md`](../integrations/google-apps-script/README.md):
1. Deploy `Code.gs` and `appsscript.json`.
2. Configure `STUDIO_BRIEF_API_BASE_URL` and `STUDIO_BRIEF_INTEGRATION_SECRET`.
3. Run `setupGoogleWorkflow()`, authorize permissions, run `testConnection()`, then run `installSyncTrigger()`.

## 6. Production Smoke Test

1. Create a test client and project in `/clients` and `/projects`.
2. Generate an invitation link and open it in an incognito mobile/desktop browser.
3. Complete all 6 stages and submit.
4. Verify confirmation screen + reference number (`SB-YYYY-XXXXXX`), inspect submission in `/submissions`, and run `syncPendingJobs()` in Apps Script to confirm the row appears in Google Sheets `Intake Inbox` and status updates to `Synced to Sheets`.
