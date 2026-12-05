import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Users } from "lucide-react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { listClients } from "@/features/clients/service";
import { formatDateShort } from "@/lib/utilities/format";
import { CreateClientDialog } from "@/features/clients/components/create-client-dialog";
import { ClientsSearchBar } from "@/features/clients/components/clients-search-bar";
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
  title: "Clients",
};

async function ClientsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requireStudioContext();
  const { q } = await searchParams;
  const clients = await listClients(ctx.supabase, ctx.workspace.id, q);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
            Directory
          </p>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
            Clients
          </h1>
        </div>
        <CreateClientDialog />
      </div>

      <ClientsSearchBar initialQuery={q} />

      {clients.length === 0 ? (
        <EmptyState
          icon={<Users className="size-4" />}
          title={q ? "No matching clients" : "No clients yet"}
          description={
            q
              ? "Try another business name, contact person, or email address."
              : "Add your first interior design, architecture, or creative studio client to begin discovery."
          }
          action={!q ? <CreateClientDialog triggerLabel="Add your first client" /> : undefined}
        />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Studio / Business</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="hidden md:table-cell">Location</TableHead>
                <TableHead className="hidden sm:table-cell">Added</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id} className="hover:bg-secondary/35">
                  <TableCell className="font-medium">
                    <Link
                      href={`/clients/${client.id}`}
                      className="text-foreground hover:text-primary hover:underline"
                    >
                      {client.business_name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {client.business_category}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-foreground">{client.contact_name}</div>
                    <div className="text-xs text-muted-foreground">{client.email}</div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {client.location || "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {formatDateShort(client.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export default function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <ClientsContent searchParams={searchParams} />
    </Suspense>
  );
}
