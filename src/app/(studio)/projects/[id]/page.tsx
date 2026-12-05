import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { getProjectDetail } from "@/features/projects/service";
import { formatDateTime } from "@/lib/utilities/format";
import {
  GenerateInvitationPanel,
  ProjectStatusUpdater,
  RevokeInvitationButton,
} from "@/features/projects/components/project-controls";
import {
  IntakeLinkStatusBadge,
  SubmissionStatusBadge,
} from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Project Details",
};

async function ProjectDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStudioContext();
  const { id } = await params;
  const detail = await getProjectDetail(ctx.supabase, ctx.workspace.id, id);

  if (!detail) {
    notFound();
  }

  const client = Array.isArray(detail.project.clients)
    ? detail.project.clients[0]
    : detail.project.clients;

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-border pb-6">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to projects
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-terracotta">
              {client ? (
                <Link href={`/clients/${client.id}`} className="hover:underline">
                  {client.business_name}
                </Link>
              ) : (
                "Project"
              )}
            </p>
            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
              {detail.project.name}
            </h1>
            {detail.project.description ? (
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                {detail.project.description}
              </p>
            ) : null}
          </div>
          <ProjectStatusUpdater
            projectId={detail.project.id}
            currentStatus={detail.project.status}
          />
        </div>
      </div>

      {/* Discovery Invitations */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            Client Discovery Invitations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <GenerateInvitationPanel projectId={detail.project.id} />

          <div className="border-t border-border pt-4">
            <h3 className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Issued Invitations ({detail.invitations.length})
            </h3>
            {detail.invitations.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No invitation links generated yet for this project.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {detail.invitations.map((inv) => {
                  const isActive = inv.status === "active" && !inv.is_expired;
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <IntakeLinkStatusBadge
                            status={inv.status}
                            isExpired={inv.is_expired}
                          />
                          <span className="text-xs text-muted-foreground">
                            {inv.submission_count} / {inv.max_submissions} submitted
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Created {formatDateTime(inv.created_at)} · Expires{" "}
                          {formatDateTime(inv.expires_at)}
                        </p>
                      </div>
                      {isActive ? (
                        <RevokeInvitationButton invitationId={inv.id} />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Project Submissions */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            Completed Submissions ({detail.submissions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {detail.submissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Waiting for the client to complete their discovery questionnaire.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {detail.submissions.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/submissions/${sub.id}`}
                  className="flex items-center justify-between gap-4 py-3 hover:bg-secondary/35 -mx-2 px-2 rounded-lg"
                >
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">
                      {sub.submission_reference}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      Submitted {formatDateTime(sub.submitted_at)}
                    </p>
                  </div>
                  <SubmissionStatusBadge status={sub.status} />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
