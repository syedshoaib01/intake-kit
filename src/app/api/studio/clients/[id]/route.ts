import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { clientInputSchema } from "@/features/clients/schemas";
import {
  getClientDetail,
  updateClientRecord,
} from "@/features/clients/service";

const uuidSchema = z.string().uuid();

export async function GET(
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
      { error: { code: "INVALID_ID", message: "Invalid client ID." } },
      { status: 400 }
    );
  }

  const detail = await getClientDetail(ctx.supabase, ctx.workspace.id, id);
  if (!detail) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Client not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json(detail, { status: 200 });
}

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
      { error: { code: "INVALID_ID", message: "Invalid client ID." } },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = clientInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid client details.",
        },
      },
      { status: 400 }
    );
  }

  const client = await updateClientRecord(
    ctx.supabase,
    ctx.workspace.id,
    id,
    parsed.data
  );

  if (!client) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Client not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ client }, { status: 200 });
}
