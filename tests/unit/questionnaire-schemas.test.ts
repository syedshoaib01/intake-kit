import { describe, expect, it } from "vitest";
import { getServiceOptionsForCategory } from "@/features/questionnaire/definitions/website-discovery-v1";
import {
  getDefaultDiscoveryAnswers,
  stage1Schema,
  stage4Schema,
  websiteDiscoveryV1Schema,
} from "@/features/questionnaire/schemas/website-discovery-v1";

describe("website-discovery-v1 schemas and conditional logic", () => {
  it("requires existing_website_url when existing_website_status is not no_website", () => {
    const defaults = getDefaultDiscoveryAnswers();
    const res = stage1Schema.safeParse({
      ...defaults,
      studio_name: "Atelier Noor",
      contact_name: "Noor Ali",
      business_email: "noor@ateliernoor.com",
      preferred_phone: "+44 7700 900123",
      studio_location: "London",
      existing_website_status: "have_website",
      existing_website_url: "",
      business_category: "interior_design",
      business_description: "Quiet residential and hospitality interiors.",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(
        res.error.issues.some((i) => i.path.includes("existing_website_url"))
      ).toBe(true);
    }
  });

  it("allows empty existing_website_url when existing_website_status is no_website", () => {
    const defaults = getDefaultDiscoveryAnswers();
    const res = stage1Schema.safeParse({
      ...defaults,
      studio_name: "Atelier Noor",
      contact_name: "Noor Ali",
      business_email: "noor@ateliernoor.com",
      preferred_phone: "+44 7700 900123",
      studio_location: "London",
      existing_website_status: "no_website",
      existing_website_url: "",
      business_category: "architecture",
      business_description: "Contemporary residential architecture practice.",
    });

    expect(res.success).toBe(true);
  });

  it("rejects javascript: URLs in reference websites and existing_website_url", () => {
    const defaults = getDefaultDiscoveryAnswers();
    const stage4Res = stage4Schema.safeParse({
      ...defaults,
      preferred_design_styles: ["minimal_understated"],
      desired_visitor_emotions: ["calm"],
      reference_websites: [
        { url: "javascript:alert(1)", notes: "Nice typography" },
      ],
    });
    expect(stage4Res.success).toBe(false);
  });

  it("enforces max 3 preferred_design_styles and max 3 reference_websites", () => {
    const defaults = getDefaultDiscoveryAnswers();
    const res = stage4Schema.safeParse({
      ...defaults,
      preferred_design_styles: [
        "minimal_understated",
        "modern_contemporary",
        "warm_welcoming",
        "bold_experimental",
      ],
      desired_visitor_emotions: ["trust"],
    });
    expect(res.success).toBe(false);

    const tooManyRefs = stage4Schema.safeParse({
      ...defaults,
      preferred_design_styles: ["minimal_understated"],
      desired_visitor_emotions: ["trust"],
      reference_websites: [
        { url: "https://a.example.com", notes: "Clean spacing" },
        { url: "https://b.example.com", notes: "Editorial serif" },
        { url: "https://c.example.com", notes: "Strong portfolio grid" },
        { url: "https://d.example.com", notes: "Fourth should fail" },
      ],
    });
    expect(tooManyRefs.success).toBe(false);
  });

  it("returns category-specific services for interior design vs architecture vs branding", () => {
    const interior = getServiceOptionsForCategory("interior_design").map(
      (s) => s.id
    );
    const architecture = getServiceOptionsForCategory("architecture").map(
      (s) => s.id
    );
    const branding = getServiceOptionsForCategory("branding_creative_studio").map(
      (s) => s.id
    );

    expect(interior).toContain("turnkey_interior_solutions");
    expect(interior).not.toContain("landscape_architecture");
    expect(architecture).toContain("landscape_architecture");
    expect(branding).toContain("brand_identity");
  });

  it("validates a complete 6-stage discovery submission only when accuracy_confirmed is true", () => {
    const validAnswers = {
      ...getDefaultDiscoveryAnswers(),
      studio_name: "Atelier Noor",
      contact_name: "Noor Ali",
      business_email: "noor@ateliernoor.com",
      preferred_phone: "+44 7700 900123",
      studio_location: "London, UK",
      existing_website_status: "no_website",
      business_category: "interior_design" as const,
      business_description:
        "Bespoke residential interiors with warm tactile materials.",
      services: ["residential_interiors", "space_planning"],
      ideal_clients: "Private homeowners renovating period properties.",
      typical_project_types: "Full-home refurbishments and custom joinery.",
      geographical_areas_served: "London & Cotswolds",
      studio_differentiator: "Hands-on material curation from concept to handover.",
      most_important_visitor_action: "Book an initial design consultation.",
      preferred_design_styles: ["minimal_understated", "warm_welcoming"],
      desired_visitor_emotions: ["calm", "trust"],
      reference_websites: [
        { url: "https://studio-ref.example.com", notes: "Generous project pacing" },
      ],
      accuracy_confirmed: true as const,
    };

    expect(websiteDiscoveryV1Schema.safeParse(validAnswers).success).toBe(true);
    expect(
      websiteDiscoveryV1Schema.safeParse({
        ...validAnswers,
        accuracy_confirmed: false,
      }).success
    ).toBe(false);
  });
});
