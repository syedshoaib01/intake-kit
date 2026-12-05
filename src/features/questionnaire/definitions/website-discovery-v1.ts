export type BusinessCategoryId =
  | "interior_design"
  | "architecture"
  | "interior_architecture"
  | "branding_creative_studio"
  | "graphic_design"
  | "other_creative_practice";

export interface ChoiceOption {
  id: string;
  label: string;
  description?: string;
}

export interface StageMetadata {
  index: number;
  id: string;
  shortTitle: string;
  title: string;
  subtitle: string;
}

export const QUESTIONNAIRE_SLUG = "website-discovery-v1";
export const QUESTIONNAIRE_VERSION = 1;

export const QUESTIONNAIRE_STAGES: StageMetadata[] = [
  {
    index: 1,
    id: "your-studio",
    shortTitle: "Your Studio",
    title: "Tell us about your studio",
    subtitle:
      "Start with the fundamentals so we understand who you are and where your practice sits today.",
  },
  {
    index: 2,
    id: "your-work",
    shortTitle: "Work & Audience",
    title: "Your work and ideal clients",
    subtitle:
      "Select the services you focus on and the type of projects you want your new website to attract.",
  },
  {
    index: 3,
    id: "objectives",
    shortTitle: "Objectives",
    title: "What your website needs to achieve",
    subtitle:
      "Define the primary business goal, essential pages, and core visitor journeys.",
  },
  {
    index: 4,
    id: "creative-direction",
    shortTitle: "Creative Direction",
    title: "Visual mood and design direction",
    subtitle:
      "Share how your website should feel, design styles you gravitate toward, and references you admire.",
  },
  {
    index: 5,
    id: "content-readiness",
    shortTitle: "Readiness",
    title: "Content, assets, and launch readiness",
    subtitle:
      "Help us understand what photography, copy, and brand assets are ready and your preferred launch window.",
  },
  {
    index: 6,
    id: "review-submit",
    shortTitle: "Review",
    title: "Review your discovery brief",
    subtitle:
      "Confirm every section looks accurate before sending it to the studio.",
  },
];

export const BUSINESS_CATEGORIES: ChoiceOption[] = [
  { id: "interior_design", label: "Interior Design" },
  { id: "architecture", label: "Architecture" },
  { id: "interior_architecture", label: "Interior Architecture" },
  {
    id: "branding_creative_studio",
    label: "Branding and Creative Studio",
  },
  { id: "graphic_design", label: "Graphic Design" },
  { id: "other_creative_practice", label: "Other Creative Practice" },
];

export const EXISTING_WEBSITE_STATUS_OPTIONS: ChoiceOption[] = [
  {
    id: "have_website",
    label: "We have an existing website",
    description: "Looking to redesign, elevate, or restructure it.",
  },
  {
    id: "outdated_or_placeholder",
    label: "We have a placeholder or outdated site",
    description: "It no longer reflects the calibre of our current work.",
  },
  {
    id: "no_website",
    label: "We do not have a website yet",
    description: "Building our studio's digital home from the ground up.",
  },
];

const INTERIOR_SERVICES: ChoiceOption[] = [
  { id: "residential_interiors", label: "Residential interiors" },
  { id: "commercial_interiors", label: "Commercial interiors" },
  { id: "hospitality_interiors", label: "Hospitality interiors" },
  { id: "office_workspace_design", label: "Office and workspace design" },
  { id: "space_planning", label: "Space planning" },
  {
    id: "furniture_custom_installations",
    label: "Furniture and custom installations",
  },
  { id: "renovation_remodelling", label: "Renovation and remodelling" },
  { id: "turnkey_interior_solutions", label: "Turnkey interior solutions" },
  { id: "other", label: "Other" },
];

const ARCHITECTURE_SERVICES: ChoiceOption[] = [
  { id: "residential_architecture", label: "Residential architecture" },
  { id: "commercial_architecture", label: "Commercial architecture" },
  { id: "institutional_architecture", label: "Institutional architecture" },
  { id: "interior_architecture", label: "Interior architecture" },
  { id: "renovation_restoration", label: "Renovation and restoration" },
  { id: "landscape_architecture", label: "Landscape architecture" },
  { id: "architectural_consultation", label: "Architectural consultation" },
  { id: "other", label: "Other" },
];

