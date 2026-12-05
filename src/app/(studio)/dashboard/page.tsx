import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Clock, AlertTriangle, FolderKanban } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { getDashboardSummary } from "@/features/submissions/service";
import { listClients } from "@/features/clients/service";
import { formatDateShort } from "@/lib/utilities/format";
import { CreateClientDialog } from "@/features/clients/components/create-client-dialog";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";
import {
  IntegrationStatusBadge,
  ProjectStatusBadge,
  SubmissionStatusBadge,
} from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const ctx = await requireStudioContext();
  const [summary, clients] = await Promise.all([
    getDashboardSummary(ctx.supabase, ctx.workspace.id),
    listClients(ctx.supabase, ctx.workspace.id),
  ]);

  const clientOptions = clients.map((c) => ({
    id: c.id,
    business_name: c.business_name,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
            Studio Overview
          </p>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            {ctx.workspace.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <CreateClientDialog variant="outline" />
          <CreateProjectDialog clients={clientOptions} />
        </div>
      </div>

      {/* Key Metrics */}
      <section aria-label="Studio Metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Total Clients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-3xl text-foreground">{summary.totalClients}</p>
            <Link
              href="/clients"
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View client directory <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Active Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-3xl text-foreground">{summary.activeProjects}</p>
            <Link
              href="/projects"
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Manage projects <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Awaiting Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-3xl text-foreground">{summary.awaitingReview}</p>
            <Link
              href="/submissions?status=received"
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Review briefs <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Google Sheets Sync
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <div className="flex items-center gap-2 text-foreground">
              <CheckCircle2 className="size-4 text-[#3C6E47]" />
              <span>{summary.syncCounts.succeeded} synced</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="size-4" />
              <span>{summary.syncCounts.pending} queued</span>
            </div>
            {summary.syncCounts.failed > 0 ? (
              <div className="flex items-center gap-2 text-destructive font-medium">
                <AlertTriangle className="size-4" />
                <span>{summary.syncCounts.failed} failed</span>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Recent Submissions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-serif text-xl font-normal">
              Recent Submissions
            </CardTitle>
            <Link
              href="/submissions"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {summary.recentSubmissions.length === 0 ? (
              <EmptyState
                title="No discovery submissions yet"
                description="Create a client and project, then share a discovery invitation link to receive your first structured brief."
              />
            ) : (
              <div className="divide-y divide-border">
                {summary.recentSubmissions.map((sub) => {
                  const client = Array.isArray(sub.clients)
                    ? sub.clients[0]
                    : sub.clients;
                  const project = Array.isArray(sub.projects)
                    ? sub.projects[0]
                    : sub.projects;
                  const job = Array.isArray(sub.integration_jobs)
                    ? sub.integration_jobs[0]
                    : sub.integration_jobs;

                  return (
                    <Link
                      key={sub.id}
                      href={`/submissions/${sub.id}`}
                      className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-secondary/40 -mx-2 px-2 rounded-lg sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">
                            {sub.submission_reference}
                          </span>
                          <span className="truncate text-sm font-medium text-foreground">
                            {client?.business_name ?? "Client"}
                          </span>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {project?.name ?? "Project"} ·{" "}
                          {formatDateShort(sub.submitted_at)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <SubmissionStatusBadge status={sub.status} />
                        {job ? <IntegrationStatusBadge status={job.status} /> : null}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-serif text-xl font-normal">
              Recent Activity
            </CardTitle>
            <Link
              href="/projects"
              className="text-xs font-medium text-primary hover:underline"
            >
              All projects
            </Link>
          </CardHeader>
          <CardContent>
            {summary.recentProjects.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="size-4" />}
                title="No projects started"
                description="Start a project for a client to generate a private questionnaire invitation."
              />
            ) : (
              <div className="divide-y divide-border">
                {summary.recentProjects.map((proj) => {
                  const client = Array.isArray(proj.clients)
                    ? proj.clients[0]
                    : proj.clients;
                  return (
                    <Link
                      key={proj.id}
                      href={`/projects/${proj.id}`}
                      className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-secondary/40 -mx-2 px-2 rounded-lg"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {proj.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {client?.business_name ?? "Client"}
                        </p>
                      </div>
                      <ProjectStatusBadge status={proj.status} />
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <DashboardContent />
    </Suspense>
  );
}
