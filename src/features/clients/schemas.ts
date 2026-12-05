import { z } from "zod";
import { BUSINESS_CATEGORIES } from "@/features/questionnaire/definitions/website-discovery-v1";

export const CLIENT_CATEGORY_LABELS = BUSINESS_CATEGORIES.map((c) => c.label);

export const clientInputSchema = z.object({
  business_name: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters.")
    .max(160, "Business name cannot exceed 160 characters."),
  business_category: z
    .string()
    .trim()
    .min(2, "Select a business category.")
    .max(80),
  contact_name: z
    .string()
    .trim()
    .min(2, "Contact name must be at least 2 characters.")
    .max(120, "Contact name cannot exceed 120 characters."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254),
  phone: z.string().trim().max(40).optional().default(""),
  website_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Website URL must start with https:// or http://" }
    )
    .optional()
    .default(""),
  location: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
});

export type ClientInput = z.infer<typeof clientInputSchema>;
