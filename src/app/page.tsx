import Link from "next/link";
import { ArrowRight, Compass, FileText, ShieldCheck, Table2 } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/80 bg-background/90 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="font-serif text-xl tracking-tight text-foreground">
              Studio Brief
            </span>
            <span className="hidden rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
              Client Discovery
            </span>
          </div>
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Studio Sign In
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-6">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-terracotta">
              For Interior Designers, Architects &amp; Creative Studios
            </p>
            <h1 className="font-serif text-4xl font-normal leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
              Turn scattered client chats into clear website briefs.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Studio Brief gives freelance web developers a structured, thoughtful client discovery experience — capturing business context, creative direction, and asset readiness before design begins.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Open Studio Workspace
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-5">
            <div className="space-y-1 border-b border-border pb-4">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                How Studio Brief Works
              </p>
              <h2 className="font-serif text-2xl font-normal text-foreground">
                From invitation link to structured brief
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <ShieldCheck className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    1. Private invitation links
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Generate single-use, expiring discovery URLs per client project without requiring client accounts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Compass className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    2. Six-stage guided discovery
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Category-aware questions, visual creative direction cards, reference URLs, and automatic draft persistence.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <FileText className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    3. Versioned PostgreSQL submissions
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Immutable questionnaire snapshots, idempotent submission handling, and full in-app review.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Table2 className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    4. Google Sheets intake workflow
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Transactional outbox with Google Apps Script polling keeps your Intake Inbox sheet updated reliably.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border/80 py-6 text-center text-xs text-muted-foreground">
        Studio Brief — Modular Client Discovery Platform
      </footer>
    </div>
  );
}
