"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { PROJECT_STATUSES } from "@/features/projects/schemas";
import type { ProjectStatus } from "@/types/database";
import { CopyButton } from "@/components/shared/copy-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProjectStatusUpdater({
  projectId,
  currentStatus,
}: {
  projectId: string;
  currentStatus: ProjectStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ProjectStatus>(currentStatus);
  const [saving, setSaving] = useState(false);

  async function handleChange(nextStatus: ProjectStatus) {
    setStatus(nextStatus);
    setSaving(true);
    try {
      await fetch(`/api/studio/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="detail-project-status" className="text-xs text-muted-foreground">
        Status
      </Label>
      <select
        id="detail-project-status"
        value={status}
        disabled={saving}
        onChange={(e) => handleChange(e.target.value as ProjectStatus)}
        className="h-8 rounded-lg border border-input bg-card px-2.5 text-sm capitalize outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {PROJECT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replace("_", " ")}
          </option>
        ))}
      </select>
    </div>
  );
}

export function GenerateInvitationPanel({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [expiresInDays, setExpiresInDays] = useState(14);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [createdExpiresAt, setCreatedExpiresAt] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/studio/projects/${projectId}/invitations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expiresInDays }),
        }
      );
      const payload = (await response.json()) as {
        invitation?: { shareUrl: string; expires_at: string };
        error?: { message?: string };
      };
      if (!response.ok || !payload.invitation) {
        setError(payload.error?.message ?? "Unable to create invitation.");
        return;
      }
      setCreatedUrl(payload.invitation.shareUrl);
      setCreatedExpiresAt(payload.invitation.expires_at);
      router.refresh();
    } catch {
      setError("Network error while creating invitation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="invite-expiry-days" className="text-xs text-muted-foreground">
            Expires in (days)
          </Label>
          <Input
            id="invite-expiry-days"
            type="number"
            min={1}
            max={90}
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(Number(e.target.value) || 14)}
            className="w-28 bg-background"
          />
        </div>
        <Button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <KeyRound className="size-4" />
              Generate invitation link
            </>
          )}
        </Button>
      </div>

      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      {createdUrl ? (
        <div className="rounded-xl border border-[#465440]/30 bg-[#465440]/6 p-4 space-y-3">
          <div className="flex items-start gap-2 text-xs font-medium text-[#384632]">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <span>
              Copy this discovery URL now. For security, Studio Brief stores only a SHA-256 hash and will not display this raw link again.
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              readOnly
              value={createdUrl}
              className="bg-background font-mono text-xs"
              aria-label="Shareable discovery invitation URL"
            />
            <CopyButton value={createdUrl} label="Copy URL" />
          </div>
          {createdExpiresAt ? (
            <p className="text-xs text-muted-foreground">
              Single-use invitation expires on{" "}
              {new Date(createdExpiresAt).toLocaleDateString("en-GB", {
                dateStyle: "medium",
              })}
              .
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function RevokeInvitationButton({
  invitationId,
}: {
  invitationId: string;
}) {
  const router = useRouter();
  const [revoking, setRevoking] = useState(false);

  async function handleRevoke() {
    setRevoking(true);
    try {
      await fetch(`/api/studio/invitations/${invitationId}/revoke`, {
        method: "POST",
      });
      router.refresh();
    } finally {
      setRevoking(false);
    }
  }

  return (
    <Button
      type="button"
      variant="destructive"
      size="xs"
      disabled={revoking}
      onClick={handleRevoke}
      className="gap-1"
    >
      <Ban className="size-3" />
      {revoking ? "Revoking…" : "Revoke"}
    </Button>
  );
}
