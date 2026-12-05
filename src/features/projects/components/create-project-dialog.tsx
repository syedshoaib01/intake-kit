"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Plus } from "lucide-react";
import {
  createProjectSchema,
  PROJECT_STATUSES,
  type CreateProjectInput,
} from "@/features/projects/schemas";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface ClientOption {
  id: string;
  business_name: string;
}

export function CreateProjectDialog({
  clients,
  defaultClientId,
  triggerLabel = "New project",
  variant = "default",
}: {
  clients: ClientOption[];
  defaultClientId?: string;
  triggerLabel?: string;
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      client_id: defaultClientId ?? clients[0]?.id ?? "",
      name: "",
      description: "",
      status: "discovery" as const,
    },
  });

  async function onSubmit(values: CreateProjectInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/studio/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = (await response.json()) as {
        project?: { id: string };
        error?: { message?: string };
      };
      if (!response.ok) {
        setServerError(payload.error?.message ?? "Failed to create project.");
        return;
      }
      form.reset();
      setOpen(false);
      if (payload.project?.id) {
        router.push(`/projects/${payload.project.id}`);
      }
      router.refresh();
    } catch {
      setServerError("Network error while creating project.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={variant}
            disabled={clients.length === 0}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            {triggerLabel}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-normal">
            Create project
          </DialogTitle>
          <DialogDescription>
            Associate a website engagement with a client before generating a discovery link.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4 pt-2"
          noValidate
        >
          {serverError ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
              {serverError}
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="project-client">Client</Label>
            <select
              id="project-client"
              className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              {...form.register("client_id")}
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.business_name}
                </option>
              ))}
            </select>
            {form.formState.errors.client_id ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.client_id.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              placeholder="e.g. Flagship Portfolio Redesign"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-status">Initial status</Label>
            <select
              id="project-status"
              className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              {...form.register("status")}
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">Scope summary</Label>
            <Textarea
              id="project-description"
              rows={3}
              placeholder="Optional scope notes…"
              {...form.register("description")}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating…
                </>
              ) : (
                "Create project"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
