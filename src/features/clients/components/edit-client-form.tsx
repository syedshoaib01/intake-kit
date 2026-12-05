"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Check, Loader2 } from "lucide-react";
import {
  CLIENT_CATEGORY_LABELS,
  clientInputSchema,
  type ClientInput,
} from "@/features/clients/schemas";
import type { Database } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ClientRow = Database["public"]["Tables"]["clients"]["Row"];

export function EditClientForm({ client }: { client: ClientRow }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm({
    resolver: zodResolver(clientInputSchema),
    defaultValues: {
      business_name: client.business_name,
      business_category: client.business_category,
      contact_name: client.contact_name,
      email: client.email,
      phone: client.phone ?? "",
      website_url: client.website_url ?? "",
      location: client.location ?? "",
      notes: client.notes ?? "",
    },
  });

  async function onSubmit(values: ClientInput) {
    setSaved(false);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/studio/clients/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setErrorMessage(payload.error?.message ?? "Could not update client.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving changes.");
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {errorMessage ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
          {errorMessage}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="edit-business-name">Studio / business name</Label>
          <Input id="edit-business-name" {...form.register("business_name")} />
          {form.formState.errors.business_name ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.business_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-category">Category</Label>
          <select
            id="edit-category"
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
          <Label htmlFor="edit-contact">Contact person</Label>
          <Input id="edit-contact" {...form.register("contact_name")} />
          {form.formState.errors.contact_name ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.contact_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-email">Email</Label>
          <Input id="edit-email" type="email" {...form.register("email")} />
          {form.formState.errors.email ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-phone">Phone / WhatsApp</Label>
          <Input id="edit-phone" {...form.register("phone")} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-location">Location</Label>
          <Input id="edit-location" {...form.register("location")} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="edit-website">Website URL</Label>
          <Input
            id="edit-website"
            type="url"
            placeholder="https://..."
            {...form.register("website_url")}
          />
          {form.formState.errors.website_url ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.website_url.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="edit-notes">Notes</Label>
          <Textarea id="edit-notes" rows={3} {...form.register("notes")} />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {saved ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3C6E47]">
            <Check className="size-3.5" />
            Saved
          </span>
        ) : null}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}
