/**
 * Studio Brief — Google Apps Script Outbound Polling Worker
 *
 * Source of truth: Supabase PostgreSQL owns submissions and job state.
 * Google Sheets owns manual operational workflow columns (Review Stage, Next Action, Internal Notes).
 *
 * Required Script Properties:
 *   - STUDIO_BRIEF_API_BASE_URL       e.g. https://your-studio-brief.vercel.app
 *   - STUDIO_BRIEF_INTEGRATION_SECRET Matching GOOGLE_SHEETS_SYNC_SECRET in Vercel
 *   - STUDIO_BRIEF_SPREADSHEET_ID     Created automatically by setupGoogleWorkflow() if blank
 */

var SPREADSHEET_NAME = "Studio Brief — Intake Operations";
var SHEET_NAME = "Intake Inbox";
var JOB_BATCH_LIMIT = 10;

var HEADERS = [
  "Event ID",
  "Submission Reference",
  "Submitted At",
  "Studio Name",
  "Contact Person",
  "Email",
  "Phone",
  "Business Category",
  "Project Name",
  "Primary Website Goal",
  "Expected Launch",
  "Review Stage",
  "Next Action",
  "Internal Notes",
];

var REVIEW_STAGE_OPTIONS = [
  "New",
  "Reviewing",
  "Meeting Scheduled",
  "Brief Ready",
  "Closed",
];

/**
 * Idempotently configures the Google Sheet, headers, formatting, and Review Stage dropdown.
 * Safe to re-run: never deletes or overwrites existing rows.
 */
function setupGoogleWorkflow() {
  var props = PropertiesService.getScriptProperties();
  var spreadsheetId = props.getProperty("STUDIO_BRIEF_SPREADSHEET_ID");
  var ss;

  if (spreadsheetId) {
    ss = SpreadsheetApp.openById(spreadsheetId);
  } else {
    ss = SpreadsheetApp.create(SPREADSHEET_NAME);
    spreadsheetId = ss.getId();
    props.setProperty("STUDIO_BRIEF_SPREADSHEET_ID", spreadsheetId);
  }

  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    var firstSheet = ss.getSheets()[0];
    if (firstSheet && firstSheet.getLastRow() === 0 && firstSheet.getName() === "Sheet1") {
      firstSheet.setName(SHEET_NAME);
      sheet = firstSheet;
    } else {
      sheet = ss.insertSheet(SHEET_NAME);
    }
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#EFEAE0");
    headerRange.setFontColor("#1F1E1B");
  }

  applyReviewStageValidation_(sheet);

  Logger.log(
    "Setup complete. Spreadsheet URL: " +
      ss.getUrl() +
      " | ID: " +
      spreadsheetId +
      ". Ensure STUDIO_BRIEF_API_BASE_URL and STUDIO_BRIEF_INTEGRATION_SECRET are set in Project Settings -> Script Properties."
  );

  return {
    spreadsheetId: spreadsheetId,
    spreadsheetUrl: ss.getUrl(),
    sheetName: SHEET_NAME,
  };
}

/**
 * Verifies API connectivity and bearer authentication against the Next.js internal jobs endpoint.
 */
function testConnection() {
  var cfg = getRequiredConfig_();
  var url = cfg.baseUrl + "/api/internal/google-workspace/jobs?limit=1";
  var response = UrlFetchApp.fetch(url, {
    method: "get",
    headers: {
      Authorization: "Bearer " + cfg.secret,
      Accept: "application/json",
    },
    muteHttpExceptions: true,
  });

  var code = response.getResponseCode();
  if (code !== 200) {
    throw new Error(
      "Connection test failed with HTTP " + code + ": " + sanitizeError_(response.getContentText())
    );
  }

  Logger.log("Studio Brief API connection succeeded (HTTP 200).");
  return true;
}

/**
 * Installs a 5-minute time-driven trigger for syncPendingJobs().
 * Removes existing syncPendingJobs triggers first to avoid duplicate schedules.
 */
function installSyncTrigger() {
  removeSyncTrigger();
  ScriptApp.newTrigger("syncPendingJobs").timeBased().everyMinutes(5).create();
  Logger.log("Installed 5-minute syncPendingJobs trigger.");
}

/**
 * Removes all triggers associated with syncPendingJobs().
 */
function removeSyncTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "syncPendingJobs") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

/**
 * Main polling worker (run automatically every 5 minutes or manually from Apps Script Editor).
 */
