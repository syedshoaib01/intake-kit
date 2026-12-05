import { Badge } from "@/components/ui/badge";
import type {
  IntakeLinkStatus,
  IntegrationJobStatus,
  ProjectStatus,
  SubmissionStatus,
} from "@/types/database";

const PROJECT_STATUS_CONFIG: Record<
  ProjectStatus,
  { label: string; className: string }
> = {
  discovery: {
    label: "Discovery",
    className: "bg-[#EFEAE0] text-[#465440] border-[#DDD5C9]",
  },
  planning: {
    label: "Planning",
    className: "bg-[#EAE5DC] text-[#2A2824] border-[#D8D0C3]",
  },
  in_progress: {
    label: "In Progress",
    className: "bg-[#465440]/12 text-[#3B4836] border-[#465440]/25",
  },
  completed: {
    label: "Completed",
    className: "bg-[#3C6E47]/12 text-[#2E5938] border-[#3C6E47]/25",
  },
  on_hold: {
    label: "On Hold",
    className: "bg-[#B3664C]/12 text-[#924E37] border-[#B3664C]/25",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground border-border",
  },
};

const SUBMISSION_STATUS_CONFIG: Record<
  SubmissionStatus,
  { label: string; className: string }
> = {
  received: {
    label: "Received",
    className: "bg-[#B3664C]/12 text-[#8F4A33] border-[#B3664C]/25",
  },
  reviewing: {
    label: "Reviewing",
    className: "bg-[#EFEAE0] text-[#4A463E] border-[#DDD5C9]",
  },
  brief_ready: {
    label: "Brief Ready",
    className: "bg-[#465440]/14 text-[#384632] border-[#465440]/30",
  },
  archived: {
    label: "Archived",
    className: "bg-muted text-muted-foreground border-border",
  },
};

const LINK_STATUS_CONFIG: Record<
  IntakeLinkStatus,
  { label: string; className: string }
> = {
  active: {
    label: "Active",
    className: "bg-[#465440]/14 text-[#384632] border-[#465440]/30",
  },
  exhausted: {
    label: "Submitted",
    className: "bg-[#3C6E47]/12 text-[#2E5938] border-[#3C6E47]/25",
  },
  revoked: {
    label: "Revoked",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  expired: {
    label: "Expired",
    className: "bg-muted text-muted-foreground border-border",
  },
};

const INTEGRATION_STATUS_CONFIG: Record<
  IntegrationJobStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Queued",
    className: "bg-[#EFEAE0] text-[#4A463E] border-[#DDD5C9]",
  },
  processing: {
    label: "Syncing",
    className: "bg-[#465440]/12 text-[#384632] border-[#465440]/25",
  },
  succeeded: {
    label: "Synced to Sheets",
    className: "bg-[#3C6E47]/12 text-[#2E5938] border-[#3C6E47]/25",
  },
  dead_letter: {
    label: "Sync Failed",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = PROJECT_STATUS_CONFIG[status];
  return (
    <Badge variant="outline" className={cfg.className}>
      {cfg.label}
    </Badge>
  );
}

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  const cfg = SUBMISSION_STATUS_CONFIG[status];
  return (
    <Badge variant="outline" className={cfg.className}>
      {cfg.label}
    </Badge>
  );
}

export function IntakeLinkStatusBadge({
  status,
  isExpired = false,
}: {
  status: IntakeLinkStatus;
  isExpired?: boolean;
}) {
  const effectiveStatus: IntakeLinkStatus =
    status === "active" && isExpired ? "expired" : status;
  const cfg = LINK_STATUS_CONFIG[effectiveStatus];
  return (
    <Badge variant="outline" className={cfg.className}>
      {cfg.label}
    </Badge>
  );
}

export function IntegrationStatusBadge({
  status,
}: {
  status: IntegrationJobStatus;
}) {
  const cfg = INTEGRATION_STATUS_CONFIG[status];
  return (
    <Badge variant="outline" className={cfg.className}>
      {cfg.label}
    </Badge>
  );
}
