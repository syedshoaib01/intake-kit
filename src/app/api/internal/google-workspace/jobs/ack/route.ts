import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthorizedInternalRequest } from "@/lib/security/internal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";

const ackSchema = z.object({
  jobId: z.string().uuid(),
  eventId: z.string().uuid(),
  status: z.literal("succeeded"),
  durationMs: z.number().int().min(0).max(300_000).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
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
    const parsed = ackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid ack payload.",
          },
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data: acknowledged, error } = await admin.rpc(
      "ack_google_workspace_job",
      {
        p_job_id: parsed.data.jobId,
        p_event_id: parsed.data.eventId,
        p_duration_ms: parsed.data.durationMs ?? null,
        p_metadata: (parsed.data.metadata ?? null) as Json | null,
      }
    );

    if (error) {
      return NextResponse.json(
        {
          error: {
            code: "ACK_FAILED",
            message: "Unable to acknowledge integration job.",
          },
        },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!acknowledged) {
      return NextResponse.json(
        {
          error: {
            code: "JOB_NOT_FOUND",
            message: "Integration job and event ID did not match an active job.",
          },
        },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { acknowledged: true, jobId: parsed.data.jobId },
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
