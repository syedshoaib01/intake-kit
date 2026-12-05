"use client";

import type { UseFormReturn } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  ASSET_READINESS_OPTIONS,
  BRAND_IDENTITY_STATUS_OPTIONS,
  BUSINESS_CATEGORIES,
  CONTENT_PROVIDER_OPTIONS,
  DESIRED_EMOTION_OPTIONS,
  DESIGN_STYLE_OPTIONS,
  DOMAIN_OWNERSHIP_OPTIONS,
  EXISTING_WEBSITE_STATUS_OPTIONS,
  getOptionLabel,
  getOptionLabels,
  getServiceOptionsForCategory,
  LAUNCH_TIMELINE_OPTIONS,
  PRIMARY_GOAL_OPTIONS,
  WEBSITE_FUNCTIONALITY_OPTIONS,
  WEBSITE_PAGE_OPTIONS,
  WRITTEN_CONTENT_OPTIONS,
  type BusinessCategoryId,
} from "../definitions/website-discovery-v1";
import type { WebsiteDiscoveryV1Answers } from "../schemas/website-discovery-v1";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChoiceCard, ChoiceChip, QuestionBlock } from "./choice-controls";

type WizardForm = UseFormReturn<WebsiteDiscoveryV1Answers>;

function toggleArrayItem(
  current: string[] | undefined,
  item: string,
  max?: number
): string[] {
  const list = Array.isArray(current) ? current : [];
  if (list.includes(item)) {
    return list.filter((x) => x !== item);
  }
  if (max !== undefined && list.length >= max) {
    return list;
  }
  return [...list, item];
}

export function Stage1Studio({ form }: { form: WizardForm }) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const existingStatus = watch("existing_website_status");
  const businessCategory = watch("business_category");

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <QuestionBlock
          label="Studio or business name"
          htmlFor="studio_name"
          required
          error={errors.studio_name?.message}
        >
          <Input
            id="studio_name"
            placeholder="e.g. Atelier Noor"
            className="h-11 bg-card"
            {...register("studio_name")}
          />
        </QuestionBlock>

        <QuestionBlock
          label="Your name"
          htmlFor="contact_name"
          required
          error={errors.contact_name?.message}
        >
          <Input
            id="contact_name"
            placeholder="e.g. Noor Ali"
            className="h-11 bg-card"
            {...register("contact_name")}
          />
        </QuestionBlock>

        <QuestionBlock
          label="Business email"
          htmlFor="business_email"
          required
          error={errors.business_email?.message}
        >
          <Input
            id="business_email"
            type="email"
            placeholder="studio@example.com"
            className="h-11 bg-card"
            {...register("business_email")}
          />
        </QuestionBlock>

        <QuestionBlock
          label="Preferred phone or WhatsApp number"
          htmlFor="preferred_phone"
          required
          error={errors.preferred_phone?.message}
        >
          <Input
            id="preferred_phone"
            type="tel"
            placeholder="+44 7700 900123"
            className="h-11 bg-card"
            {...register("preferred_phone")}
          />
        </QuestionBlock>
      </div>

      <QuestionBlock
        label="Studio location"
        htmlFor="studio_location"
        hint="City or country where your studio is based."
        required
        error={errors.studio_location?.message}
      >
        <Input
          id="studio_location"
          placeholder="e.g. London, UK"
          className="h-11 bg-card"
          {...register("studio_location")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="Business category"
        hint="Your selection tailors the services shown in the next stage."
        required
        error={errors.business_category?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {BUSINESS_CATEGORIES.map((cat) => (
            <ChoiceCard
              key={cat.id}
              title={cat.label}
              selected={businessCategory === cat.id}
              onClick={() => {
                setValue("business_category", cat.id as BusinessCategoryId, {
                  shouldValidate: true,
                });
                setValue("services", [], { shouldValidate: false });
              }}
            />
          ))}
        </div>
      </QuestionBlock>

      <QuestionBlock
        label="Existing website status"
        required
        error={errors.existing_website_status?.message}
      >
        <div className="grid gap-2.5">
          {EXISTING_WEBSITE_STATUS_OPTIONS.map((opt) => (
            <ChoiceCard
              key={opt.id}
              title={opt.label}
              description={opt.description}
              selected={existingStatus === opt.id}
              onClick={() =>
                setValue("existing_website_status", opt.id, {
                  shouldValidate: true,
                })
              }
            />
          ))}
        </div>
      </QuestionBlock>

      {existingStatus !== "no_website" ? (
        <QuestionBlock
          label="Current website URL"
          htmlFor="existing_website_url"
          hint="Include https:// so we can review your current presence."
          required
          error={errors.existing_website_url?.message}
        >
          <Input
            id="existing_website_url"
            type="url"
            placeholder="https://yourstudio.com"
            className="h-11 bg-card"
            {...register("existing_website_url")}
          />
        </QuestionBlock>
      ) : null}

      <QuestionBlock
        label="Short studio overview"
        htmlFor="business_description"
        hint="Describe your practice, design philosophy, and the work you are best known for."
        required
        error={errors.business_description?.message}
      >
        <Textarea
          id="business_description"
          rows={4}
          placeholder="We are an interior architecture studio focused on quiet residential renovations and tactile hospitality spaces…"
          className="bg-card"
          {...register("business_description")}
        />
      </QuestionBlock>
    </div>
  );
}