function syncPendingJobs() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    Logger.log("Another syncPendingJobs execution holds the lock; skipping this run.");
    return;
  }

  try {
    var cfg = getRequiredConfig_();
    var sheet = getInboxSheet_(cfg.spreadsheetId);
    var jobs = fetchPendingJobs_(cfg.baseUrl, cfg.secret, JOB_BATCH_LIMIT);

    if (jobs.length === 0) {
      Logger.log("No pending Studio Brief integration jobs.");
      return;
    }

    var existingEventIds = collectExistingEventIds_(sheet);

    for (var i = 0; i < jobs.length; i++) {
      var job = jobs[i];
      var startedAt = Date.now();
      try {
        var result = processJob(sheet, existingEventIds, job);
        var durationMs = Date.now() - startedAt;
        acknowledgeJob(cfg.baseUrl, cfg.secret, job.id, job.eventId, durationMs, result);
      } catch (err) {
        var failDurationMs = Date.now() - startedAt;
        var errorMsg = sanitizeError_(err && err.message ? err.message : String(err));
        Logger.log("Job " + job.id + " failed: " + errorMsg);
        reportJobFailure(cfg.baseUrl, cfg.secret, job.id, job.eventId, errorMsg, failDurationMs);
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Idempotently appends one job to the Intake Inbox sheet if its Event ID is not yet present.
 * Never overwrites Review Stage, Next Action, or Internal Notes on existing rows.
 */
function processJob(sheet, existingEventIds, job) {
  var eventId = String(job.eventId || job.id || "").trim();
  if (!eventId) {
    throw new Error("Missing eventId in integration job.");
  }

  if (existingEventIds[eventId]) {
    Logger.log("Duplicate Event ID detected (" + eventId + "); skipping append and acknowledging.");
    return {
      deduplicated: true,
      rowNumber: existingEventIds[eventId],
    };
  }

  var p = job.payload || {};
  var rowValues = [
    sanitizeSheetCell_(eventId),
    sanitizeSheetCell_(p.submissionReference || ""),
    sanitizeSheetCell_(p.submittedAt || ""),
    sanitizeSheetCell_(p.studioName || ""),
    sanitizeSheetCell_(p.contactPerson || ""),
    sanitizeSheetCell_(p.email || ""),
    sanitizeSheetCell_(p.phone || ""),
    sanitizeSheetCell_(p.businessCategory || ""),
    sanitizeSheetCell_(p.projectName || ""),
    sanitizeSheetCell_(p.primaryWebsiteGoal || ""),
    sanitizeSheetCell_(p.expectedLaunch || ""),
    "New",
    "",
    "",
  ];

  sheet.appendRow(rowValues);
  var newRowNumber = sheet.getLastRow();
  existingEventIds[eventId] = newRowNumber;

  applyReviewStageValidation_(sheet);

  return {
    deduplicated: false,
    rowNumber: newRowNumber,
  };
}

/**
 * Notifies Next.js that an integration job succeeded.
 */
function acknowledgeJob(baseUrl, secret, jobId, eventId, durationMs, metadata) {
  var url = baseUrl + "/api/internal/google-workspace/jobs/ack";
  var response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + secret,
    },
    payload: JSON.stringify({
      jobId: jobId,
      eventId: eventId,
      status: "succeeded",
      durationMs: durationMs,
      metadata: metadata || {},
    }),
    muteHttpExceptions: true,
  });

  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) {
    throw new Error(
      "Acknowledge failed with HTTP " +
        response.getResponseCode() +
        ": " +
        sanitizeError_(response.getContentText())
    );
  }
}

/**
 * Reports an integration error back to Next.js so retry backoff or dead-lettering occurs.
 */
function reportJobFailure(baseUrl, secret, jobId, eventId, errorMessage, durationMs) {
  var url = baseUrl + "/api/internal/google-workspace/jobs/fail";
  UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + secret,
    },
    payload: JSON.stringify({
      jobId: jobId,
      eventId: eventId,
      error: sanitizeError_(errorMessage),
      durationMs: durationMs,
    }),
    muteHttpExceptions: true,
  });
}

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

function getRequiredConfig_() {
  var props = PropertiesService.getScriptProperties();
  var baseUrl = (props.getProperty("STUDIO_BRIEF_API_BASE_URL") || "").replace(/\/+$/, "");
  var secret = props.getProperty("STUDIO_BRIEF_INTEGRATION_SECRET") || "";
  var spreadsheetId = props.getProperty("STUDIO_BRIEF_SPREADSHEET_ID") || "";

  if (!baseUrl || !secret) {
    throw new Error(
      "Missing STUDIO_BRIEF_API_BASE_URL or STUDIO_BRIEF_INTEGRATION_SECRET in Script Properties."
    );
  }
  if (!spreadsheetId) {
    throw new Error(
      "Missing STUDIO_BRIEF_SPREADSHEET_ID. Run setupGoogleWorkflow() first."
    );
  }

  return {
    baseUrl: baseUrl,
    secret: secret,
    spreadsheetId: spreadsheetId,
  };
}

function getInboxSheet_(spreadsheetId) {
  var ss = SpreadsheetApp.openById(spreadsheetId);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error("Sheet '" + SHEET_NAME + "' not found. Run setupGoogleWorkflow().");
  }
  return sheet;
}

function fetchPendingJobs_(baseUrl, secret, limit) {
  var url = baseUrl + "/api/internal/google-workspace/jobs?limit=" + limit;
  var response = UrlFetchApp.fetch(url, {
    method: "get",
    headers: {
      Authorization: "Bearer " + secret,
      Accept: "application/json",
    },
    muteHttpExceptions: true,
  });

  var code = response.getResponseCode();
  if (code !== 200) {
    throw new Error(
      "Fetch jobs failed with HTTP " + code + ": " + sanitizeError_(response.getContentText())
    );
  }

  var parsed = JSON.parse(response.getContentText());
  return parsed && parsed.jobs ? parsed.jobs : [];
}

function collectExistingEventIds_(sheet) {
  var lastRow = sheet.getLastRow();
  var map = {};
  if (lastRow <= 1) {
    return map;
  }
  var values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    var id = String(values[i][0] || "").trim();
    if (id) {
      map[id] = i + 2;
    }
  }
  return map;
}

function applyReviewStageValidation_(sheet) {
  var maxRows = Math.max(sheet.getMaxRows(), 500);
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(REVIEW_STAGE_OPTIONS, true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, 12, maxRows - 1, 1).setDataValidation(rule);
}

/**
 * Neutralizes spreadsheet formula injection by prefixing leading =, +, -, @, tab, or CR.
 */
function sanitizeSheetCell_(value) {
  if (value === null || value === undefined) {
    return "";
  }
  var str = String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, " ").trim();
  if (!str) {
    return "";
  }
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function sanitizeError_(text) {
  return String(text || "Unknown error")
    .replace(/[\x00-\x1F\x7F]/g, " ")
    .slice(0, 450);
}
