import { z } from "zod";
import {
  ASSET_READINESS_OPTIONS,
  BRAND_IDENTITY_STATUS_OPTIONS,
  BUSINESS_CATEGORIES,
  CONTENT_PROVIDER_OPTIONS,
  DESIRED_EMOTION_OPTIONS,
  DESIGN_STYLE_OPTIONS,
  DOMAIN_OWNERSHIP_OPTIONS,
  EXISTING_WEBSITE_STATUS_OPTIONS,
  LAUNCH_TIMELINE_OPTIONS,
  PRIMARY_GOAL_OPTIONS,
  WEBSITE_FUNCTIONALITY_OPTIONS,
  WEBSITE_PAGE_OPTIONS,
  WRITTEN_CONTENT_OPTIONS,
  type BusinessCategoryId,
} from "../definitions/website-discovery-v1";

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL must be under 500 characters.")
  .refine((val) => isSafeHttpUrl(val), {
    message: "Enter a valid URL starting with https:// or http://",
  });

export const businessCategoryIds = BUSINESS_CATEGORIES.map((c) => c.id) as [
  BusinessCategoryId,
  ...BusinessCategoryId[],
];

const existingWebsiteStatusIds = EXISTING_WEBSITE_STATUS_OPTIONS.map(
  (o) => o.id
) as [string, ...string[]];
const primaryGoalIds = PRIMARY_GOAL_OPTIONS.map((o) => o.id) as [
  string,
  ...string[],
];
const websitePageIds = new Set(WEBSITE_PAGE_OPTIONS.map((o) => o.id));
const websiteFunctionalityIds = new Set(
  WEBSITE_FUNCTIONALITY_OPTIONS.map((o) => o.id)
);
const designStyleIds = new Set(DESIGN_STYLE_OPTIONS.map((o) => o.id));
const desiredEmotionIds = new Set(DESIRED_EMOTION_OPTIONS.map((o) => o.id));
const brandIdentityStatusIds = BRAND_IDENTITY_STATUS_OPTIONS.map(
  (o) => o.id
) as [string, ...string[]];
const assetReadinessIds = ASSET_READINESS_OPTIONS.map((o) => o.id) as [
  string,
  ...string[],
];
const writtenContentIds = WRITTEN_CONTENT_OPTIONS.map((o) => o.id) as [
  string,
  ...string[],
];
const contentProviderIds = CONTENT_PROVIDER_OPTIONS.map((o) => o.id) as [
  string,
  ...string[],
];
const domainOwnershipIds = DOMAIN_OWNERSHIP_OPTIONS.map((o) => o.id) as [
  string,
  ...string[],
];
const launchTimelineIds = LAUNCH_TIMELINE_OPTIONS.map((o) => o.id) as [
  string,
  ...string[],
];

export const referenceWebsiteSchema = z.object({
  url: safeHttpUrlSchema,
  notes: z
    .string()
    .trim()
    .min(3, "Share briefly what you appreciate about this reference.")
    .max(500, "Notes cannot exceed 500 characters."),
});

