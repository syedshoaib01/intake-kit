# Studio Brief — API Contracts

All API endpoints validate inputs with Zod, return structured JSON (`{ error: { code, message, details? } }` on error), and never leak database internals or secrets.

---

## 1. Public Endpoints (Token-Gated, No User Auth)

### `GET /api/public/intakes/[token]`
Resolves an invitation token for rendering or checking status.
- **Headers**: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow`.
- **200 OK**:
  ```json
  {
    "invitation": {
      "status": "active",
      "expiresAt": "2026-12-20T12:00:00.000Z",
      "projectName": "Studio Atelier Website",
      "clientBusinessName": "Atelier Noor",
      "clientContactName": "Noor Ali",
      "businessCategoryHint": "Interior Design",
      "questionnaire": {
        "slug": "website-discovery-v1",
        "versionNumber": 1,
        "title": "Website Discovery Questionnaire"
      }
    }
  }
  ```
- **404 / 410**: Returns sanitized status (`not_found`, `expired`, `revoked`, `already_submitted`) without exposing `token_hash` or internal IDs.

### `POST /api/public/intakes/[token]/submissions`
Submits completed questionnaire responses transactionally.
- **Rate limit**: Enforced per IP + token hash.
- **Body size limit**: 128 KB max.
- **Request Body**:
  ```json
  {
    "questionnaireVersion": 1,
    "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000",
    "answers": { "...": "validated against website-discovery-v1 Zod schema" }
  }
  ```
- **201 Created** (or **200 OK** on idempotent replay):
  ```json
  {
    "submission": {
      "id": "uuid",
      "submissionReference": "SB-2026-4F9A1C",
      "submittedAt": "2026-12-05T17:00:00.000Z",
      "idempotentReplay": false
    }
  }
  ```
- **Errors**:
  - `400 VALIDATION_ERROR`: Zod validation issues mapped safely.
  - `404 INVITATION_NOT_FOUND`
  - `409 INVITATION_ALREADY_SUBMITTED`
  - `410 INVITATION_EXPIRED` or `INVITATION_REVOKED`
  - `429 RATE_LIMITED`

---

## 2. Studio Endpoints (Authenticated Studio Owner/Member)

All `/api/studio/*` routes verify the Supabase session via `supabase.auth.getUser()` and enforce workspace membership via RLS and server checks.

### `POST /api/studio/workspace/bootstrap`
Creates the first studio workspace and owner membership (`create_studio_workspace` RPC).
- **Request**: `{ "name": "Studio North", "slug": "studio-north" }`
- **201 Created**: `{ "workspaceId": "uuid", "slug": "studio-north" }`

### `GET /api/studio/clients` & `POST /api/studio/clients`
Lists or creates clients in the active workspace.

### `GET /api/studio/clients/[id]` & `PATCH /api/studio/clients/[id]`
Reads or updates a client record.

### `GET /api/studio/projects` & `POST /api/studio/projects`
Lists or creates projects in the active workspace.

### `PATCH /api/studio/projects/[id]`
Updates project name, description, or status.

### `POST /api/studio/projects/[id]/invitations`
Creates a new cryptographic invitation (`intake_links`) for the project.
- **Request**: `{ "expiresInDays": 14 }` (1–90 days, default 14)
- **201 Created** (raw token returned **once** at creation time):
  ```json
  {
    "invitation": {
      "id": "uuid",
      "status": "active",
      "expiresAt": "2026-12-19T16:30:00.000Z",
      "shareUrl": "https://app.example.com/d/<raw-token>"
    }
  }
  ```

### `POST /api/studio/invitations/[id]/revoke`
Revokes an active invitation (`status = 'revoked'`).

### `PATCH /api/studio/submissions/[id]/status`
Updates submission status (`received`, `reviewing`, `brief_ready`, `archived`).

### `POST /api/studio/integrations/jobs/[id]/retry`
Resets a `dead_letter` (or stalled) integration job to `pending` so the Apps Script worker picks it up on the next poll or manual sync.

---

## 3. Internal Integration Endpoints (Google Apps Script Worker)

Protected by `Authorization: Bearer <GOOGLE_SHEETS_SYNC_SECRET>` verified with `crypto.timingSafeEqual`. Never called by browser clients.

### `GET /api/internal/google-workspace/jobs?limit=10`
Claims up to `limit` (clamped `1..25`) eligible integration jobs atomically with a 120-second lease.
- **200 OK**:
  ```json
  {
    "jobs": [
      {
        "id": "job-uuid",
        "eventId": "job-uuid",
        "eventType": "submission.received",
        "eventVersion": 1,
        "attempts": 0,
        "maxAttempts": 5,
        "payload": {
          "eventId": "job-uuid",
          "submissionId": "sub-uuid",
          "submissionReference": "SB-2026-4F9A1C",
          "submittedAt": "2026-12-05T17:00:00.000Z",
          "studioName": "Atelier Noor",
          "contactPerson": "Noor Ali",
          "email": "noor@ateliernoor.com",
          "phone": "+971 50 123 4567",
          "businessCategory": "Interior Design",
          "projectName": "Atelier Noor Flagship Website",
          "primaryWebsiteGoal": "Attract premium clients",
          "expectedLaunch": "2–3 months"
        }
      }
    ]
  }
  ```

### `POST /api/internal/google-workspace/jobs/ack`
Marks a claimed job as `succeeded`.
- **Request**: `{ "jobId": "uuid", "eventId": "uuid", "status": "succeeded", "durationMs": 420, "metadata": { "rowNumber": 12 } }`
- **200 OK**: `{ "acknowledged": true, "jobId": "uuid" }`

### `POST /api/internal/google-workspace/jobs/fail`
Records a failed attempt, calculates exponential backoff, and either reschedules (`pending`) or marks `dead_letter`.
- **Request**: `{ "jobId": "uuid", "eventId": "uuid", "error": "Spreadsheet service temporarily unavailable", "durationMs": 900 }`
- **200 OK**: `{ "recorded": true, "jobId": "uuid", "status": "pending", "nextAvailableAt": "..." }`
