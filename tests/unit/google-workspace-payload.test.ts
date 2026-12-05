import { describe, expect, it } from "vitest";
import {
  buildSubmissionOutboxPayload,
  calculateRetryBackoffSeconds,
  sanitizeSpreadsheetCell,
} from "@/integrations/google-workspace/payload";
import { getDefaultDiscoveryAnswers } from "@/features/questionnaire/schemas/website-discovery-v1";

describe("Google Workspace payload construction and sanitization", () => {
  it("neutralizes formula injection characters at the start of cells", () => {
    expect(sanitizeSpreadsheetCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(sanitizeSpreadsheetCell("+cmd|' /C calc'!A0")).toBe(
      "'+cmd|' /C calc'!A0"
    );
    expect(sanitizeSpreadsheetCell("-1+1")).toBe("'-1+1");
    expect(sanitizeSpreadsheetCell("@IMPORTXML()")).toBe("'@IMPORTXML()");
    expect(sanitizeSpreadsheetCell("Atelier\x00 Noor")).toBe("Atelier  Noor");
    expect(sanitizeSpreadsheetCell("Normal Studio")).toBe("Normal Studio");
  });

  it("calculates exponential retry backoff capped at 1 hour", () => {
    expect(calculateRetryBackoffSeconds(1)).toBe(60);
    expect(calculateRetryBackoffSeconds(2)).toBe(120);
    expect(calculateRetryBackoffSeconds(3)).toBe(240);
    expect(calculateRetryBackoffSeconds(4)).toBe(480);
    expect(calculateRetryBackoffSeconds(10)).toBe(3600);
  });

  it("builds sanitized outbox payloads from questionnaire answers", () => {
    const answers = {
      ...getDefaultDiscoveryAnswers(),
      studio_name: "=MaliciousStudio",
      contact_name: "Noor Ali",
      business_email: "noor@atelier.test",
      preferred_phone: "+44 7700 900123",
      business_category: "interior_design" as const,
      primary_goal: "attract_premium_clients",
      launch_timeline: "2_to_3_months",
      accuracy_confirmed: true as const,
    };

    const payload = buildSubmissionOutboxPayload(answers);
    expect(payload.studioName).toBe("'=MaliciousStudio");
    expect(payload.businessCategory).toBe("Interior Design");
    expect(payload.primaryWebsiteGoal).toBe("Attract premium clients");
    expect(payload.expectedLaunch).toBe("2–3 months");
  });
});
