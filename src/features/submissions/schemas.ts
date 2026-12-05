import { z } from "zod";
import type { SubmissionStatus } from "@/types/database";

export const SUBMISSION_STATUSES: SubmissionStatus[] = [
  "received",
  "reviewing",
  "brief_ready",
  "archived",
];

export const updateSubmissionStatusSchema = z.object({
  status: z.enum(["received", "reviewing", "brief_ready", "archived"]),
});