export function Stage2Work({ form }: { form: WizardForm }) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const category = watch("business_category");
  const selectedServices = watch("services") ?? [];
  const serviceOptions = getServiceOptionsForCategory(category);

  return (
    <div className="space-y-6">
      <QuestionBlock
        label="Core services you offer"
        hint={`Showing services tailored to ${getOptionLabel(category)}. Select all that apply.`}
        required
        error={errors.services?.message}
      >
        <div className="flex flex-wrap gap-2.5">
          {serviceOptions.map((opt) => (
            <ChoiceChip
              key={opt.id}
              label={opt.label}
              selected={selectedServices.includes(opt.id)}
              onClick={() =>
                setValue(
                  "services",
                  toggleArrayItem(selectedServices, opt.id),
                  { shouldValidate: true }
                )
              }
            />
          ))}
        </div>
      </QuestionBlock>

      {selectedServices.includes("other") ? (
        <QuestionBlock
          label="Other service details"
          htmlFor="other_service_details"
          error={errors.other_service_details?.message}
        >
          <Input
            id="other_service_details"
            placeholder="Specify any additional services…"
            className="h-11 bg-card"
            {...register("other_service_details")}
          />
        </QuestionBlock>
      ) : null}

      <QuestionBlock
        label="Who are your ideal clients?"
        htmlFor="ideal_clients"
        hint="e.g. Private homeowners renovating heritage residences, boutique hoteliers, or commercial developers."
        required
        error={errors.ideal_clients?.message}
      >
        <Textarea
          id="ideal_clients"
          rows={3}
          className="bg-card"
          {...register("ideal_clients")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="Typical project types and scale"
        htmlFor="typical_project_types"
        hint="Describe the scope, project sizes, or engagements you want more of."
        required
        error={errors.typical_project_types?.message}
      >
        <Textarea
          id="typical_project_types"
          rows={3}
          className="bg-card"
          {...register("typical_project_types")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="Geographical areas served"
        htmlFor="geographical_areas_served"
        required
        error={errors.geographical_areas_served?.message}
      >
        <Input
          id="geographical_areas_served"
          placeholder="e.g. London, Cotswolds, and international commissions"
          className="h-11 bg-card"
          {...register("geographical_areas_served")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="What makes your studio different?"
        htmlFor="studio_differentiator"
        hint="Think about your process, materials, client experience, or point of view."
        required
        error={errors.studio_differentiator?.message}
      >
        <Textarea
          id="studio_differentiator"
          rows={3}
          className="bg-card"
          {...register("studio_differentiator")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="Comparable studios or peers (optional)"
        htmlFor="comparable_studios"
        hint="Share names or links of peers in your space so we understand your market context."
        error={errors.comparable_studios?.message}
      >
        <Textarea
          id="comparable_studios"
          rows={2}
          className="bg-card"
          {...register("comparable_studios")}
        />
      </QuestionBlock>
    </div>
  );
}

export function Stage3Objectives({ form }: { form: WizardForm }) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const primaryGoal = watch("primary_goal");
  const secondaryGoals = watch("secondary_goals") ?? [];
  const requiredPages = watch("required_pages") ?? [];
  const requiredFunctionality = watch("required_functionality") ?? [];

  return (
    <div className="space-y-6">
      <QuestionBlock
        label="Primary website objective"
        hint="Choose the single most important outcome this website must deliver."
        required
        error={errors.primary_goal?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {PRIMARY_GOAL_OPTIONS.map((opt) => (
            <ChoiceCard
              key={opt.id}
              title={opt.label}
              selected={primaryGoal === opt.id}
              onClick={() =>
                setValue("primary_goal", opt.id, { shouldValidate: true })
              }
            />
          ))}
        </div>
      </QuestionBlock>

      <QuestionBlock
        label="Secondary objectives (optional)"
        hint="Select any supporting outcomes that also matter."
        error={errors.secondary_goals?.message}
      >
        <div className="flex flex-wrap gap-2">
          {PRIMARY_GOAL_OPTIONS.filter((opt) => opt.id !== primaryGoal).map(
            (opt) => (
              <ChoiceChip
                key={opt.id}
                label={opt.label}
                selected={secondaryGoals.includes(opt.id)}
                onClick={() =>
                  setValue(
                    "secondary_goals",
                    toggleArrayItem(secondaryGoals, opt.id),
                    { shouldValidate: true }
                  )
                }
              />
            )
          )}
        </div>
      </QuestionBlock>

      <QuestionBlock
        label="Most important visitor action"
        htmlFor="most_important_visitor_action"
        hint="When an ideal client finishes browsing your portfolio, what should they do next?"
        required
        error={errors.most_important_visitor_action?.message}
      >
        <Input
          id="most_important_visitor_action"
          placeholder="e.g. Submit a project enquiry form or book a 20-minute discovery call"
          className="h-11 bg-card"
          {...register("most_important_visitor_action")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="Required website pages"
        required
        error={errors.required_pages?.message}
      >
        <div className="flex flex-wrap gap-2">
          {WEBSITE_PAGE_OPTIONS.map((opt) => (
            <ChoiceChip
              key={opt.id}
              label={opt.label}
              selected={requiredPages.includes(opt.id)}
              onClick={() =>
                setValue(
                  "required_pages",
                  toggleArrayItem(requiredPages, opt.id),
                  { shouldValidate: true }
                )
              }
            />
          ))}
        </div>
      </QuestionBlock>

      <QuestionBlock
        label="Required functionality"
        hint="Select features needed for enquiries, showcases, or editorial updates."
        error={errors.required_functionality?.message}
      >
        <div className="flex flex-wrap gap-2">
          {WEBSITE_FUNCTIONALITY_OPTIONS.map((opt) => (
            <ChoiceChip
              key={opt.id}
              label={opt.label}
              selected={requiredFunctionality.includes(opt.id)}
              onClick={() =>
                setValue(
                  "required_functionality",
                  toggleArrayItem(requiredFunctionality, opt.id),
                  { shouldValidate: true }
                )
              }
            />
          ))}
        </div>
      </QuestionBlock>

      <div className="grid gap-5 sm:grid-cols-2">
        <QuestionBlock
          label="Features that must be included (optional)"
          htmlFor="must_have_features"
          error={errors.must_have_features?.message}
        >
          <Textarea
            id="must_have_features"
            rows={3}
            placeholder="e.g. Project budget range selector on contact form…"
            className="bg-card"
            {...register("must_have_features")}
          />
        </QuestionBlock>

        <QuestionBlock
          label="Anything you definitely want to avoid (optional)"
          htmlFor="features_to_avoid"
          error={errors.features_to_avoid?.message}
        >
          <Textarea
            id="features_to_avoid"
            rows={3}
            placeholder="e.g. Pop-up newsletter modals or cluttered pricing tables…"
            className="bg-card"
            {...register("features_to_avoid")}
          />
        </QuestionBlock>
      </div>
    </div>
  );
}

export function Stage4CreativeDirection({ form }: { form: WizardForm }) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const styles = watch("preferred_design_styles") ?? [];
  const emotions = watch("desired_visitor_emotions") ?? [];
  const noColourPref = watch("no_colour_preference");
  const brandStatus = watch("brand_identity_status");
  const references = watch("reference_websites") ?? [];

  function addReference() {
    if (references.length >= 3) return;
    setValue("reference_websites", [...references, { url: "", notes: "" }], {
      shouldValidate: false,
    });
  }

  function removeReference(index: number) {
    setValue(
      "reference_websites",
      references.filter((_, i) => i !== index),
      { shouldValidate: true }
    );
  }

  return (
    <div className="space-y-6">
      <QuestionBlock
        label={`Preferred design styles (${styles.length} / 3 max)`}
        hint="Choose up to three visual directions that best align with your studio's aesthetic."
        required
        error={errors.preferred_design_styles?.message}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {DESIGN_STYLE_OPTIONS.map((opt) => {
            const isSelected = styles.includes(opt.id);
            const atLimit = styles.length >= 3;
            return (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                description={opt.description}
                selected={isSelected}
                disabled={atLimit && !isSelected}
                onClick={() =>
                  setValue(
                    "preferred_design_styles",
                    toggleArrayItem(styles, opt.id, 3),
                    { shouldValidate: true }
                  )
                }
              />
            );
          })}
        </div>
      </QuestionBlock>

      <QuestionBlock
        label="How should visitors feel when exploring your site?"
        required
        error={errors.desired_visitor_emotions?.message}
      >
        <div className="flex flex-wrap gap-2.5">
          {DESIRED_EMOTION_OPTIONS.map((opt) => (
            <ChoiceChip
              key={opt.id}
              label={opt.label}
              selected={emotions.includes(opt.id)}
              onClick={() =>
                setValue(
                  "desired_visitor_emotions",
                  toggleArrayItem(emotions, opt.id),
                  { shouldValidate: true }
                )
              }
            />
          ))}
        </div>
      </QuestionBlock>

      <div className="space-y-3 rounded-xl border border-border bg-secondary/35 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">
            Colour direction
          </span>
          <ChoiceChip
            label="No preference — open to designer recommendation"
            selected={Boolean(noColourPref)}
            onClick={() => {
              const next = !noColourPref;
              setValue("no_colour_preference", next, { shouldValidate: true });
              if (next) {
                setValue("preferred_colours", "");
              }
            }}
          />
        </div>

        {!noColourPref ? (
          <QuestionBlock
            label="Preferred colours or material palette"
            htmlFor="preferred_colours"
            error={errors.preferred_colours?.message}
          >
            <Input
              id="preferred_colours"
              placeholder="e.g. Warm limestone, espresso charcoal, muted olive"
              className="h-11 bg-card"
              {...register("preferred_colours")}
            />
          </QuestionBlock>
        ) : null}

        <QuestionBlock
          label="Colours or visual clichés to avoid (optional)"
          htmlFor="colours_or_styles_to_avoid"
          error={errors.colours_or_styles_to_avoid?.message}
        >
          <Input
            id="colours_or_styles_to_avoid"
            placeholder="e.g. Neon accents, stark pure-black dark mode, stock icons"
            className="h-11 bg-card"
            {...register("colours_or_styles_to_avoid")}
          />
        </QuestionBlock>
      </div>

      <QuestionBlock
        label="Existing brand identity status"
        required
        error={errors.brand_identity_status?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {BRAND_IDENTITY_STATUS_OPTIONS.map((opt) => (
            <ChoiceCard
              key={opt.id}
              title={opt.label}
              description={opt.description}
              selected={brandStatus === opt.id}
              onClick={() =>
                setValue("brand_identity_status", opt.id, {
                  shouldValidate: true,
                })
              }
            />
          ))}
        </div>
      </QuestionBlock>

      {/* Dynamic Reference Websites (up to 3) */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-foreground">
              Reference websites (up to 3)
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Share websites you admire so we understand your taste. References inform original design direction rather than direct imitation.
            </p>
          </div>
          {references.length < 3 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addReference}
              className="gap-1.5"
            >
              <Plus className="size-3.5" />
              Add reference
            </Button>
          ) : null}
        </div>

        {references.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            No reference websites added yet (optional).
          </p>
        ) : (
          <div className="space-y-4 pt-1">
            {references.map((_, index) => {
              const refError = errors.reference_websites?.[index];
              return (
                <div
                  key={index}
                  className="rounded-lg border border-border bg-background/70 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Reference #{index + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => removeReference(index)}
                      className="text-muted-foreground hover:text-destructive gap-1"
                    >
                      <Trash2 className="size-3" />
                      Remove
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <Input
                      type="url"
                      placeholder="https://example-studio.com"
                      className="h-10 bg-card"
                      {...register(`reference_websites.${index}.url`)}
                    />
                    {refError?.url ? (
                      <p className="text-xs text-destructive">
                        {refError.url.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Textarea
                      rows={2}
                      placeholder="What stands out about this site? (e.g. pacing, project photography layout, typography)"
                      className="bg-card"
                      {...register(`reference_websites.${index}.notes`)}
                    />
                    {refError?.notes ? (
                      <p className="text-xs text-destructive">
                        {refError.notes.message}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <QuestionBlock
        label="Websites or design styles you dislike (optional)"
        htmlFor="disliked_websites_or_styles"
        error={errors.disliked_websites_or_styles?.message}
      >
        <Textarea
          id="disliked_websites_or_styles"
          rows={2}
          placeholder="Optional links or notes about aesthetics that feel wrong for your studio…"
          className="bg-card"
          {...register("disliked_websites_or_styles")}
        />
      </QuestionBlock>
    </div>
  );
}

export function Stage5Readiness({ form }: { form: WizardForm }) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <QuestionBlock
          label="Logo files availability"
          required
          error={errors.logo_availability?.message}
        >
          <div className="grid gap-2">
            {ASSET_READINESS_OPTIONS.map((opt) => (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                selected={watch("logo_availability") === opt.id}
                onClick={() =>
                  setValue("logo_availability", opt.id, {
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </QuestionBlock>

        <QuestionBlock
          label="Professional project photography"
          required
          error={errors.photography_availability?.message}
        >
          <div className="grid gap-2">
            {ASSET_READINESS_OPTIONS.map((opt) => (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                selected={watch("photography_availability") === opt.id}
                onClick={() =>
                  setValue("photography_availability", opt.id, {
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </QuestionBlock>

        <QuestionBlock
          label="Portfolio & project descriptions"
          required
          error={errors.portfolio_readiness?.message}
        >
          <div className="grid gap-2">
            {ASSET_READINESS_OPTIONS.map((opt) => (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                selected={watch("portfolio_readiness") === opt.id}
                onClick={() =>
                  setValue("portfolio_readiness", opt.id, {
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </QuestionBlock>

        <QuestionBlock
          label="Client testimonials"
          required
          error={errors.testimonial_availability?.message}
        >
          <div className="grid gap-2">
            {ASSET_READINESS_OPTIONS.map((opt) => (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                selected={watch("testimonial_availability") === opt.id}
                onClick={() =>
                  setValue("testimonial_availability", opt.id, {
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </QuestionBlock>
      </div>

      <QuestionBlock
        label="Written website copy readiness"
        required
        error={errors.written_content_readiness?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-3">
          {WRITTEN_CONTENT_OPTIONS.map((opt) => (
            <ChoiceCard
              key={opt.id}
              title={opt.label}
              selected={watch("written_content_readiness") === opt.id}
              onClick={() =>
                setValue("written_content_readiness", opt.id, {
                  shouldValidate: true,
                })
              }
            />
          ))}
        </div>
      </QuestionBlock>

      <QuestionBlock
        label="Who will provide content and approvals?"
        required
        error={errors.content_provider?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {CONTENT_PROVIDER_OPTIONS.map((opt) => (
            <ChoiceCard
              key={opt.id}
              title={opt.label}
              selected={watch("content_provider") === opt.id}
              onClick={() =>
                setValue("content_provider", opt.id, { shouldValidate: true })
              }
            />
          ))}
        </div>
      </QuestionBlock>

      <div className="grid gap-5 sm:grid-cols-2">
        <QuestionBlock
          label="Domain name ownership"
          required
          error={errors.domain_ownership?.message}
        >
          <div className="grid gap-2">
            {DOMAIN_OWNERSHIP_OPTIONS.map((opt) => (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                selected={watch("domain_ownership") === opt.id}
                onClick={() =>
                  setValue("domain_ownership", opt.id, {
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </QuestionBlock>

        <QuestionBlock
          label="Preferred website launch timeline"
          required
          error={errors.launch_timeline?.message}
        >
          <div className="grid gap-2">
            {LAUNCH_TIMELINE_OPTIONS.map((opt) => (
              <ChoiceCard
                key={opt.id}
                title={opt.label}
                selected={watch("launch_timeline") === opt.id}
                onClick={() =>
                  setValue("launch_timeline", opt.id, { shouldValidate: true })
                }
              />
            ))}
          </div>
        </QuestionBlock>
      </div>

      <QuestionBlock
        label="Links to brand assets, photography, or documents (optional)"
        htmlFor="brand_asset_links"
        hint="Paste shareable Google Drive, Dropbox, or Notion folder links. Please ensure viewing access is set to 'Anyone with the link can view' so our studio can open them."
        error={errors.brand_asset_links?.message}
      >
        <Textarea
          id="brand_asset_links"
          rows={3}
          placeholder="https://drive.google.com/drive/folders/..."
          className="bg-card"
          {...register("brand_asset_links")}
        />
      </QuestionBlock>

      <QuestionBlock
        label="Additional project notes or context (optional)"
        htmlFor="additional_information"
        error={errors.additional_information?.message}
      >
        <Textarea
          id="additional_information"
          rows={3}
          placeholder="Anything else we should keep in mind before our kickoff?"
          className="bg-card"
          {...register("additional_information")}
        />
      </QuestionBlock>
    </div>
  );
}

function ReviewGroup({
  title,
  stageIndex,
  onEdit,
  rows,
}: {
  title: string;
  stageIndex: number;
  onEdit: (step: number) => void;
  rows: { label: string; value: string }[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <h3 className="font-serif text-lg font-normal text-foreground">
          {title}
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onEdit(stageIndex)}
          className="gap-1.5 text-primary"
        >
          <Pencil className="size-3.5" />
          Edit
        </Button>
      </div>
      <dl className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 text-sm sm:grid-cols-[180px_1fr] sm:gap-3"
          >
            <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {row.label}
            </dt>
            <dd className="text-foreground whitespace-pre-wrap">
              {row.value || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Stage6Review({
  form,
  onJumpToStage,
}: {
  form: WizardForm;
  onJumpToStage: (stage: number) => void;
}) {
  const values = form.watch();
  const confirmed = Boolean(values.accuracy_confirmed);
  const error = form.formState.errors.accuracy_confirmed?.message;

  return (
    <div className="space-y-5">
      <ReviewGroup
        title="1. Your Studio"
        stageIndex={1}
        onEdit={onJumpToStage}
        rows={[
          { label: "Studio name", value: values.studio_name },
          { label: "Contact person", value: values.contact_name },
          { label: "Email", value: values.business_email },
          { label: "Phone / WhatsApp", value: values.preferred_phone },
          { label: "Location", value: values.studio_location },
          {
            label: "Category",
            value: getOptionLabel(values.business_category),
          },
          {
            label: "Website status",
            value: getOptionLabel(values.existing_website_status),
          },
          ...(values.existing_website_status !== "no_website"
            ? [
                {
                  label: "Current URL",
                  value: values.existing_website_url ?? "",
                },
              ]
            : []),
          { label: "Overview", value: values.business_description },
        ]}
      />

      <ReviewGroup
        title="2. Work & Audience"
        stageIndex={2}
        onEdit={onJumpToStage}
        rows={[
          {
            label: "Services",
            value: getOptionLabels(values.services).join(", "),
          },
          { label: "Ideal clients", value: values.ideal_clients },
          { label: "Typical projects", value: values.typical_project_types },
          { label: "Regions served", value: values.geographical_areas_served },
          { label: "Differentiator", value: values.studio_differentiator },
        ]}
      />

      <ReviewGroup
        title="3. Website Objectives"
        stageIndex={3}
        onEdit={onJumpToStage}
        rows={[
          { label: "Primary goal", value: getOptionLabel(values.primary_goal) },
          {
            label: "Secondary goals",
            value: getOptionLabels(values.secondary_goals).join(", "),
          },
          {
            label: "Visitor action",
            value: values.most_important_visitor_action,
          },
          {
            label: "Pages",
            value: getOptionLabels(values.required_pages).join(", "),
          },
          {
            label: "Functionality",
            value: getOptionLabels(values.required_functionality).join(", "),
          },
        ]}
      />

      <ReviewGroup
        title="4. Creative Direction"
        stageIndex={4}
        onEdit={onJumpToStage}
        rows={[
          {
            label: "Design styles",
            value: getOptionLabels(values.preferred_design_styles).join(", "),
          },
          {
            label: "Desired emotions",
            value: getOptionLabels(values.desired_visitor_emotions).join(", "),
          },
          {
            label: "Colour palette",
            value: values.no_colour_preference
              ? "No preference"
              : values.preferred_colours || "—",
          },
          {
            label: "Brand identity",
            value: getOptionLabel(values.brand_identity_status),
          },
          {
            label: "Reference sites",
            value:
              values.reference_websites.length > 0
                ? values.reference_websites
                    .map((r) => `${r.url} — ${r.notes}`)
                    .join("\n")
                : "None provided",
          },
        ]}
      />

      <ReviewGroup
        title="5. Content & Readiness"
        stageIndex={5}
        onEdit={onJumpToStage}
        rows={[
          {
            label: "Logo",
            value: getOptionLabel(values.logo_availability),
          },
          {
            label: "Photography",
            value: getOptionLabel(values.photography_availability),
          },
          {
            label: "Written copy",
            value: getOptionLabel(values.written_content_readiness),
          },
          {
            label: "Launch timeline",
            value: getOptionLabel(values.launch_timeline),
          },
          {
            label: "Asset links",
            value: values.brand_asset_links || "None provided",
          },
        ]}
      />

      <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-5 space-y-2">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) =>
              form.setValue(
                "accuracy_confirmed",
                e.target.checked as unknown as true,
                { shouldValidate: true }
              )
            }
            className="mt-1 size-4 rounded border-input accent-[#465440]"
          />
          <span className="text-sm leading-relaxed text-foreground">
            I confirm that the details provided above are accurate and may be used by the studio to plan and scope our website project.
          </span>
        </label>
        {error ? (
          <p role="alert" className="text-xs font-medium text-destructive pl-7">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
