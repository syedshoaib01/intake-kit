# Studio Brief — Google Apps Script Integration Guide

This directory contains the outbound polling worker that syncs submitted client discovery briefs from your Studio Brief Next.js application into a Google Sheet named **`Studio Brief — Intake Operations`** (`Intake Inbox` tab).

> **Important boundary:** Supabase PostgreSQL remains the primary source of truth. The final three columns in Google Sheets (`Review Stage`, `Next Action`, `Internal Notes`) are owned manually by you in Google Sheets and are never overwritten on retries or synced back to Supabase in V1.

---

## Option A: Beginner-Friendly Manual Setup (Recommended)

1. **Open Google Apps Script**
   - Visit [https://script.google.com](https://script.google.com) while signed into your studio Google account.
   - Click **New project** and rename it to `Studio Brief Sync`.

2. **Copy Project Files**
   - Open `Code.gs` in the Apps Script editor and replace its entire contents with [`Code.gs`](./Code.gs).
   - Click **Project Settings** (gear icon) and check **Show "appsscript.json" manifest file in editor**.
   - Return to the **Editor**, open `appsscript.json`, and replace it with [`appsscript.json`](./appsscript.json).

3. **Configure Script Properties**
   - Open **Project Settings → Script Properties → Edit script properties**.
   - Add these two properties:
     - `STUDIO_BRIEF_API_BASE_URL`: Your deployed Studio Brief URL (for example, `https://studio-brief.vercel.app`, with no trailing slash).
     - `STUDIO_BRIEF_INTEGRATION_SECRET`: The exact value of `GOOGLE_SHEETS_SYNC_SECRET` configured in Vercel.
   - Leave `STUDIO_BRIEF_SPREADSHEET_ID` unset for now — `setupGoogleWorkflow()` will create the spreadsheet and store its ID automatically. *(If you want to reuse an existing spreadsheet, paste its ID into `STUDIO_BRIEF_SPREADSHEET_ID` before running setup.)*

4. **Create the Spreadsheet & Authorise Permissions**
   - In the Apps Script editor toolbar, select **`setupGoogleWorkflow`** from the function dropdown and click **Run**.
   - Google will ask you to authorize access to Google Sheets and external HTTP requests (`UrlFetchApp`). Review and approve.
   - Open **Execution log** to see the URL of your new **`Studio Brief — Intake Operations`** spreadsheet.

5. **Verify Connectivity**
   - Select **`testConnection`** in the function dropdown and click **Run**.
   - Confirm the log prints `Studio Brief API connection succeeded (HTTP 200).`

6. **Install the 5-Minute Sync Trigger**
   - Select **`installSyncTrigger`** and click **Run**.
   - Open **Triggers** (alarm clock icon) to confirm a time-driven trigger runs `syncPendingJobs` every 5 minutes.
   - You can also run **`syncPendingJobs`** manually at any time from the editor to sync immediately.

---

## Option B: Optional CLI Setup with `clasp`

If you have Google's `clasp` CLI installed and authenticated (`npx @google/clasp login`):

```bash
cd integrations/google-apps-script
npx @google/clasp create --type standalone --title "Studio Brief Sync" --rootDir .
npx @google/clasp push
```

Then configure the Script Properties and run `setupGoogleWorkflow`, `testConnection`, and `installSyncTrigger` from the Apps Script web editor (`npx @google/clasp open`).

---

## Verification & Test Procedure

1. **Spreadsheet creation**: Run `setupGoogleWorkflow()` twice and verify that no duplicate headers or rows are added and existing data remains untouched.
2. **Connectivity**: Run `testConnection()` with a valid secret (`HTTP 200`), and verify an invalid secret fails cleanly.
3. **End-to-end sync**:
   - Submit a test discovery questionnaire in Studio Brief.
   - Run `syncPendingJobs()` manually in Apps Script.
   - Confirm a new row appears in `Intake Inbox` with `Review Stage = New`.
   - Confirm the submission detail page in Studio Brief now displays **`Synced to Sheets`**.
4. **Idempotency / duplicate detection**:
   - Copy an existing `Event ID` or trigger a retry from Studio Brief.
   - Confirm `syncPendingJobs()` logs `Duplicate Event ID detected` and acknowledges without creating a duplicate row or overwriting `Review Stage`, `Next Action`, or `Internal Notes`.
5. **Failure & retry**:
   - Temporarily set an invalid spreadsheet ID, run `syncPendingJobs()`, verify the job records an error attempt in Studio Brief, then restore the valid ID and retry.
