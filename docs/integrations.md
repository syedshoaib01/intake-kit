# Studio Brief — Google Workspace Integration

## 1. Architecture Summary

Studio Brief uses the **Transactional Outbox** pattern combined with an **outbound polling worker** in Google Apps Script.

- Next.js never calls Google Apps Script via a public webhook URL.
- Google Apps Script calls Next.js over HTTPS (`UrlFetchApp.fetch`) using a shared Bearer secret stored in Script Properties and Vercel environment variables.
- If Google Sheets is unavailable or misconfigured, client submissions remain safely persisted in Supabase PostgreSQL.

## 2. Delivery Semantics & Idempotency

- **Delivery guarantee**: At-least-once delivery from PostgreSQL to Google Sheets, paired with idempotent writes keyed by `eventId` (the `integration_jobs.id`).
- **Lease recovery**: When `GET /api/internal/google-workspace/jobs` claims jobs, it sets `status = 'processing'` and `locked_until = now() + 120 seconds`. If Apps Script crashes before calling `/ack` or `/fail`, the lease expires automatically and the job can be reclaimed.
- **Retry backoff**: Exponential backoff (`60s * 2^(attempt-1)`, capped at `3600s` / 1 hour) up to `max_attempts` (default `5`). Exceeding `max_attempts` transitions the job to `dead_letter`, which is surfaced in the Studio dashboard with a one-click **Retry Sync** button.

## 3. Google Sheets Structure

- **Spreadsheet name**: `Studio Brief — Intake Operations`
- **Sheet name**: `Intake Inbox`
- **Columns (1–14)**:
  1. `Event ID` (machine idempotency key)
  2. `Submission Reference`
  3. `Submitted At`
  4. `Studio Name`
  5. `Contact Person`
  6. `Email`
  7. `Phone`
  8. `Business Category`
  9. `Project Name`
  10. `Primary Website Goal`
  11. `Expected Launch`
  12. `Review Stage` (manual dropdown: `New`, `Reviewing`, `Meeting Scheduled`, `Brief Ready`, `Closed`)
  13. `Next Action` (manual)
  14. `Internal Notes` (manual)

Columns 12–14 belong strictly to the operator in Google Sheets and are **never overwritten** on duplicate/retry encounters and **never synced back** to Supabase in V1.

## 4. Security Controls

- **Constant-time authentication**: Bearer tokens on `/api/internal/google-workspace/*` are validated using SHA-256 + `crypto.timingSafeEqual`.
- **Concurrency lock**: Apps Script acquires `LockService.getScriptLock()` before reading/appending rows.
- **Spreadsheet formula injection prevention**: Both Next.js payload preparation and Apps Script sanitize leading `=`, `+`, `-`, `@`, tab, and carriage return characters by prefixing with a single quote (`'`), preventing formula execution in Google Sheets.
