"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowRight, Loader2 } from "lucide-react";
import { slugifyWorkspaceName } from "@/lib/utilities/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const onboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Studio name must be at least 2 characters.")
    .max(120, "Studio name cannot exceed 120 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/,
      "Use 3–64 lowercase letters, numbers, and hyphens."
    ),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export function OnboardingForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: "",
      slug: "",
    },
  });

  function handleNameChange(value: string) {
    setValue("name", value, { shouldValidate: false });
    if (!slugTouched) {
      setValue("slug", slugifyWorkspaceName(value), { shouldValidate: false });
    }
  }

  async function onSubmit(values: OnboardingValues) {
    setSubmitError(null);
    try {
      const response = await fetch("/api/studio/workspace/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as {
        error?: { message?: string };
      };

      if (!response.ok) {
        setSubmitError(
          payload.error?.message ?? "Unable to create studio workspace."
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setSubmitError("Network error while creating workspace. Please retry.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {submitError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="name" className="text-sm font-medium text-foreground">
          Studio or practice name
        </Label>
        <Input
          id="name"
          type="text"
          placeholder="e.g. Atelier North Digital"
          className="h-11 bg-background"
          aria-invalid={Boolean(errors.name)}
          {...register("name", {
            onChange: (event) => handleNameChange(event.target.value),
          })}
        />
        {errors.name ? (
          <p className="text-xs text-destructive" role="alert">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug" className="text-sm font-medium text-foreground">
          Workspace identifier
        </Label>
        <Input
          id="slug"
          type="text"
          placeholder="atelier-north"
          className="h-11 bg-background font-mono text-sm"
          aria-invalid={Boolean(errors.slug)}
          {...register("slug", {
            onChange: () => setSlugTouched(true),
          })}
        />
        <p className="text-xs text-muted-foreground">
          Used internally to isolate clients, projects, and discovery questionnaires.
        </p>
        {errors.slug ? (
          <p className="text-xs text-destructive" role="alert">
            {errors.slug.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Provisioning workspace…
          </>
        ) : (
          <>
            Create workspace &amp; continue
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  );
}
