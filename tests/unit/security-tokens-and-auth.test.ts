import { beforeEach, describe, expect, it } from "vitest";
import {
  generateInvitationToken,
  hashInvitationToken,
  isPlausibleInvitationToken,
} from "@/lib/security/tokens";
import { verifyBearerSecret } from "@/lib/security/internal-auth";
import {
  checkRateLimit,
  resetRateLimitStoreForTesting,
} from "@/lib/security/rate-limit";

describe("Security tokens, bearer auth, and rate limiting", () => {
  beforeEach(() => {
    resetRateLimitStoreForTesting();
  });

  it("generates unique 256-bit URL-safe tokens and deterministic SHA-256 hashes", () => {
    const t1 = generateInvitationToken();
    const t2 = generateInvitationToken();

    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(42);
    expect(isPlausibleInvitationToken(t1)).toBe(true);
    expect(isPlausibleInvitationToken("bad token!")).toBe(false);

    const h1 = hashInvitationToken(t1);
    const h1Again = hashInvitationToken(t1);
    expect(h1).toBe(h1Again);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).not.toBe(t1);
  });

  it("verifies bearer secret in constant time", () => {
    const secret = "a".repeat(64);
    expect(verifyBearerSecret(`Bearer ${secret}`, secret)).toBe(true);
    expect(verifyBearerSecret(`bearer ${secret}`, secret)).toBe(true);
    expect(verifyBearerSecret(`Bearer ${"b".repeat(64)}`, secret)).toBe(false);
    expect(verifyBearerSecret(`Basic ${secret}`, secret)).toBe(false);
    expect(verifyBearerSecret(null, secret)).toBe(false);
    expect(verifyBearerSecret(`Bearer ${secret}`, "")).toBe(false);
  });

  it("enforces fixed-window rate limits and resets after window expires", () => {
    const key = "ip:test";
    const t0 = 1_700_000_000_000;

    expect(checkRateLimit(key, { limit: 2, windowMs: 10_000, now: t0 }).allowed).toBe(true);
    expect(checkRateLimit(key, { limit: 2, windowMs: 10_000, now: t0 + 100 }).allowed).toBe(true);

    const blocked = checkRateLimit(key, { limit: 2, windowMs: 10_000, now: t0 + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    const afterReset = checkRateLimit(key, {
      limit: 2,
      windowMs: 10_000,
      now: t0 + 10_001,
    });
    expect(afterReset.allowed).toBe(true);
  });
});