export const stage1Schema = z
  .object({
    studio_name: z
      .string()
      .trim()
      .min(2, "Enter your studio or business name.")
      .max(160, "Studio name cannot exceed 160 characters."),
    contact_name: z
      .string()
      .trim()
      .min(2, "Enter the primary contact name.")
      .max(120, "Contact name cannot exceed 120 characters."),
    business_email: z
      .string()
      .trim()
      .email("Enter a valid business email address.")
      .max(254),
    preferred_phone: z
      .string()
      .trim()
      .min(5, "Enter a phone or WhatsApp number we can reach you on.")
      .max(40, "Phone number cannot exceed 40 characters."),
    studio_location: z
      .string()
      .trim()
      .min(2, "Enter your studio city or region.")
      .max(120, "Location cannot exceed 120 characters."),
    existing_website_status: z.enum(existingWebsiteStatusIds, {
      error: "Select your current website status.",
    }),
    existing_website_url: z.string().trim().max(500).optional().default(""),
    business_category: z.enum(businessCategoryIds, {
      error: "Select your studio category.",
    }),
    business_description: z
      .string()
      .trim()
      .min(10, "Share a brief overview of your practice (at least 10 characters).")
      .max(1500, "Description cannot exceed 1500 characters."),
  })
  .superRefine((data, ctx) => {
    if (data.existing_website_status !== "no_website") {
      if (!data.existing_website_url) {
        ctx.addIssue({
          code: "custom",
          path: ["existing_website_url"],
          message: "Please provide your current website URL.",
        });
      } else if (!isSafeHttpUrl(data.existing_website_url)) {
        ctx.addIssue({
          code: "custom",
          path: ["existing_website_url"],
          message: "Enter a valid URL starting with https:// or http://",
        });
      }
    }
  });

export const stage2Schema = z.object({
  services: z
    .array(z.string().trim().min(1).max(80))
    .min(1, "Select at least one service your studio offers.")
    .max(16, "Select up to 16 services."),
  other_service_details: z.string().trim().max(300).optional().default(""),
  ideal_clients: z
    .string()
    .trim()
    .min(5, "Describe the ideal clients you want to attract.")
    .max(1000, "Ideal clients summary cannot exceed 1000 characters."),
  typical_project_types: z
    .string()
    .trim()
    .min(5, "Describe your typical project scope or scale.")
    .max(1000, "Project types summary cannot exceed 1000 characters."),
  geographical_areas_served: z
    .string()
    .trim()
    .min(2, "Enter the cities, regions, or countries you serve.")
    .max(300, "Geographical area cannot exceed 300 characters."),
  studio_differentiator: z
    .string()
    .trim()
    .min(5, "Tell us what sets your studio apart.")
    .max(1200, "Differentiator cannot exceed 1200 characters."),
  comparable_studios: z.string().trim().max(1000).optional().default(""),
});

export const stage3Schema = z.object({
  primary_goal: z.enum(primaryGoalIds, {
    error: "Select the primary objective for your website.",
  }),
  secondary_goals: z
    .array(z.string().trim().min(1).max(80))
    .max(8)
    .default([]),
  most_important_visitor_action: z
    .string()
    .trim()
    .min(3, "Describe the most important action a visitor should take.")
    .max(400, "Visitor action cannot exceed 400 characters."),
  required_pages: z
    .array(
      z
        .string()
        .trim()
        .refine((id) => websitePageIds.has(id), "Invalid page selection.")
    )
    .min(1, "Select at least one required page.")
    .max(15),
  required_functionality: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (id) => websiteFunctionalityIds.has(id),
          "Invalid functionality selection."
        )
    )
    .max(15)
    .default([]),
  must_have_features: z.string().trim().max(1200).optional().default(""),
  features_to_avoid: z.string().trim().max(1200).optional().default(""),
});

export const stage4Schema = z.object({
  preferred_design_styles: z
    .array(
      z
        .string()
        .trim()
        .refine((id) => designStyleIds.has(id), "Invalid design style.")
    )
    .min(1, "Choose at least one design direction.")
    .max(3, "Select up to three design styles so direction stays focused."),
  desired_visitor_emotions: z
    .array(
      z
        .string()
        .trim()
        .refine((id) => desiredEmotionIds.has(id), "Invalid emotion choice.")
    )
    .min(1, "Select at least one feeling visitors should experience.")
    .max(6),
  no_colour_preference: z.boolean().default(false),
  preferred_colours: z.string().trim().max(400).optional().default(""),
  colours_or_styles_to_avoid: z.string().trim().max(400).optional().default(""),
  brand_identity_status: z.enum(brandIdentityStatusIds, {
    error: "Select your current brand identity status.",
  }),
  reference_websites: z
    .array(referenceWebsiteSchema)
    .max(3, "Add up to three reference websites.")
    .default([]),
  disliked_websites_or_styles: z.string().trim().max(800).optional().default(""),
});

