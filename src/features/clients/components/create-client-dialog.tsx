"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Plus } from "lucide-react";
import {
  CLIENT_CATEGORY_LABELS,
  clientInputSchema,
  type ClientInput,
} from "@/features/clients/schemas";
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

export function CreateClientDialog({
  triggerLabel = "New client",
  variant = "default",
}: {
  triggerLabel?: string;
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm({
    resolver: zodResolver(clientInputSchema),
    defaultValues: {
      business_name: "",
      business_category: CLIENT_CATEGORY_LABELS[0],
      contact_name: "",
      email: "",
      phone: "",
      website_url: "",
      location: "",
      notes: "",
    },
  });

  async function onSubmit(values: ClientInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/studio/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = (await response.json()) as {
        client?: { id: string };
        error?: { message?: string };
      };
      if (!response.ok) {
        setServerError(payload.error?.message ?? "Failed to create client.");
        return;
      }
      form.reset();
      setOpen(false);
      if (payload.client?.id) {
        router.push(`/clients/${payload.client.id}`);
      }
      router.refresh();
    } catch {
      setServerError("Network error while creating client.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant={variant} className="gap-1.5">
            <Plus className="size-4" />
            {triggerLabel}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-normal">
            Add new client
          </DialogTitle>
          <DialogDescription>
            Record the studio or practice before creating a discovery project.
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="client-business-name">Studio / business name</Label>
              <Input
                id="client-business-name"
                placeholder="e.g. Atelier Noor"
                {...form.register("business_name")}
              />
              {form.formState.errors.business_name ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.business_name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-category">Category</Label>
              <select
                id="client-category"
                className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                {...form.register("business_category")}
              >
                {CLIENT_CATEGORY_LABELS.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-contact">Primary contact</Label>
              <Input
                id="client-contact"
                placeholder="e.g. Noor Ali"
                {...form.register("contact_name")}
              />
              {form.formState.errors.contact_name ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.contact_name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-email">Email</Label>
              <Input
                id="client-email"
                type="email"
                placeholder="noor@ateliernoor.com"
                {...form.register("email")}
              />
              {form.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-phone">Phone / WhatsApp</Label>
              <Input
                id="client-phone"
                placeholder="+971 50 123 4567"
                {...form.register("phone")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-location">Location</Label>
              <Input
                id="client-location"
                placeholder="London / Dubai"
                {...form.register("location")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="client-website">Existing website</Label>
              <Input
                id="client-website"
                type="url"
                placeholder="https://example.com"
                {...form.register("website_url")}
              />
              {form.formState.errors.website_url ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.website_url.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="client-notes">Internal notes</Label>
              <Textarea
                id="client-notes"
                rows={3}
                placeholder="Optional context from initial call…"
                {...form.register("notes")}
              />
            </div>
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
                  Saving…
                </>
              ) : (
                "Save client"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
