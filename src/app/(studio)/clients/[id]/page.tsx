import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { getClientDetail } from "@/features/clients/service";
import { formatDateShort } from "@/lib/utilities/format";
import { EditClientForm } from "@/features/clients/components/edit-client-form";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";
import {
  ProjectStatusBadge,
  SubmissionStatusBadge,
} from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Client Details",
};

async function ClientDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireStudioContext();
  const { id } = await params;
  const detail = await getClientDetail(ctx.supabase, ctx.workspace.id, id);

  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-border pb-6">
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to clients
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-terracotta">
              {detail.client.business_category}
            </p>
            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
              {detail.client.business_name}
            </h1>
          </div>
          <CreateProjectDialog
            clients={[
              {
                id: detail.client.id,
                business_name: detail.client.business_name,
              },
            ]}
            defaultClientId={detail.client.id}
            triggerLabel="New project for client"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl font-normal">
              Client Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EditClientForm client={detail.client} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Projects ({detail.projects.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {detail.projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No projects created for this client yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {detail.projects.map((proj) => (
                    <Link
                      key={proj.id}
                      href={`/projects/${proj.id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-secondary/35 -mx-2 px-2 rounded-lg"
                    >
                      <span className="text-sm font-medium text-foreground">
                        {proj.name}
                      </span>
                      <ProjectStatusBadge status={proj.status} />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl font-normal">
                Submission History ({detail.submissions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {detail.submissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No discovery briefs submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {detail.submissions.map((sub) => {
                    const project = Array.isArray(sub.projects)
                      ? sub.projects[0]
                      : sub.projects;
                    return (
                      <Link
                        key={sub.id}
                        href={`/submissions/${sub.id}`}
                        className="flex items-center justify-between gap-3 py-3 hover:bg-secondary/35 -mx-2 px-2 rounded-lg"
                      >
                        <div>
                          <p className="font-mono text-xs text-muted-foreground">
                            {sub.submission_reference}
                          </p>
                          <p className="text-sm font-medium text-foreground">
                            {project?.name ?? "Project"} ·{" "}
                            {formatDateShort(sub.submitted_at)}
                          </p>
                        </div>
                        <SubmissionStatusBadge status={sub.status} />
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <ClientDetailContent params={params} />
    </Suspense>
  );
}
