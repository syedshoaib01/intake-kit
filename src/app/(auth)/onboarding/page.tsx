import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export const metadata: Metadata = {
  title: "Workspace Setup",
  robots: { index: false, follow: false },
};

async function OnboardingGate() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existingMembership } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (existingMembership) {
    redirect("/dashboard");
  }

  return <OnboardingForm />;
}

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center px-4 py-12 sm:px-8">
      <main className="mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-6 sm:p-10 shadow-xs">
        <div className="mb-6 space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
            First-Run Bootstrap
          </p>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
            Set up your studio workspace.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            This creates your private studio workspace, registers you as owner, and provisions the Website Discovery Questionnaire (v1).
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-52 animate-pulse rounded-lg bg-muted/60" />
          }
        >
          <OnboardingGate />
        </Suspense>
      </main>
    </div>
  );
}
