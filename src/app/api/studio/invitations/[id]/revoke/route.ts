import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { revokeInvitation } from "@/features/projects/service";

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
      { error: { code: "INVALID_ID", message: "Invalid invitation ID." } },
      { status: 400 }
    );
  }

  const updated = await revokeInvitation(ctx.supabase, ctx.workspace.id, id);
  if (!updated) {
    return NextResponse.json(
      {
        error: {
          code: "INVITATION_NOT_ACTIVE",
          message: "Active invitation not found.",
        },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ invitation: updated }, { status: 200 });
}