const CREATIVE_STUDIO_SERVICES: ChoiceOption[] = [
  { id: "brand_identity", label: "Brand identity" },
  { id: "graphic_design", label: "Graphic design" },
  { id: "digital_design", label: "Digital design" },
  { id: "creative_direction", label: "Creative direction" },
  { id: "photography", label: "Photography" },
  { id: "other", label: "Other" },
];

export function getServiceOptionsForCategory(
  category: BusinessCategoryId | string | undefined
): ChoiceOption[] {
  switch (category) {
    case "interior_design":
      return INTERIOR_SERVICES;
    case "architecture":
      return ARCHITECTURE_SERVICES;
    case "interior_architecture":
      return [
        ...INTERIOR_SERVICES.filter((opt) => opt.id !== "other"),
        ...ARCHITECTURE_SERVICES.filter(
          (opt) =>
            opt.id !== "other" &&
            opt.id !== "interior_architecture"
        ),
        { id: "other", label: "Other" },
      ];
    case "branding_creative_studio":
    case "graphic_design":
    case "other_creative_practice":
      return CREATIVE_STUDIO_SERVICES;
    default:
      return INTERIOR_SERVICES;
  }
}

export const PRIMARY_GOAL_OPTIONS: ChoiceOption[] = [
  { id: "generate_enquiries", label: "Generate more enquiries" },
  { id: "showcase_completed_projects", label: "Showcase completed projects" },
  { id: "establish_credibility", label: "Establish brand credibility" },
  { id: "attract_premium_clients", label: "Attract premium clients" },
  { id: "consultation_bookings", label: "Generate consultation bookings" },
  { id: "promote_services", label: "Promote services" },
  { id: "improve_visibility", label: "Improve online visibility" },
  { id: "other", label: "Other" },
];

export const WEBSITE_PAGE_OPTIONS: ChoiceOption[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "portfolio", label: "Portfolio" },
  { id: "project_pages", label: "Individual project pages" },
  { id: "testimonials", label: "Testimonials" },
  { id: "contact", label: "Contact" },
  { id: "faq", label: "FAQ" },
  { id: "blog_journal", label: "Blog or Journal" },
  { id: "team", label: "Team" },
  { id: "other", label: "Other" },
];

export const WEBSITE_FUNCTIONALITY_OPTIONS: ChoiceOption[] = [
  { id: "contact_form", label: "Contact form" },
  { id: "whatsapp_integration", label: "WhatsApp integration" },
  { id: "appointment_booking", label: "Appointment booking" },
  { id: "project_galleries", label: "Project galleries" },
  { id: "categorised_portfolio", label: "Categorised portfolio" },
  { id: "image_lightbox", label: "Image lightbox" },
  { id: "maps", label: "Maps" },
  { id: "social_links", label: "Social links" },
  { id: "blog", label: "Blog" },
  { id: "newsletter", label: "Newsletter" },
];

export const DESIGN_STYLE_OPTIONS: ChoiceOption[] = [
  {
    id: "minimal_understated",
    label: "Minimal and understated",
    description: "Generous whitespace, quiet typography, letting photography lead.",
  },
  {
    id: "modern_contemporary",
    label: "Modern and contemporary",
    description: "Sharp architectural grids, crisp contrast, clean proportions.",
  },
  {
    id: "premium_luxurious",
    label: "Premium and luxurious",
    description: "Elevated editorial pacing with tactile, high-craft detailing.",
  },
  {
    id: "elegant_sophisticated",
    label: "Elegant and sophisticated",
    description: "Refined serif hierarchy with poised, timeless restraint.",
  },
  {
    id: "warm_welcoming",
    label: "Warm and welcoming",
    description: "Natural stone and earth tones that feel inviting and human.",
  },
  {
    id: "bold_experimental",
    label: "Bold and experimental",
    description: "Expressive scale, asymmetric layouts, confident visual statements.",
  },
  {
    id: "artistic_expressive",
    label: "Artistic and expressive",
    description: "Gallery-like storytelling focused on atmosphere and craft.",
  },
  {
    id: "traditional_timeless",
    label: "Traditional and timeless",
    description: "Classic proportions built to age gracefully over years.",
  },
];

