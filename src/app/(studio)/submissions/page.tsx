import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { listSubmissions } from "@/features/submissions/service";
import { formatDateShort } from "@/lib/utilities/format";
import { SubmissionFilters } from "@/features/submissions/components/submission-controls";
import {
  IntegrationStatusBadge,
  SubmissionStatusBadge,
} from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Submissions",
};

async function SubmissionsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const ctx = await requireStudioContext();
  const { q, status } = await searchParams;
  const submissions = await listSubmissions(ctx.supabase, ctx.workspace.id, {
    search: q,
    status,
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-6 space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
          Intake Inbox
        </p>
        <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
          Submissions
        </h1>
      </div>

      <SubmissionFilters initialSearch={q} initialStatus={status} />

      {submissions.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-4" />}
          title="No submissions found"
          description="Completed client questionnaires will appear here with full structured answers and Google Sheets sync status."
        />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="hidden md:table-cell">Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Sheets Sync</TableHead>
                <TableHead className="hidden lg:table-cell">Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((sub) => {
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
                  <TableRow key={sub.id} className="hover:bg-secondary/35">
                    <TableCell className="font-mono text-xs">
                      <Link
                        href={`/submissions/${sub.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {sub.submission_reference}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/submissions/${sub.id}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {client?.business_name ?? "Client"}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {client?.contact_name}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {project?.name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <SubmissionStatusBadge status={sub.status} />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {job ? (
                        <IntegrationStatusBadge status={job.status} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {formatDateShort(sub.submitted_at)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export default function SubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <SubmissionsContent searchParams={searchParams} />
    </Suspense>
  );
}
