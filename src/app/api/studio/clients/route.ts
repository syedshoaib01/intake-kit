import { NextResponse } from "next/server";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { clientInputSchema } from "@/features/clients/schemas";
import { createClientRecord, listClients } from "@/features/clients/service";

export async function GET(request: Request) {
  const ctx = await getStudioApiContext();
  if (!ctx) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? undefined;
  const clients = await listClients(ctx.supabase, ctx.workspace.id, q);
  return NextResponse.json({ clients }, { status: 200 });
}

export async function POST(request: Request) {
  const ctx = await getStudioApiContext();
  if (!ctx) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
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
          issues: parsed.error.issues,
        },
      },
      { status: 400 }
    );
  }

  const client = await createClientRecord(
    ctx.supabase,
    ctx.workspace.id,
    parsed.data
  );

  return NextResponse.json({ client }, { status: 201 });
}
