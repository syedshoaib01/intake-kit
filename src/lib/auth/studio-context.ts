import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { WorkspaceRole } from "@/types/database";

export interface StudioContext {
  user: {
    id: string;
    email: string | null;
    fullName: string | null;
  };
  workspace: {
    id: string;
    name: string;
    slug: string;
    role: WorkspaceRole;
  };
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
}

/**
 * Verifies the authenticated user on the server and resolves their active workspace.
 * Redirects to /login if unauthenticated, or /onboarding if no workspace exists yet.
 */
export async function requireStudioContext(): Promise<StudioContext> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: membership, error: memberError } = await supabase
    .from("workspace_members")
    .select("role, workspaces!inner(id, name, slug)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (memberError || !membership) {
    redirect("/onboarding");
  }

  const workspace = Array.isArray(membership.workspaces)
    ? membership.workspaces[0]
    : membership.workspaces;

  if (!workspace) {
    redirect("/onboarding");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user: {
      id: user.id,
      email: user.email ?? null,
      fullName: profile?.full_name ?? null,
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      role: membership.role,
    },
    supabase,
  };
}

/**
 * API Route Handler variant of studio context verification.
 * Returns null instead of redirecting so endpoints return clean 401/403 JSON responses.
 */
export async function getStudioApiContext(): Promise<StudioContext | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role, workspaces!inner(id, name, slug)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) {
    return null;
  }

  const workspace = Array.isArray(membership.workspaces)
    ? membership.workspaces[0]
    : membership.workspaces;

  if (!workspace) {
    return null;
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? null,
      fullName: null,
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      role: membership.role,
    },
    supabase,
  };
}
