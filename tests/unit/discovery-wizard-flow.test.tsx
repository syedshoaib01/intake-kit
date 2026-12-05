import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DiscoveryWizard } from "@/features/questionnaire/components/discovery-wizard";

describe("DiscoveryWizard 6-stage interactive flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
  });

  it("guides the client from Welcome through all 6 stages, preserves draft on failure, and confirms on success", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: "Temporary server issue" },
          }),
          { status: 500 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            submission: {
              id: "sub-123",
              submissionReference: "SB-2026-AB12CD",
              submittedAt: "2026-12-05T18:00:00.000Z",
            },
          }),
          { status: 201 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <DiscoveryWizard
        token="valid-token-abcdefghijklmnopqrstuvwxyz123456"
        invitation={{
          projectName: "Flagship Website",
          clientBusinessName: "Atelier Noor",
          clientContactName: "Noor Ali",
          businessCategoryHint: "Interior Design",
        }}
      />
    );

    // Welcome Screen
    expect(
      screen.getByText(/Let's build something that represents your work\./i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Start discovery/i }));

    // Stage 1 — Your Studio
    expect(
      screen.getByRole("heading", { name: /Tell us about your studio/i })
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Business email/i), {
      target: { value: "noor@ateliernoor.com" },
    });
    fireEvent.change(screen.getByLabelText(/Preferred phone or WhatsApp/i), {
      target: { value: "+44 7700 900123" },
    });
    fireEvent.change(screen.getByLabelText(/Studio location/i), {
      target: { value: "London" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /We do not have a website yet/i })
    );
    fireEvent.change(screen.getByLabelText(/Short studio overview/i), {
      target: {
        value: "Residential interior architecture focused on warm natural stone.",
      },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Stage 2 — Work & Audience
    await screen.findByRole("heading", { name: /Your work and ideal clients/i });
    fireEvent.click(
      screen.getByRole("button", { name: "Residential interiors" })
    );
    fireEvent.change(screen.getByLabelText(/Who are your ideal clients/i), {
      target: { value: "Private homeowners renovating period residences." },
    });
    fireEvent.change(
      screen.getByLabelText(/Typical project types and scale/i),
      { target: { value: "Full-home interior architecture commissions." } }
    );
    fireEvent.change(screen.getByLabelText(/Geographical areas served/i), {
      target: { value: "London & Surrey" },
    });
    fireEvent.change(screen.getByLabelText(/What makes your studio different/i), {
      target: { value: "End-to-end joinery and lighting curation." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Stage 3 — Website Objectives
    await screen.findByRole("heading", {
      name: /What your website needs to achieve/i,
    });
    fireEvent.change(screen.getByLabelText(/Most important visitor action/i), {
      target: { value: "Send a project enquiry via the contact form." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Stage 4 — Creative Direction
    await screen.findByRole("heading", {
      name: /Visual mood and design direction/i,
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Minimal and understated/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /Calm & clarity/i }));
    fireEvent.click(screen.getByRole("button", { name: /Add reference/i }));
    fireEvent.change(
      screen.getByPlaceholderText("https://example-studio.com"),
      { target: { value: "https://inspo.example.com" } }
    );
    fireEvent.change(
      screen.getByPlaceholderText(/What stands out about this site/i),
      { target: { value: "Balanced whitespace and editorial serif headings." } }
    );
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Stage 5 — Content & Readiness
    await screen.findByRole("heading", {
      name: /Content, assets, and launch readiness/i,
    });
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Stage 6 — Review & Submit
    await screen.findByRole("heading", {
      name: /Review your discovery brief/i,
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /I confirm that the details provided above are accurate/i,
      })
    );

    // First submit fails -> answers & step must stay intact
    fireEvent.click(
      screen.getByRole("button", { name: /Submit discovery brief/i })
    );
    await screen.findByText(/Temporary server issue/i);
    expect(
      screen.getByRole("heading", { name: /Review your discovery brief/i })
    ).toBeInTheDocument();

    // Retry submit -> succeeds and renders confirmation + clears draft
    fireEvent.click(
      screen.getByRole("button", { name: /Submit discovery brief/i })
    );
    await screen.findByText(
      /Thank you\. We've got everything we need to get started\./i
    );
    expect(screen.getByText("SB-2026-AB12CD")).toBeInTheDocument();
    await waitFor(() => {
      expect(window.localStorage.length).toBe(0);
    });

    vi.unstubAllGlobals();
  });
});
