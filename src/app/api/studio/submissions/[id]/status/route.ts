import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { updateSubmissionStatusSchema } from "@/features/submissions/schemas";
import { updateSubmissionStatus } from "@/features/submissions/service";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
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
      { error: { code: "INVALID_ID", message: "Invalid submission ID." } },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSubmissionStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid submission status.",
        },
      },
      { status: 400 }
    );
  }

  const submission = await updateSubmissionStatus(
    ctx.supabase,
    ctx.workspace.id,
    id,
    parsed.data.status
  );

  if (!submission) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Submission not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ submission }, { status: 200 });
}
