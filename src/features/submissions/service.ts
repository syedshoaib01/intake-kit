import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, SubmissionStatus } from "@/types/database";

type TypedSupabase = SupabaseClient<Database>;

export async function getDashboardSummary(
  supabase: TypedSupabase,
  workspaceId: string
) {
  const [
    clientsCountRes,
    activeProjectsCountRes,
    awaitingReviewCountRes,
    recentSubmissionsRes,
    outboxJobsRes,
    recentProjectsRes,
  ] = await Promise.all([
    supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .in("status", ["discovery", "planning", "in_progress"]),
    supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .in("status", ["received", "reviewing"]),
    supabase
      .from("submissions")
      .select(
        "id, submission_reference, status, submitted_at, clients(id, business_name), projects(id, name), integration_jobs(id, status, attempts, max_attempts, last_error)"
      )
      .eq("workspace_id", workspaceId)
      .order("submitted_at", { ascending: false })
      .limit(6),
    supabase
      .from("integration_jobs")
      .select("id, status")
      .eq("workspace_id", workspaceId),
    supabase
      .from("projects")
      .select("id, name, status, updated_at, clients(business_name)")
      .eq("workspace_id", workspaceId)
      .order("updated_at", { ascending: false })
      .limit(5),
  ]);

  const outboxJobs = outboxJobsRes.data ?? [];
  const syncCounts = {
    pending: outboxJobs.filter((j) => j.status === "pending" || j.status === "processing").length,
    succeeded: outboxJobs.filter((j) => j.status === "succeeded").length,
    failed: outboxJobs.filter((j) => j.status === "dead_letter").length,
  };

  return {
    totalClients: clientsCountRes.count ?? 0,
    activeProjects: activeProjectsCountRes.count ?? 0,
    awaitingReview: awaitingReviewCountRes.count ?? 0,
    syncCounts,
    recentSubmissions: recentSubmissionsRes.data ?? [],
    recentProjects: recentProjectsRes.data ?? [],
  };
}

export async function listSubmissions(
  supabase: TypedSupabase,
  workspaceId: string,
  filters?: { status?: string; search?: string }
) {
  let query = supabase
    .from("submissions")
    .select(
      "id, submission_reference, status, submitted_at, clients(id, business_name, contact_name), projects(id, name), questionnaire_versions(version_number), integration_jobs(id, status, attempts, max_attempts, last_error)"
    )
    .eq("workspace_id", workspaceId)
    .order("submitted_at", { ascending: false });

  if (
    filters?.status &&
    ["received", "reviewing", "brief_ready", "archived"].includes(filters.status)
  ) {
    query = query.eq("status", filters.status as SubmissionStatus);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load submissions: ${error.message}`);
  }

  const rows = data ?? [];
  const search = filters?.search?.trim().toLowerCase();
  if (!search) {
    return rows;
  }

  return rows.filter((row) => {
    const client = Array.isArray(row.clients) ? row.clients[0] : row.clients;
    const project = Array.isArray(row.projects) ? row.projects[0] : row.projects;
    return (
      row.submission_reference.toLowerCase().includes(search) ||
      (client?.business_name ?? "").toLowerCase().includes(search) ||
      (client?.contact_name ?? "").toLowerCase().includes(search) ||
      (project?.name ?? "").toLowerCase().includes(search)
    );
  });
}

export async function getSubmissionDetail(
  supabase: TypedSupabase,
  workspaceId: string,
  submissionId: string
) {
  const { data: submission, error } = await supabase
    .from("submissions")
    .select(
      "*, clients(*), projects(*), questionnaire_versions(id, version_number, status, published_at, questionnaire_templates(name, slug))"
    )
    .eq("workspace_id", workspaceId)
    .eq("id", submissionId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load submission: ${error.message}`);
  }
  if (!submission) {
    return null;
  }

  const { data: integrationJobs } = await supabase
    .from("integration_jobs")
    .select("*, integration_job_attempts(*)")
    .eq("workspace_id", workspaceId)
    .eq("submission_id", submissionId)
    .order("created_at", { ascending: false });

  return {
    submission,
    integrationJobs: integrationJobs ?? [],
  };
}

export async function updateSubmissionStatus(
  supabase: TypedSupabase,
  workspaceId: string,
  submissionId: string,
  status: SubmissionStatus
) {
  const { data, error } = await supabase
    .from("submissions")
    .update({ status })
    .eq("workspace_id", workspaceId)
    .eq("id", submissionId)
    .select("id, status, updated_at")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update submission status: ${error.message}`);
  }
  return data;
}
