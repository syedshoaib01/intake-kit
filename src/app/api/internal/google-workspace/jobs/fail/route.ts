import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthorizedInternalRequest } from "@/lib/security/internal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { calculateRetryBackoffSeconds } from "@/integrations/google-workspace/payload";

const failSchema = z.object({
  jobId: z.string().uuid(),
  eventId: z.string().uuid(),
  error: z.string().trim().min(1).max(500),
  durationMs: z.number().int().min(0).max(300_000).optional(),
});

export async function POST(request: Request) {
  try {
    if (!isAuthorizedInternalRequest(request)) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized worker request." } },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = failSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid failure payload.",
          },
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const admin = createAdminSupabaseClient();

    // Look up current attempts to compute exponential backoff
    const { data: currentJob } = await admin
      .from("integration_jobs")
      .select("attempts")
      .eq("id", parsed.data.jobId)
      .maybeSingle();

    const nextAttempt = (currentJob?.attempts ?? 0) + 1;
    const backoffSeconds = calculateRetryBackoffSeconds(nextAttempt);

    const { data, error } = await admin.rpc("fail_google_workspace_job", {
      p_job_id: parsed.data.jobId,
      p_event_id: parsed.data.eventId,
      p_error: parsed.data.error,
      p_backoff_seconds: backoffSeconds,
      p_duration_ms: parsed.data.durationMs ?? null,
    });

    if (error) {
      return NextResponse.json(
        {
          error: {
            code: "FAIL_RECORD_ERROR",
            message: "Unable to record integration job failure.",
          },
        },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }

    const result = Array.isArray(data) ? data[0] : data;
    if (!result || !result.recorded) {
      return NextResponse.json(
        {
          error: {
            code: "JOB_NOT_FOUND",
            message: "Integration job and event ID did not match.",
          },
        },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        recorded: true,
        jobId: parsed.data.jobId,
        status: result.next_status,
        nextAvailableAt: result.next_available_at,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal integration worker failure.",
        },
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
