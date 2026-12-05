import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthorizedInternalRequest } from "@/lib/security/internal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(25).default(10),
});

export async function GET(request: Request) {
  try {
    if (!isAuthorizedInternalRequest(request)) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized worker request." } },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = querySchema.safeParse({
      limit: searchParams.get("limit") ?? 10,
    });
    const limit = parsedQuery.success ? parsedQuery.data.limit : 10;

    const admin = createAdminSupabaseClient();
    const { data, error } = await admin.rpc("claim_google_workspace_jobs", {
      p_limit: limit,
      p_lease_seconds: 120,
    });

    if (error) {
      return NextResponse.json(
        {
          error: {
            code: "CLAIM_FAILED",
            message: "Unable to claim pending integration jobs.",
          },
        },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }

    const jobs = (data ?? []).map((row) => ({
      id: row.id,
      eventId: row.event_id,
      eventType: row.event_type,
      eventVersion: row.event_version,
      attempts: row.attempts,
      maxAttempts: row.max_attempts,
      payload: row.payload,
    }));

    return NextResponse.json(
      { jobs },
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
