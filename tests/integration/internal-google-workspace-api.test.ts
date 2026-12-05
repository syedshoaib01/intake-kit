// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetEnvCacheForTesting } from "@/lib/env";

const mockRpc = vi.fn();
const mockMaybeSingle = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    rpc: mockRpc,
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: mockMaybeSingle,
        }),
      }),
    }),
  }),
}));

import { GET as claimJobs } from "@/app/api/internal/google-workspace/jobs/route";
import { POST as ackJob } from "@/app/api/internal/google-workspace/jobs/ack/route";
import { POST as failJob } from "@/app/api/internal/google-workspace/jobs/fail/route";

const VALID_SECRET = "s".repeat(64);
const JOB_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("Internal Google Workspace integration endpoints", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_demo";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_demo";
    process.env.APP_BASE_URL = "http://localhost:3000";
    process.env.GOOGLE_SHEETS_SYNC_SECRET = VALID_SECRET;
    resetEnvCacheForTesting();
    mockRpc.mockReset();
    mockMaybeSingle.mockReset();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetEnvCacheForTesting();
  });

  it("rejects unauthorized requests across jobs, ack, and fail routes", async () => {
    const r1 = await claimJobs(
      new Request("http://localhost/api/internal/google-workspace/jobs")
    );
    const r2 = await ackJob(
      new Request("http://localhost/api/internal/google-workspace/jobs/ack", {
        method: "POST",
        headers: { Authorization: "Bearer wrong" },
        body: JSON.stringify({}),
      })
    );
    const r3 = await failJob(
      new Request("http://localhost/api/internal/google-workspace/jobs/fail", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );

    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
  });

  it("claims pending jobs, acknowledges success, and records failure with backoff", async () => {
    mockRpc.mockResolvedValueOnce({
      data: [
        {
          id: JOB_UUID,
          event_id: JOB_UUID,
          event_type: "submission.received",
          event_version: 1,
          attempts: 0,
          max_attempts: 5,
          payload: { studioName: "Atelier Noor" },
        },
      ],
      error: null,
    });

    const jobsRes = await claimJobs(
      new Request("http://localhost/api/internal/google-workspace/jobs?limit=5", {
        headers: { Authorization: `Bearer ${VALID_SECRET}` },
      })
    );
    expect(jobsRes.status).toBe(200);
    const jobsJson = await jobsRes.json();
    expect(jobsJson.jobs).toHaveLength(1);
    expect(jobsJson.jobs[0].eventId).toBe(JOB_UUID);

    mockRpc.mockResolvedValueOnce({ data: true, error: null });
    const ackRes = await ackJob(
      new Request("http://localhost/api/internal/google-workspace/jobs/ack", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${VALID_SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobId: JOB_UUID,
          eventId: JOB_UUID,
          status: "succeeded",
          durationMs: 220,
        }),
      })
    );
    expect(ackRes.status).toBe(200);

    mockMaybeSingle.mockResolvedValueOnce({ data: { attempts: 1 }, error: null });
    mockRpc.mockResolvedValueOnce({
      data: [
        {
          recorded: true,
          next_status: "pending",
          next_available_at: "2026-12-05T18:02:00.000Z",
        },
      ],
      error: null,
    });

    const failRes = await failJob(
      new Request("http://localhost/api/internal/google-workspace/jobs/fail", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${VALID_SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobId: JOB_UUID,
          eventId: JOB_UUID,
          error: "Sheets API rate limit",
        }),
      })
    );
    expect(failRes.status).toBe(200);
    const failJson = await failRes.json();
    expect(failJson.status).toBe("pending");
  });
});
