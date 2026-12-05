import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { createInvitationSchema } from "@/features/projects/schemas";
import { createProjectInvitation } from "@/features/projects/service";

const uuidSchema = z.string().uuid();

export async function POST(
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
      { error: { code: "INVALID_ID", message: "Invalid project ID." } },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = createInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid invitation parameters.",
        },
      },
      { status: 400 }
    );
  }

  const result = await createProjectInvitation(ctx.supabase, {
    workspaceId: ctx.workspace.id,
    projectId: id,
    userId: ctx.user.id,
    expiresInDays: parsed.data.expiresInDays,
  });

  if ("error" in result) {
    const status = result.error === "PROJECT_NOT_FOUND" ? 404 : 400;
    return NextResponse.json(
      {
        error: {
          code: result.error,
          message:
            result.error === "PROJECT_NOT_FOUND"
              ? "Project not found."
              : "Published discovery questionnaire is not configured for this workspace.",
        },
      },
      { status }
    );
  }

  return NextResponse.json(
    {
      invitation: {
        ...result.invitation,
        shareUrl: result.shareUrl,
        questionnaireVersion: result.questionnaireVersion,
      },
    },
    { status: 201 }
  );
}
