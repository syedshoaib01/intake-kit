import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const bootstrapSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Studio name must be at least 2 characters.")
    .max(120, "Studio name cannot exceed 120 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/,
      "Slug must contain only lowercase letters, numbers, and hyphens (3–64 characters)."
    ),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = bootstrapSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid workspace details.",
          },
        },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in first." } },
        { status: 401 }
      );
    }

    const { data: workspaceId, error: rpcError } = await supabase.rpc(
      "create_studio_workspace",
      {
        p_name: parsed.data.name,
        p_slug: parsed.data.slug,
      }
    );

    if (rpcError) {
      const status = rpcError.code === "23505" ? 409 : 400;
      return NextResponse.json(
        {
          error: {
            code: "WORKSPACE_BOOTSTRAP_FAILED",
            message:
              rpcError.code === "23505"
                ? "A workspace already exists or that slug is taken."
                : "Could not create studio workspace.",
          },
        },
        { status }
      );
    }

    return NextResponse.json(
      {
        workspaceId,
        slug: parsed.data.slug,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Unable to create workspace right now.",
        },
      },
      { status: 500 }
    );
  }
}
