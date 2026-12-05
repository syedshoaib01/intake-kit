import { z } from "zod";
import type { ProjectStatus } from "@/types/database";

export const PROJECT_STATUSES: ProjectStatus[] = [
  "discovery",
  "planning",
  "in_progress",
  "completed",
  "on_hold",
  "cancelled",
];

export const createProjectSchema = z.object({
  client_id: z.string().uuid("Select a valid client."),
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters.")
    .max(160, "Project name cannot exceed 160 characters."),
  description: z.string().trim().max(2000).optional().default(""),
  status: z
    .enum([
      "discovery",
      "planning",
      "in_progress",
      "completed",
      "on_hold",
      "cancelled",
    ])
    .default("discovery"),
});

export const updateProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters.")
    .max(160)
    .optional(),
  description: z.string().trim().max(2000).optional(),
  status: z
    .enum([
      "discovery",
      "planning",
      "in_progress",
      "completed",
      "on_hold",
      "cancelled",
    ])
    .optional(),
});

export const createInvitationSchema = z.object({
  expiresInDays: z.coerce
    .number()
    .int()
    .min(1, "Expiration must be at least 1 day.")
    .max(90, "Expiration cannot exceed 90 days.")
    .default(14),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
