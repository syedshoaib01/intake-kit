import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudioApiContext } from "@/lib/auth/studio-context";

const uuidSchema = z.string().uuid();

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getStudioApiContext();
  if (!ctx) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Invalid job ID." } },
      { status: 400 }
    );
  }

  const { data: retried, error } = await ctx.supabase.rpc(
    "retry_integration_job",
    {
      p_job_id: id,
    }
  );

  if (error) {
    return NextResponse.json(
      {
        error: {
          code: "RETRY_FAILED",
          message: "Unable to queue integration job for retry.",
        },
      },
      { status: 403 }
    );
  }

  if (!retried) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_RETRYABLE",
          message: "Integration job was not found or has already succeeded.",
        },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ retried: true, jobId: id }, { status: 200 });
}
