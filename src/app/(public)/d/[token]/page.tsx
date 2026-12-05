import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { resolveInvitationByToken } from "@/features/questionnaire/server/intake-service";
import { DiscoveryWizard } from "@/features/questionnaire/components/discovery-wizard";

export const metadata: Metadata = {
  title: "Website Discovery Questionnaire",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

function InvitationUnavailableState({
  reason,
}: {
  reason: "not_found" | "expired" | "revoked" | "already_submitted";
}) {
  const copy = {
    already_submitted: {
      icon: <CheckCircle2 className="size-6 text-[#3C6E47]" />,
      eyebrow: "Already Submitted",
      title: "This discovery brief has already been completed.",
      body: "Thank you — we have already received your responses for this invitation link. If you need to make changes, please reach out to your studio contact.",
    },
    expired: {
      icon: <Clock className="size-6 text-terracotta" />,
      eyebrow: "Invitation Expired",
      title: "This discovery link has expired.",
      body: "For security, invitation links remain open for a limited window. Ask your web developer to issue a fresh discovery link.",
    },
    revoked: {
      icon: <AlertCircle className="size-6 text-destructive" />,
      eyebrow: "Link Inactive",
      title: "This invitation is no longer active.",
      body: "The studio has closed or replaced this discovery link. Please contact them directly if you need a new invitation.",
    },
    not_found: {
      icon: <AlertCircle className="size-6 text-muted-foreground" />,
      eyebrow: "Link Not Found",
      title: "We couldn't find this discovery invitation.",
      body: "Double-check the full link shared with you, or ask your studio contact to re-send the invitation URL.",
    },
  }[reason];

  return (
    <div className="mx-auto my-12 w-full max-w-lg rounded-2xl border border-border bg-card p-6 sm:p-10 text-center shadow-xs space-y-4">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary">
        {copy.icon}
      </div>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
        {copy.eyebrow}
      </p>
      <h1 className="font-serif text-2xl font-normal text-foreground sm:text-3xl">
        {copy.title}
      </h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {copy.body}
      </p>
    </div>
  );
}

async function PublicDiscoveryContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;

  let resolved;
  try {
    resolved = await resolveInvitationByToken(token);
  } catch {
    return <InvitationUnavailableState reason="not_found" />;
  }

  if (!resolved.available) {
    return <InvitationUnavailableState reason={resolved.reason} />;
  }

  return (
    <DiscoveryWizard
      token={token}
      invitation={{
        projectName: resolved.invitation.projectName,
        clientBusinessName: resolved.invitation.clientBusinessName,
        clientContactName: resolved.invitation.clientContactName,
        businessCategoryHint: resolved.invitation.businessCategoryHint,
      }}
    />
  );
}

export default function PublicDiscoveryPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-4 sm:px-8">
          <span className="font-serif text-lg tracking-tight text-foreground">
            Studio Brief
          </span>
          <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Client Discovery
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-6 sm:px-8">
        <Suspense
          fallback={
            <div className="mx-auto mt-10 w-full max-w-2xl h-72 animate-pulse rounded-2xl bg-muted/60" />
          }
        >
          <PublicDiscoveryContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
