import { NextResponse } from "next/server";
import { getStudioApiContext } from "@/lib/auth/studio-context";
import { createProjectSchema } from "@/features/projects/schemas";
import {
  createProjectRecord,
  listProjects,
} from "@/features/projects/service";

export async function GET() {
  const ctx = await getStudioApiContext();
  if (!ctx) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const projects = await listProjects(ctx.supabase, ctx.workspace.id);
  return NextResponse.json({ projects }, { status: 200 });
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
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid project details.",
        },
      },
      { status: 400 }
    );
  }

  const project = await createProjectRecord(
    ctx.supabase,
    ctx.workspace.id,
    parsed.data
  );

  if (!project) {
    return NextResponse.json(
      { error: { code: "CLIENT_NOT_FOUND", message: "Selected client was not found." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ project }, { status: 201 });
}
