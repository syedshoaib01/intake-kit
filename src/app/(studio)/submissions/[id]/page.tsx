import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { getSubmissionDetail } from "@/features/submissions/service";
import type { WebsiteDiscoveryV1Answers } from "@/features/questionnaire/schemas/website-discovery-v1";
import { formatDateTime } from "@/lib/utilities/format";
import {
  RetryIntegrationButton,
  SubmissionStatusControl,
} from "@/features/submissions/components/submission-controls";
import { SubmissionAnswersView } from "@/features/submissions/components/submission-answers-view";
import { IntegrationStatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Submission Details",
};

async function SubmissionDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStudioContext();
  const { id } = await params;
  const detail = await getSubmissionDetail(ctx.supabase, ctx.workspace.id, id);

  if (!detail) {
    notFound();
  }

  const { submission, integrationJobs } = detail;
  const client = Array.isArray(submission.clients)
    ? submission.clients[0]
    : submission.clients;
  const project = Array.isArray(submission.projects)
    ? submission.projects[0]
    : submission.projects;
  const qv = Array.isArray(submission.questionnaire_versions)
    ? submission.questionnaire_versions[0]
    : submission.questionnaire_versions;
  const template = qv
    ? Array.isArray(qv.questionnaire_templates)
      ? qv.questionnaire_templates[0]
      : qv.questionnaire_templates
    : null;

  const answers = (submission.answers ?? {}) as Partial<WebsiteDiscoveryV1Answers>;

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-border pb-6">
        <Link
          href="/submissions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to submissions
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono font-medium text-terracotta">
                {submission.submission_reference}
              </span>
              <span>·</span>
              <span>
                {template?.name ?? "Website Discovery Questionnaire"} v
                {qv?.version_number ?? 1}
              </span>
              <span>·</span>
              <span>Submitted {formatDateTime(submission.submitted_at)}</span>
            </div>
            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
              {client?.business_name ?? answers.studio_name ?? "Client Submission"}
            </h1>
            {project ? (
              <p className="text-sm text-muted-foreground">
                Project:{" "}
                <Link
                  href={`/projects/${project.id}`}
                  className="text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {project.name}
                </Link>
              </p>
            ) : null}
          </div>

          <SubmissionStatusControl
            submissionId={submission.id}
            currentStatus={submission.status}
          />
        </div>
      </div>

      {/* Google Workspace Integration Outbox Status */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            Google Sheets Sync Outbox
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {integrationJobs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No outbox jobs associated with this submission.
            </p>
          ) : (
            integrationJobs.map((job) => {
              const attempts = Array.isArray(job.integration_job_attempts)
                ? job.integration_job_attempts
                : [];
              return (
                <div
                  key={job.id}
                  className="rounded-lg border border-border bg-secondary/35 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <IntegrationStatusBadge status={job.status} />
                      <span className="font-mono text-xs text-muted-foreground">
                        Event: {job.id}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Attempts: {job.attempts} / {job.max_attempts}
                      </span>
                    </div>
                    {job.status !== "succeeded" ? (
                      <RetryIntegrationButton jobId={job.id} />
                    ) : null}
                  </div>

                  {job.last_error ? (
                    <p className="rounded-md bg-destructive/8 px-3 py-2 text-xs text-destructive">
                      Last error: {job.last_error}
                    </p>
                  ) : null}

                  {job.processed_at ? (
                    <p className="text-xs text-muted-foreground">
                      Synced at {formatDateTime(job.processed_at)}
                    </p>
                  ) : null}

                  {attempts.length > 0 ? (
                    <div className="border-t border-border/70 pt-2 space-y-1">
                      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                        Attempt log
                      </p>
                      {attempts.map((att) => (
                        <div
                          key={att.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
                        >
                          <span>
                            #{att.attempt_number} · {att.status} ·{" "}
                            {formatDateTime(att.attempted_at)}
                          </span>
                          {att.error_message ? (
                            <span className="text-destructive">{att.error_message}</span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Complete Structured Discovery Responses */}
      <SubmissionAnswersView answers={answers} />
    </div>
  );
}

export default function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <SubmissionDetailContent params={params} />
    </Suspense>
  );
}
