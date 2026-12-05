import { beforeEach, describe, expect, it } from "vitest";
import {
  buildDraftStorageKey,
  DRAFT_SCHEMA_VERSION,
  DRAFT_TTL_MS,
  readValidDraft,
  removeDraftFromStorage,
  writeDraftToStorage,
} from "@/features/questionnaire/hooks/use-questionnaire-draft";
import { getDefaultDiscoveryAnswers } from "@/features/questionnaire/schemas/website-discovery-v1";

describe("Questionnaire draft localStorage persistence", () => {
  const storageKey = buildDraftStorageKey("test-invite-123");

  beforeEach(() => {
    window.localStorage.clear();
  });

  it("writes and restores valid draft with step and answers", () => {
    const answers = {
      ...getDefaultDiscoveryAnswers(),
      studio_name: "Studio Moss",
    };

    const now = 1_700_000_000_000;
    writeDraftToStorage(
      storageKey,
      {
        step: 3,
        idempotencyKey: "idem-12345678",
        answers,
      },
      now
    );

    const restored = readValidDraft(storageKey, now + 60_000);
    expect(restored).not.toBeNull();
    expect(restored?.step).toBe(3);
    expect(restored?.schemaVersion).toBe(DRAFT_SCHEMA_VERSION);
    expect(restored?.answers.studio_name).toBe("Studio Moss");
  });

  it("evicts expired drafts after 7 days", () => {
    const now = 1_700_000_000_000;
    writeDraftToStorage(
      storageKey,
      {
        step: 2,
        idempotencyKey: "idem-expired",
        answers: getDefaultDiscoveryAnswers(),
      },
      now
    );

    const expired = readValidDraft(storageKey, now + DRAFT_TTL_MS + 1);
    expect(expired).toBeNull();
    expect(window.localStorage.getItem(storageKey)).toBeNull();
  });

  it("removes draft cleanly on clear", () => {
    writeDraftToStorage(storageKey, {
      step: 1,
      idempotencyKey: "idem-clear",
      answers: getDefaultDiscoveryAnswers(),
    });
    removeDraftFromStorage(storageKey);
    expect(readValidDraft(storageKey)).toBeNull();
  });
});
