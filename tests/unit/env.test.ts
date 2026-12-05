// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import {
  getPublicEnv,
  getServerEnv,
  resetEnvCacheForTesting,
} from "@/lib/env";

describe("Environment validation", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    resetEnvCacheForTesting();
  });

  it("throws a clear error when required public env vars are missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    resetEnvCacheForTesting();

    expect(() => getPublicEnv()).toThrow(/Invalid public environment configuration/);
  });

  it("validates full server env when valid values are provided", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_demo";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_demo";
    process.env.APP_BASE_URL = "https://studiobrief.example.com";
    process.env.GOOGLE_SHEETS_SYNC_SECRET = "s".repeat(32);
    resetEnvCacheForTesting();

    const env = getServerEnv();
    expect(env.APP_BASE_URL).toBe("https://studiobrief.example.com");
    expect(env.SUPABASE_SECRET_KEY).toBe("sb_secret_demo");
  });
});
