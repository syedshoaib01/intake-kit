"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { WebsiteDiscoveryV1Answers } from "../schemas/website-discovery-v1";

export const DRAFT_SCHEMA_VERSION = 1;
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface StoredQuestionnaireDraft {
  schemaVersion: number;
  step: number;
  idempotencyKey: string;
  updatedAt: number;
  expiresAt: number;
  answers: WebsiteDiscoveryV1Answers;
}

export function buildDraftStorageKey(invitationScope: string): string {
  return `studio-brief:draft:v${DRAFT_SCHEMA_VERSION}:${invitationScope}`;
}

export function createClientIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function readValidDraft(
  storageKey: string,
  nowMs = Date.now()
): StoredQuestionnaireDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredQuestionnaireDraft>;
    if (
      parsed.schemaVersion !== DRAFT_SCHEMA_VERSION ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= nowMs ||
      typeof parsed.step !== "number" ||
      !parsed.answers ||
      typeof parsed.idempotencyKey !== "string"
    ) {
      window.localStorage.removeItem(storageKey);
      return null;
    }
    return parsed as StoredQuestionnaireDraft;
  } catch {
    return null;
  }
}

export function writeDraftToStorage(
  storageKey: string,
  draft: Omit<StoredQuestionnaireDraft, "schemaVersion" | "updatedAt" | "expiresAt">,
  nowMs = Date.now()
): StoredQuestionnaireDraft | null {
  if (typeof window === "undefined") return null;
  const payload: StoredQuestionnaireDraft = {
    schemaVersion: DRAFT_SCHEMA_VERSION,
    step: draft.step,
    idempotencyKey: draft.idempotencyKey,
    answers: draft.answers,
    updatedAt: nowMs,
    expiresAt: nowMs + DRAFT_TTL_MS,
  };
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function removeDraftFromStorage(storageKey: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

const subscribeNoop = () => () => {};

/**
 * Hydration-safe hook indicating whether client browser storage is available.
 */
export function useIsClientHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

export function useDraftPersistence(
  storageKey: string,
  initialIdempotencyKey?: string,
  initialSavedAt?: number | null
) {
  const [idempotencyKey, setIdempotencyKey] = useState<string>(
    () => initialIdempotencyKey ?? createClientIdempotencyKey()
  );
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(
    initialSavedAt ?? null
  );

  const saveDraft = useCallback(
    (step: number, answers: WebsiteDiscoveryV1Answers) => {
      const saved = writeDraftToStorage(storageKey, {
        step,
        idempotencyKey,
        answers,
      });
      if (saved) {
        setLastSavedAt(saved.updatedAt);
      }
    },
    [idempotencyKey, storageKey]
  );

  const clearDraft = useCallback(() => {
    removeDraftFromStorage(storageKey);
    setLastSavedAt(null);
    setIdempotencyKey(createClientIdempotencyKey());
  }, [storageKey]);

  return {
    idempotencyKey,
    lastSavedAt,
    saveDraft,
    clearDraft,
  };
}
