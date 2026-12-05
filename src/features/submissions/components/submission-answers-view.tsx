import {
  getOptionLabel,
  getOptionLabels,
} from "@/features/questionnaire/definitions/website-discovery-v1";
import type { WebsiteDiscoveryV1Answers } from "@/features/questionnaire/schemas/website-discovery-v1";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function FieldRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid gap-1 border-b border-border/60 py-2.5 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </dt>
      <dd className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
        {value && value.trim() ? value : "—"}
      </dd>
    </div>
  );
}

function ChipRow({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="grid gap-1 border-b border-border/60 py-2.5 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </dt>
      <dd className="flex flex-wrap gap-1.5">
        {items.length > 0 ? (
          items.map((item) => (
            <Badge key={item} variant="secondary" className="font-normal">
              {item}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </dd>
    </div>
  );
}

export function SubmissionAnswersView({
  answers,
}: {
  answers: Partial<WebsiteDiscoveryV1Answers>;
}) {
  const referenceSites = Array.isArray(answers.reference_websites)
    ? answers.reference_websites
    : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            1. Your Studio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl>
            <FieldRow label="Studio name" value={answers.studio_name} />
            <FieldRow label="Contact person" value={answers.contact_name} />
            <FieldRow label="Business email" value={answers.business_email} />
            <FieldRow label="Phone / WhatsApp" value={answers.preferred_phone} />
            <FieldRow label="Location" value={answers.studio_location} />
            <FieldRow
              label="Business category"
              value={getOptionLabel(answers.business_category)}
            />
            <FieldRow
              label="Website status"
              value={getOptionLabel(answers.existing_website_status)}
            />
            {answers.existing_website_url ? (
              <FieldRow
                label="Current website"
                value={answers.existing_website_url}
              />
            ) : null}
            <FieldRow
              label="Business overview"
              value={answers.business_description}
            />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            2. Work &amp; Audience
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl>
            <ChipRow
              label="Services offered"
              items={getOptionLabels(answers.services)}
            />
            {answers.other_service_details ? (
              <FieldRow
                label="Other service details"
                value={answers.other_service_details}
              />
            ) : null}
            <FieldRow label="Ideal clients" value={answers.ideal_clients} />
            <FieldRow
              label="Typical project types"
              value={answers.typical_project_types}
            />
            <FieldRow
              label="Geographical areas"
              value={answers.geographical_areas_served}
            />
            <FieldRow
              label="What sets them apart"
              value={answers.studio_differentiator}
            />
            <FieldRow
              label="Comparable studios"
              value={answers.comparable_studios}
            />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            3. Website Objectives
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl>
            <FieldRow
              label="Primary goal"
              value={getOptionLabel(answers.primary_goal)}
            />
            <ChipRow
              label="Secondary goals"
              items={getOptionLabels(answers.secondary_goals)}
            />
            <FieldRow
              label="Key visitor action"
              value={answers.most_important_visitor_action}
            />
            <ChipRow
              label="Required pages"
              items={getOptionLabels(answers.required_pages)}
            />
            <ChipRow
              label="Functionality"
              items={getOptionLabels(answers.required_functionality)}
            />
            <FieldRow
              label="Must-have features"
              value={answers.must_have_features}
            />
            <FieldRow
              label="Features to avoid"
              value={answers.features_to_avoid}
            />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            4. Creative Direction
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl>
            <ChipRow
              label="Preferred styles"
              items={getOptionLabels(answers.preferred_design_styles)}
            />
            <ChipRow
              label="Desired emotions"
              items={getOptionLabels(answers.desired_visitor_emotions)}
            />
            <FieldRow
              label="Colour preferences"
              value={
                answers.no_colour_preference
                  ? "No specific preference (open to studio direction)"
                  : answers.preferred_colours
              }
            />
            <FieldRow
              label="Colours / styles to avoid"
              value={answers.colours_or_styles_to_avoid}
            />
            <FieldRow
              label="Brand identity"
              value={getOptionLabel(answers.brand_identity_status)}
            />
            <FieldRow
              label="Disliked references"
              value={answers.disliked_websites_or_styles}
            />
          </dl>

          {referenceSites.length > 0 ? (
            <div className="space-y-2 border-t border-border/60 pt-3">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Reference websites
              </p>
              <div className="grid gap-3">
                {referenceSites.map((site, idx) => (
                  <div
                    key={`${site.url}-${idx}`}
                    className="rounded-lg border border-border bg-secondary/40 p-3"
                  >
                    <a
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-primary underline underline-offset-4 break-all"
                    >
                      {site.url}
                    </a>
                    <p className="mt-1 text-sm text-foreground">{site.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-normal">
            5. Content &amp; Readiness
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl>
            <FieldRow
              label="Logo availability"
              value={getOptionLabel(answers.logo_availability)}
            />
            <FieldRow
              label="Photography"
              value={getOptionLabel(answers.photography_availability)}
            />
            <FieldRow
              label="Written copy"
              value={getOptionLabel(answers.written_content_readiness)}
            />
            <FieldRow
              label="Portfolio & case studies"
              value={getOptionLabel(answers.portfolio_readiness)}
            />
            <FieldRow
              label="Testimonials"
              value={getOptionLabel(answers.testimonial_availability)}
            />
            <FieldRow
              label="Content owner"
              value={getOptionLabel(answers.content_provider)}
            />
            <FieldRow
              label="Domain ownership"
              value={getOptionLabel(answers.domain_ownership)}
            />
            <FieldRow
              label="Launch timeline"
              value={getOptionLabel(answers.launch_timeline)}
            />
            <FieldRow
              label="Brand asset links"
              value={answers.brand_asset_links}
            />
            <FieldRow
              label="Additional notes"
              value={answers.additional_information}
            />
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
