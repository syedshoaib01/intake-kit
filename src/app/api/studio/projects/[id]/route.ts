import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { updateProjectSchema } from "@/features/projects/schemas";
import { updateProjectRecord } from "@/features/projects/service";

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
      { error: { code: "INVALID_ID", message: "Invalid project ID." } },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid project update.",
        },
      },
      { status: 400 }
    );
  }

  const project = await updateProjectRecord(
    ctx.supabase,
    ctx.workspace.id,
    id,
    parsed.data
  );

  if (!project) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Project not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ project }, { status: 200 });
}
