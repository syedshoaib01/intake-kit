// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitStoreForTesting } from "@/lib/security/rate-limit";
import { getDefaultDiscoveryAnswers } from "@/features/questionnaire/schemas/website-discovery-v1";

const mockMaybeSingle = vi.fn();
const mockRpc = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: mockMaybeSingle,
        }),
      }),
    }),
    rpc: mockRpc,
  }),
}));

import { GET } from "@/app/api/public/intakes/[token]/route";
import { POST } from "@/app/api/public/intakes/[token]/submissions/route";

const VALID_TOKEN = "a".repeat(43);

function makeValidAnswers() {
  return {
    ...getDefaultDiscoveryAnswers(),
    studio_name: "Atelier Noor",
    contact_name: "Noor Ali",
    business_email: "noor@ateliernoor.com",
    preferred_phone: "+44 7700 900123",
    studio_location: "London",
    existing_website_status: "no_website",
    business_category: "interior_design" as const,
    business_description: "Bespoke residential interiors.",
    services: ["residential_interiors"],
    ideal_clients: "Private homeowners.",
    typical_project_types: "Full home interiors.",
    geographical_areas_served: "London",
    studio_differentiator: "Warm natural materiality.",
    most_important_visitor_action: "Book a consultation.",
    preferred_design_styles: ["minimal_understated"],
    desired_visitor_emotions: ["calm"],
    accuracy_confirmed: true as const,
  };
}

describe("Public intake API routes", () => {
  beforeEach(() => {
    resetRateLimitStoreForTesting();
    mockMaybeSingle.mockReset();
    mockRpc.mockReset();
  });

  it("returns 404 for malformed or nonexistent tokens without leaking internal IDs", async () => {
    const res = await GET(new Request("http://localhost/api/public/intakes/bad"), {
      params: Promise.resolve({ token: "bad" }),
    });
    expect(res.status).toBe(404);
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
  });

  it("returns sanitized invitation metadata for active tokens", async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        status: "active",
        expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        revoked_at: null,
        submission_count: 0,
        max_submissions: 1,
        projects: {
          name: "Atelier Website",
          clients: {
            business_name: "Atelier Noor",
            contact_name: "Noor Ali",
            business_category: "Interior Design",
          },
        },
        questionnaire_versions: {
          version_number: 1,
          questionnaire_templates: {
            name: "Website Discovery Questionnaire",
            slug: "website-discovery-v1",
          },
        },
      },
      error: null,
    });

    const res = await GET(
      new Request(`http://localhost/api/public/intakes/${VALID_TOKEN}`),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.invitation.projectName).toBe("Atelier Website");
    expect(json.invitation.token_hash).toBeUndefined();
    expect(json.invitation.workspace_id).toBeUndefined();
  });

  it("returns 410 for expired or revoked invitations", async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        status: "active",
        expires_at: new Date(Date.now() - 60_000).toISOString(),
        revoked_at: null,
        submission_count: 0,
        max_submissions: 1,
      },
      error: null,
    });

    const expiredRes = await GET(
      new Request(`http://localhost/api/public/intakes/${VALID_TOKEN}`),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    expect(expiredRes.status).toBe(410);

    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        status: "revoked",
        expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        revoked_at: new Date().toISOString(),
        submission_count: 0,
        max_submissions: 1,
      },
      error: null,
    });

    const revokedRes = await GET(
      new Request(`http://localhost/api/public/intakes/${VALID_TOKEN}`),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    expect(revokedRes.status).toBe(410);
  });

  it("validates payload, rejects oversized bodies, and supports idempotent submissions", async () => {
    // 1. Invalid submission body -> 400
    const badRes = await POST(
      new Request(
        `http://localhost/api/public/intakes/${VALID_TOKEN}/submissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionnaireVersion: 1, idempotencyKey: "short", answers: {} }),
        }
      ),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    expect(badRes.status).toBe(400);

    // 2. Oversized body -> 413
    const hugeBody = "x".repeat(135 * 1024);
    const hugeRes = await POST(
      new Request(
        `http://localhost/api/public/intakes/${VALID_TOKEN}/submissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: hugeBody,
        }
      ),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    expect(hugeRes.status).toBe(413);

    // 3. First submission -> 201
    mockRpc.mockResolvedValueOnce({
      data: [
        {
          submission_id: "sub-uuid-1",
          submission_reference: "SB-2026-112233",
          submitted_at: "2026-12-05T18:00:00.000Z",
          idempotent_replay: false,
          error_code: null,
        },
      ],
      error: null,
    });

    const okRes = await POST(
      new Request(
        `http://localhost/api/public/intakes/${VALID_TOKEN}/submissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionnaireVersion: 1,
            idempotencyKey: "idem-key-12345678",
            answers: makeValidAnswers(),
          }),
        }
      ),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    expect(okRes.status).toBe(201);
    const okJson = await okRes.json();
    expect(okJson.submission.submissionReference).toBe("SB-2026-112233");
    expect(okJson.submission.idempotentReplay).toBe(false);

    // 4. Duplicate retry with same idempotencyKey -> 200 idempotentReplay: true
    mockRpc.mockResolvedValueOnce({
      data: [
        {
          submission_id: "sub-uuid-1",
          submission_reference: "SB-2026-112233",
          submitted_at: "2026-12-05T18:00:00.000Z",
          idempotent_replay: true,
          error_code: null,
        },
      ],
      error: null,
    });

    const replayRes = await POST(
      new Request(
        `http://localhost/api/public/intakes/${VALID_TOKEN}/submissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionnaireVersion: 1,
            idempotencyKey: "idem-key-12345678",
            answers: makeValidAnswers(),
          }),
        }
      ),
      { params: Promise.resolve({ token: VALID_TOKEN }) }
    );
    expect(replayRes.status).toBe(200);
    const replayJson = await replayRes.json();
    expect(replayJson.submission.idempotentReplay).toBe(true);
  });
});
