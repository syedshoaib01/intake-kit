"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Search, X } from "lucide-react";
import { SUBMISSION_STATUSES } from "@/features/submissions/schemas";
import type { SubmissionStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SubmissionFilters({
  initialSearch,
  initialStatus,
}: {
  initialSearch?: string;
  initialStatus?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch ?? "");
  const [status, setStatus] = useState(initialStatus ?? "");

  function applyFilters(nextSearch: string, nextStatus: string) {
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    if (nextStatus) params.set("status", nextStatus);
    const qs = params.toString();
    router.push(qs ? `/submissions?${qs}` : "/submissions");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    applyFilters(search, status);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
    >
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search reference, studio, or project…"
          className="bg-card pl-9"
          aria-label="Search submissions"
        />
      </div>

      <select
        value={status}
        onChange={(e) => {
          const val = e.target.value;
          setStatus(val);
          applyFilters(search, val);
        }}
        aria-label="Filter by submission status"
        className="h-8 rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="">All statuses</option>
        {SUBMISSION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replace("_", " ")}
          </option>
        ))}
      </select>

      <Button type="submit" variant="secondary">
        Apply
      </Button>

      {initialSearch || initialStatus ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Clear filters"
          onClick={() => {
            setSearch("");
            setStatus("");
            router.push("/submissions");
          }}
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </form>
  );
}

export function SubmissionStatusControl({
  submissionId,
  currentStatus,
}: {
  submissionId: string;
  currentStatus: SubmissionStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<SubmissionStatus>(currentStatus);
  const [saving, setSaving] = useState(false);

  async function handleChange(nextStatus: SubmissionStatus) {
    setStatus(nextStatus);
    setSaving(true);
    try {
      await fetch(`/api/studio/submissions/${submissionId}/status`, {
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
      <span className="text-xs text-muted-foreground">Review status</span>
      <select
        value={status}
        disabled={saving}
        onChange={(e) => handleChange(e.target.value as SubmissionStatus)}
        aria-label="Update submission review status"
        className="h-8 rounded-lg border border-input bg-card px-2.5 text-sm capitalize outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {SUBMISSION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replace("_", " ")}
          </option>
        ))}
      </select>
    </div>
  );
}

export function RetryIntegrationButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleRetry() {
    setRetrying(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/studio/integrations/jobs/${jobId}/retry`,
        { method: "POST" }
      );
      if (response.ok) {
        setFeedback("Re-queued for next Apps Script sync.");
        router.refresh();
      } else {
        setFeedback("Unable to re-queue job.");
      }
    } catch {
      setFeedback("Network error while retrying sync.");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={retrying}
        onClick={handleRetry}
        className="gap-1.5"
      >
        <RefreshCw className={`size-3.5 ${retrying ? "animate-spin" : ""}`} />
        {retrying ? "Queuing…" : "Retry Google sync"}
      </Button>
      {feedback ? (
        <span className="text-xs text-muted-foreground">{feedback}</span>
      ) : null}
    </div>
  );
}
