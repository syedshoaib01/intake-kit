import { Suspense, type ReactNode } from "react";
import { requireStudioContext } from "@/lib/auth/studio-context";
import { StudioShell } from "@/components/layouts/studio-shell";

async function StudioGate({ children }: { children: ReactNode }) {
  const ctx = await requireStudioContext();
  return (
    <StudioShell
      workspaceName={ctx.workspace.name}
      userEmail={ctx.user.email}
    >
      {children}
    </StudioShell>
  );
}

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-64 animate-pulse rounded-xl bg-muted/70" />
          </div>
        </div>
      }
    >
      <StudioGate>{children}</StudioGate>
    </Suspense>
  );
}
