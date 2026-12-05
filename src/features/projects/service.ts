import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getServerEnv } from "@/lib/env";
import {
  generateInvitationToken,
  hashInvitationToken,
} from "@/lib/security/tokens";
import type { CreateProjectInput, UpdateProjectInput } from "./schemas";

type TypedSupabase = SupabaseClient<Database>;

export async function listProjects(
  supabase: TypedSupabase,
  workspaceId: string
) {
  const { data, error } = await supabase
    .from("projects")
    .select(
      "*, clients(id, business_name, business_category, contact_name), intake_links(id, status, expires_at, submission_count, max_submissions), submissions(id, submission_reference, status, submitted_at)"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load projects: ${error.message}`);
  }
  return data ?? [];
}

export async function getProjectDetail(
  supabase: TypedSupabase,
  workspaceId: string,
  projectId: string
) {
  const { data: project, error } = await supabase
    .from("projects")
    .select("*, clients(*)")
    .eq("workspace_id", workspaceId)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load project: ${error.message}`);
  }
  if (!project) {
    return null;
  }

  const [{ data: invitations }, { data: submissions }] = await Promise.all([
    supabase
      .from("intake_links")
      .select(
        "id, status, expires_at, max_submissions, submission_count, revoked_at, created_at, questionnaire_versions(version_number, questionnaire_templates(name, slug))"
      )
      .eq("workspace_id", workspaceId)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("submissions")
      .select("id, submission_reference, status, submitted_at, questionnaire_version_id")
      .eq("workspace_id", workspaceId)
      .eq("project_id", projectId)
      .order("submitted_at", { ascending: false }),
  ]);

  const nowMs = Date.now();
  const normalizedInvitations = (invitations ?? []).map((inv) => ({
    ...inv,
    is_expired:
      inv.status === "active" && new Date(inv.expires_at).getTime() <= nowMs,
  }));

  return {
    project,
    invitations: normalizedInvitations,
    submissions: submissions ?? [],
  };
}

export async function createProjectRecord(
  supabase: TypedSupabase,
  workspaceId: string,
  input: CreateProjectInput
) {
  const { data: client } = await supabase
    .from("clients")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("id", input.client_id)
    .maybeSingle();

  if (!client) {
    return null;
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspaceId,
      client_id: input.client_id,
      name: input.name,
      description: input.description || null,
      status: input.status,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to create project: ${error.message}`);
  }
  return data;
}

export async function updateProjectRecord(
  supabase: TypedSupabase,
  workspaceId: string,
  projectId: string,
  input: UpdateProjectInput
) {
  const updates: Database["public"]["Tables"]["projects"]["Update"] = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.description !== undefined)
    updates.description = input.description || null;
  if (input.status !== undefined) updates.status = input.status;

  const { data, error } = await supabase
    .from("projects")
    .update(updates)
    .eq("workspace_id", workspaceId)
    .eq("id", projectId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update project: ${error.message}`);
  }
  return data;
}

export async function createProjectInvitation(
  supabase: TypedSupabase,
  params: {
    workspaceId: string;
    projectId: string;
    userId: string;
    expiresInDays: number;
  }
) {
  // Verify project belongs to workspace
  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("workspace_id", params.workspaceId)
    .eq("id", params.projectId)
    .maybeSingle();

  if (!project) {
    return { error: "PROJECT_NOT_FOUND" as const };
  }

  // Locate published Website Discovery Questionnaire v1 for this workspace
  const { data: template } = await supabase
    .from("questionnaire_templates")
    .select("id")
    .eq("workspace_id", params.workspaceId)
    .eq("slug", "website-discovery-v1")
    .maybeSingle();

  if (!template) {
    return { error: "QUESTIONNAIRE_NOT_CONFIGURED" as const };
  }

  const { data: version } = await supabase
    .from("questionnaire_versions")
    .select("id, version_number")
    .eq("template_id", template.id)
    .eq("status", "published")
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!version) {
    return { error: "QUESTIONNAIRE_NOT_PUBLISHED" as const };
  }

  const rawToken = generateInvitationToken();
  const tokenHash = hashInvitationToken(rawToken);
  const expiresAt = new Date(
    Date.now() + params.expiresInDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: invitation, error } = await supabase
    .from("intake_links")
    .insert({
      workspace_id: params.workspaceId,
      project_id: params.projectId,
      questionnaire_version_id: version.id,
      token_hash: tokenHash,
      status: "active",
      expires_at: expiresAt,
      max_submissions: 1,
      submission_count: 0,
      created_by: params.userId,
    })
    .select("id, status, expires_at, max_submissions, submission_count, created_at")
    .single();

  if (error) {
    throw new Error(`Failed to create invitation: ${error.message}`);
  }

  const { APP_BASE_URL } = getServerEnv();
  const baseUrl = APP_BASE_URL.replace(/\/+$/, "");

  return {
    invitation,
    shareUrl: `${baseUrl}/d/${rawToken}`,
    questionnaireVersion: version.version_number,
  };
}

export async function revokeInvitation(
  supabase: TypedSupabase,
  workspaceId: string,
  invitationId: string
) {
  const { data, error } = await supabase
    .from("intake_links")
    .update({
      status: "revoked",
      revoked_at: new Date().toISOString(),
    })
    .eq("workspace_id", workspaceId)
    .eq("id", invitationId)
    .eq("status", "active")
    .select("id, status, revoked_at")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to revoke invitation: ${error.message}`);
  }
  return data;
}
