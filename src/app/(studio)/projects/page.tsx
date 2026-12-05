import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { listProjects } from "@/features/projects/service";
import { listClients } from "@/features/clients/service";
import { formatDateShort } from "@/lib/utilities/format";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";
import { CreateClientDialog } from "@/features/clients/components/create-client-dialog";
import { ProjectStatusBadge } from "@/components/shared/status-badge";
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
  title: "Projects",
};

async function ProjectsContent() {
  const ctx = await requireStudioContext();
  const [projects, clients] = await Promise.all([
    listProjects(ctx.supabase, ctx.workspace.id),
    listClients(ctx.supabase, ctx.workspace.id),
  ]);

  const clientOptions = clients.map((c) => ({
    id: c.id,
    business_name: c.business_name,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
            Engagements
          </p>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
            Projects
          </h1>
        </div>
        <CreateProjectDialog clients={clientOptions} />
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-4" />}
          title="No projects yet"
          description={
            clientOptions.length === 0
              ? "Add a client first, then create a project to generate a discovery invitation."
              : "Create your first project to generate a shareable discovery questionnaire link."
          }
          action={
            clientOptions.length === 0 ? (
              <CreateClientDialog triggerLabel="Create first client" />
            ) : (
              <CreateProjectDialog
                clients={clientOptions}
                triggerLabel="Create first project"
              />
            )
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Invitations</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => {
                const client = Array.isArray(project.clients)
                  ? project.clients[0]
                  : project.clients;
                const links = Array.isArray(project.intake_links)
                  ? project.intake_links
                  : [];
                const subs = Array.isArray(project.submissions)
                  ? project.submissions
                  : [];
                return (
                  <TableRow key={project.id} className="hover:bg-secondary/35">
                    <TableCell className="font-medium">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-foreground hover:text-primary hover:underline"
                      >
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {client ? (
                        <Link
                          href={`/clients/${client.id}`}
                          className="hover:text-foreground hover:underline"
                        >
                          {client.business_name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <ProjectStatusBadge status={project.status} />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                      {links.length} link{links.length === 1 ? "" : "s"} ·{" "}
                      {subs.length} submission{subs.length === 1 ? "" : "s"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {formatDateShort(project.updated_at)}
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

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <ProjectsContent />
    </Suspense>
  );
}