export const DESIRED_EMOTION_OPTIONS: ChoiceOption[] = [
  { id: "trust", label: "Trust & authority" },
  { id: "calm", label: "Calm & clarity" },
  { id: "craftsmanship", label: "Craft & attention to detail" },
  { id: "exclusivity", label: "Discerning & elevated" },
  { id: "warmth", label: "Warmth & approachability" },
  { id: "creativity", label: "Originality & vision" },
];

export const BRAND_IDENTITY_STATUS_OPTIONS: ChoiceOption[] = [
  {
    id: "established_guidelines",
    label: "Complete brand guidelines",
    description: "Logo, colour palette, and typography are defined.",
  },
  {
    id: "logo_only",
    label: "Logo only",
    description: "We have a logo, but digital colours and typography need direction.",
  },
  {
    id: "refresh_needed",
    label: "Needs refinement",
    description: "Existing branding feels dated and should be lightly elevated.",
  },
  {
    id: "none_yet",
    label: "Starting fresh",
    description: "No formal brand identity system exists yet.",
  },
];

export const ASSET_READINESS_OPTIONS: ChoiceOption[] = [
  { id: "ready", label: "Ready to share" },
  { id: "partially_ready", label: "Partially ready" },
  { id: "in_progress", label: "Currently being prepared" },
  { id: "need_support", label: "Need guidance / support" },
];

export const WRITTEN_CONTENT_OPTIONS: ChoiceOption[] = [
  { id: "ready", label: "All copy is written" },
  { id: "draft_notes", label: "Rough notes / bullet points" },
  { id: "need_copywriting", label: "Need copywriting support" },
];

export const CONTENT_PROVIDER_OPTIONS: ChoiceOption[] = [
  { id: "studio_founder", label: "Studio founder / principal" },
  { id: "internal_team", label: "Internal studio team" },
  { id: "external_copywriter", label: "External copywriter / PR" },
  { id: "collaborative", label: "Collaborative with web developer" },
];

export const DOMAIN_OWNERSHIP_OPTIONS: ChoiceOption[] = [
  { id: "owned", label: "Yes, we already own our domain" },
  { id: "need_to_register", label: "No, we need help registering one" },
  { id: "unsure", label: "Not sure / need to check" },
];

export const LAUNCH_TIMELINE_OPTIONS: ChoiceOption[] = [
  { id: "asap_4_weeks", label: "Within 4 weeks" },
  { id: "1_to_2_months", label: "1–2 months" },
  { id: "2_to_3_months", label: "2–3 months" },
  { id: "flexible", label: "Flexible / quality first" },
];

const ALL_OPTION_MAP: Record<string, string> = Object.fromEntries(
  [
    ...BUSINESS_CATEGORIES,
    ...EXISTING_WEBSITE_STATUS_OPTIONS,
    ...INTERIOR_SERVICES,
    ...ARCHITECTURE_SERVICES,
    ...CREATIVE_STUDIO_SERVICES,
    ...PRIMARY_GOAL_OPTIONS,
    ...WEBSITE_PAGE_OPTIONS,
    ...WEBSITE_FUNCTIONALITY_OPTIONS,
    ...DESIGN_STYLE_OPTIONS,
    ...DESIRED_EMOTION_OPTIONS,
    ...BRAND_IDENTITY_STATUS_OPTIONS,
    ...ASSET_READINESS_OPTIONS,
    ...WRITTEN_CONTENT_OPTIONS,
    ...CONTENT_PROVIDER_OPTIONS,
    ...DOMAIN_OWNERSHIP_OPTIONS,
    ...LAUNCH_TIMELINE_OPTIONS,
  ].map((item) => [item.id, item.label])
);

export function getOptionLabel(id: string | undefined | null): string {
  if (!id) return "—";
  return ALL_OPTION_MAP[id] ?? id;
}

export function getOptionLabels(ids: string[] | undefined | null): string[] {
  if (!ids || ids.length === 0) return [];
  return ids.map((id) => getOptionLabel(id));
}
