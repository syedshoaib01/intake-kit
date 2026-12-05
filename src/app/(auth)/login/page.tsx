import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Studio Sign In",
  robots: { index: false, follow: false },
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm nextPath={params.next} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-4 py-8 sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="font-serif text-xl tracking-tight text-foreground hover:opacity-80 transition-opacity"
        >
          Studio Brief
        </Link>
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Studio Workspace
        </span>
      </header>

      <main className="mx-auto my-12 w-full max-w-md">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs">
          <div className="mb-6 space-y-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
              Private Access
            </p>
            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground">
              Welcome back to your studio.
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Sign in to manage client discovery invitations, review submitted briefs, and monitor Google Sheets sync jobs.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="h-56 animate-pulse rounded-lg bg-muted/60" />
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-muted-foreground">
        Studio Brief — Client Discovery &amp; Website Onboarding
      </footer>
    </div>
  );
}
