import { getOptionLabel } from "@/features/questionnaire/definitions/website-discovery-v1";
import type { WebsiteDiscoveryV1Answers } from "@/features/questionnaire/schemas/website-discovery-v1";

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/**
 * Sanitizes a string before inserting into Google Sheets so untrusted client input
 * cannot be interpreted as a spreadsheet formula (CSV/Sheets formula injection defense).
 */
export function sanitizeSpreadsheetCell(
  value: unknown,
  maxLength = 500
): string {
  if (value === null || value === undefined) {
    return "";
  }
  const raw = String(value)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, " ")
    .trim();

  if (!raw) {
    return "";
  }

  const guarded = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;
  return guarded.slice(0, maxLength);
}

/**
 * Computes capped exponential retry delay in seconds for failed integration jobs.
 * Attempt 1 -> 60s, 2 -> 120s, 3 -> 240s, 4 -> 480s, capped at 3600s.
 */
export function calculateRetryBackoffSeconds(nextAttemptNumber: number): number {
  const safeAttempt = Math.max(1, Math.floor(nextAttemptNumber));
  return Math.min(60 * 2 ** (safeAttempt - 1), 3600);
}

export interface GoogleSheetsOutboxPayload {
  studioName: string;
  contactPerson: string;
  email: string;
  phone: string;
  businessCategory: string;
  primaryWebsiteGoal: string;
  expectedLaunch: string;
}

/**
 * Extracts and sanitizes the operational summary fields written to Google Sheets Intake Inbox.
 */
export function buildSubmissionOutboxPayload(
  answers: WebsiteDiscoveryV1Answers
): GoogleSheetsOutboxPayload {
  return {
    studioName: sanitizeSpreadsheetCell(answers.studio_name, 160),
    contactPerson: sanitizeSpreadsheetCell(answers.contact_name, 120),
    email: sanitizeSpreadsheetCell(answers.business_email, 254),
    phone: sanitizeSpreadsheetCell(answers.preferred_phone, 40),
    businessCategory: sanitizeSpreadsheetCell(
      getOptionLabel(answers.business_category),
      80
    ),
    primaryWebsiteGoal: sanitizeSpreadsheetCell(
      getOptionLabel(answers.primary_goal),
      120
    ),
    expectedLaunch: sanitizeSpreadsheetCell(
      getOptionLabel(answers.launch_timeline),
      80
    ),
  };
}