export const stage5Schema = z.object({
  logo_availability: z.enum(assetReadinessIds, {
    error: "Select logo readiness.",
  }),
  photography_availability: z.enum(assetReadinessIds, {
    error: "Select photography readiness.",
  }),
  written_content_readiness: z.enum(writtenContentIds, {
    error: "Select written copy readiness.",
  }),
  portfolio_readiness: z.enum(assetReadinessIds, {
    error: "Select portfolio readiness.",
  }),
  testimonial_availability: z.enum(assetReadinessIds, {
    error: "Select testimonial readiness.",
  }),
  content_provider: z.enum(contentProviderIds, {
    error: "Select who will provide content.",
  }),
  domain_ownership: z.enum(domainOwnershipIds, {
    error: "Select domain ownership status.",
  }),
  launch_timeline: z.enum(launchTimelineIds, {
    error: "Select your preferred launch timeline.",
  }),
  brand_asset_links: z.string().trim().max(1500).optional().default(""),
  additional_information: z.string().trim().max(2000).optional().default(""),
});

export const stage6Schema = z.object({
  accuracy_confirmed: z.literal(true, {
    error:
      "Please confirm that the discovery information is accurate before submitting.",
  }),
});

export const websiteDiscoveryV1Schema = stage1Schema
  .and(stage2Schema)
  .and(stage3Schema)
  .and(stage4Schema)
  .and(stage5Schema)
  .and(stage6Schema);

export type WebsiteDiscoveryV1Answers = z.infer<
  typeof websiteDiscoveryV1Schema
>;

export const publicSubmissionRequestSchema = z.object({
  questionnaireVersion: z.literal(1),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Invalid submission idempotency key.")
    .max(128),
  answers: websiteDiscoveryV1Schema,
});

export function getDefaultDiscoveryAnswers(prefill?: {
  studioName?: string;
  contactName?: string;
  businessCategory?: string;
}): WebsiteDiscoveryV1Answers {
  const matchedCategory = BUSINESS_CATEGORIES.find(
    (c) =>
      c.id === prefill?.businessCategory ||
      c.label.toLowerCase() === prefill?.businessCategory?.toLowerCase()
  );

  return {
    studio_name: prefill?.studioName ?? "",
    contact_name: prefill?.contactName ?? "",
    business_email: "",
    preferred_phone: "",
    studio_location: "",
    existing_website_status: "have_website",
    existing_website_url: "",
    business_category: (matchedCategory?.id ?? "interior_design") as BusinessCategoryId,
    business_description: "",
    services: [],
    other_service_details: "",
    ideal_clients: "",
    typical_project_types: "",
    geographical_areas_served: "",
    studio_differentiator: "",
    comparable_studios: "",
    primary_goal: "generate_enquiries",
    secondary_goals: [],
    most_important_visitor_action: "",
    required_pages: ["home", "about", "portfolio", "contact"],
    required_functionality: ["contact_form", "project_galleries"],
    must_have_features: "",
    features_to_avoid: "",
    preferred_design_styles: [],
    desired_visitor_emotions: [],
    no_colour_preference: false,
    preferred_colours: "",
    colours_or_styles_to_avoid: "",
    brand_identity_status: "established_guidelines",
    reference_websites: [],
    disliked_websites_or_styles: "",
    logo_availability: "ready",
    photography_availability: "partially_ready",
    written_content_readiness: "draft_notes",
    portfolio_readiness: "partially_ready",
    testimonial_availability: "partially_ready",
    content_provider: "studio_founder",
    domain_ownership: "owned",
    launch_timeline: "1_to_2_months",
    brand_asset_links: "",
    additional_information: "",
    accuracy_confirmed: false as unknown as true,
  };
}
