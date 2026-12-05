"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldPath } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  QUESTIONNAIRE_STAGES,
  QUESTIONNAIRE_VERSION,
} from "../definitions/website-discovery-v1";
import {
  getDefaultDiscoveryAnswers,
  stage1Schema,
  stage2Schema,
  stage3Schema,
  stage4Schema,
  stage5Schema,
  stage6Schema,
  websiteDiscoveryV1Schema,
  type WebsiteDiscoveryV1Answers,
} from "../schemas/website-discovery-v1";
import {
  buildDraftStorageKey,
  readValidDraft,
  useDraftPersistence,
  useIsClientHydrated,
  type StoredQuestionnaireDraft,
} from "../hooks/use-questionnaire-draft";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Stage1Studio,
  Stage2Work,
  Stage3Objectives,
  Stage4CreativeDirection,
  Stage5Readiness,
  Stage6Review,
} from "./stage-forms";

interface InvitationContext {
  projectName: string;
  clientBusinessName: string;
  clientContactName: string;
  businessCategoryHint: string;
}

const STAGE_SCHEMAS = [
  null,
  stage1Schema,
  stage2Schema,
  stage3Schema,
  stage4Schema,
  stage5Schema,
  stage6Schema,
] as const;

export function DiscoveryWizard({
  token,
  invitation,
}: {
  token: string;
  invitation: InvitationContext;
}) {
  const isHydrated = useIsClientHydrated();
  const storageKey = buildDraftStorageKey(token.slice(0, 16));

  if (!isHydrated) {
    return (
      <div className="mx-auto w-full max-w-2xl py-6 sm:py-14">
        <div className="h-80 animate-pulse rounded-2xl border border-border bg-card/70" />
      </div>
    );
  }

  const restoredDraft = readValidDraft(storageKey);

  return (
    <DiscoveryWizardInner
      key={restoredDraft ? `restored-${restoredDraft.idempotencyKey}` : "fresh"}
      token={token}
      storageKey={storageKey}
      invitation={invitation}
      restoredDraft={restoredDraft}
    />
  );
}

function DiscoveryWizardInner({
  token,
  storageKey,
  invitation,
  restoredDraft,
}: {
  token: string;
  storageKey: string;
  invitation: InvitationContext;
  restoredDraft: StoredQuestionnaireDraft | null;
}) {
  const defaultAnswers = getDefaultDiscoveryAnswers({
    studioName: invitation.clientBusinessName,
    contactName: invitation.clientContactName,
    businessCategory: invitation.businessCategoryHint,
  });

  const initialAnswers: WebsiteDiscoveryV1Answers = restoredDraft
    ? { ...defaultAnswers, ...restoredDraft.answers }
    : defaultAnswers;

  const { idempotencyKey, lastSavedAt, saveDraft, clearDraft } =
    useDraftPersistence(
      storageKey,
      restoredDraft?.idempotencyKey,
      restoredDraft?.updatedAt ?? null
    );

  const [step, setStep] = useState<number>(
    restoredDraft ? Math.min(Math.max(restoredDraft.step, 0), 6) : 0
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    reference: string;
    submittedAt: string;
  } | null>(null);

  const form = useForm<WebsiteDiscoveryV1Answers>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(websiteDiscoveryV1Schema as any) as any,
    defaultValues: initialAnswers,
    mode: "onBlur",
  });

  // Autosave whenever answers or step change (while not submitted)
  useEffect(() => {
    if (step === 7) return;
    // eslint-disable-next-line react-hooks/incompatible-library
    const subscription = form.watch((values) => {
      saveDraft(step, values as WebsiteDiscoveryV1Answers);
    });
    return () => subscription.unsubscribe();
  }, [form, saveDraft, step]);

  function validateCurrentStage(): boolean {
    const schema = STAGE_SCHEMAS[step];
    if (!schema) return true;
    const values = form.getValues();
    const parsed = schema.safeParse(values);
    form.clearErrors();

    if (parsed.success) {
      return true;
    }

    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".") as FieldPath<WebsiteDiscoveryV1Answers>;
      if (path) {
        form.setError(path, { type: "manual", message: issue.message });
      }
    }
    return false;
  }

  function goToStep(nextStep: number) {
    setStep(nextStep);
    saveDraft(nextStep, form.getValues());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNext() {
    setSubmitError(null);
    if (!validateCurrentStage()) {
      return;
    }
    goToStep(Math.min(step + 1, 6));
  }

  function handleBack() {
    setSubmitError(null);
    goToStep(Math.max(step - 1, 0));
  }

  function handleClearDraft() {
    clearDraft();
    form.reset(defaultAnswers);
    setSubmitError(null);
    setStep(0);
  }

  async function handleFinalSubmit() {
    setSubmitError(null);
    if (!validateCurrentStage()) {
      return;
    }

    const fullValues = form.getValues();
    const fullCheck = websiteDiscoveryV1Schema.safeParse(fullValues);
    if (!fullCheck.success) {
      const firstIssue = fullCheck.error.issues[0];
      setSubmitError(
        firstIssue?.message ??
          "Some required details are missing. Review earlier stages and retry."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/public/intakes/${encodeURIComponent(token)}/submissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionnaireVersion: QUESTIONNAIRE_VERSION,
            idempotencyKey,
            answers: fullCheck.data,
          }),
        }
      );

      const payload = (await response.json()) as {
        submission?: {
          submissionReference: string;
          submittedAt: string;
        };
        error?: { message?: string };
      };

      if (!response.ok || !payload.submission) {
        setSubmitError(
          payload.error?.message ??
            "We could not send your discovery brief right now. Your answers remain saved—please retry."
        );
        return;
      }

      clearDraft();
      setConfirmation({
        reference: payload.submission.submissionReference,
        submittedAt: payload.submission.submittedAt,
      });
      setStep(7);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError(
        "Connection error while submitting. Your answers are preserved locally—please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const currentStage = QUESTIONNAIRE_STAGES.find((s) => s.index === step);
  const progressPercent =
    step >= 1 && step <= 6 ? Math.round((step / 6) * 100) : 0;

  if (step === 7 && confirmation) {
    return (
      <div className="mx-auto w-full max-w-2xl py-8 sm:py-16">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-10 shadow-xs space-y-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#3C6E47]/12 text-[#3C6E47]">
            <CheckCircle2 className="size-7" />
          </div>
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
              Discovery Complete
            </p>
            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              Thank you. We&apos;ve got everything we need to get started.
            </h1>
            <p className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Your responses have been successfully submitted. We&apos;ll review your requirements and get back to you with the next steps.
            </p>
          </div>

          <div className="mx-auto max-w-xs rounded-xl border border-border bg-secondary/50 px-5 py-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Submission Reference
            </p>
            <p className="mt-1 font-mono text-lg font-medium text-foreground">
              {confirmation.reference}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (step === 0) {
    return (
      <div className="mx-auto w-full max-w-2xl py-6 sm:py-14">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-10 shadow-xs space-y-7">
          <div className="space-y-3 border-b border-border pb-6">
            {invitation.clientBusinessName ? (
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
                Prepared for {invitation.clientBusinessName} ·{" "}
                {invitation.projectName}
              </p>
            ) : (
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-terracotta">
                Website Discovery Session
              </p>
            )}
            <h1 className="font-serif text-3xl font-normal leading-[1.15] tracking-tight text-foreground sm:text-4xl">
              Let&apos;s build something that represents your work.
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Before we begin designing your website, we&apos;d love to understand your studio, your work, and what you envision for your online presence.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl bg-secondary/45 p-4">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  5–8 minutes
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Six short stages covering your practice, goals, visual mood, and assets.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-secondary/45 p-4">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  Private &amp; saved locally
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Progress autosaves in this browser only (not across devices). Avoid using public computers for private details.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Button
              type="button"
              size="lg"
              onClick={() => goToStep(1)}
              className="h-11 gap-2 rounded-lg px-6"
            >
              Start discovery
              <ArrowRight className="size-4" />
            </Button>

            {restoredDraft ? (
              <span className="text-xs text-muted-foreground">
                Saved draft detected in this browser.
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-12">
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            Stage {step} of 6 — {currentStage?.shortTitle}
          </span>
          <div className="flex items-center gap-3 text-muted-foreground">
            {lastSavedAt ? <span>Saved in this browser</span> : null}
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-destructive"
                  >
                    <RotateCcw className="size-3" />
                    Clear draft
                  </button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear saved draft?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes your unfinished discovery responses from this browser and resets the questionnaire to the welcome screen.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep draft</AlertDialogCancel>
                  <AlertDialogAction onClick={handleClearDraft}>
                    Clear draft
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Questionnaire completion progress"
          className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="hidden grid-cols-6 gap-1.5 pt-1 sm:grid">
          {QUESTIONNAIRE_STAGES.map((stage) => {
            const isCurrent = stage.index === step;
            const isCompleted = stage.index < step;
            return (
              <button
                key={stage.id}
                type="button"
                disabled={stage.index > step}
                onClick={() => stage.index <= step && goToStep(stage.index)}
                className={`truncate rounded-md px-2 py-1 text-left text-[11px] transition-colors ${
                  isCurrent
                    ? "bg-primary/10 font-semibold text-primary"
                    : isCompleted
                      ? "text-foreground hover:bg-secondary"
                      : "text-muted-foreground/60 cursor-default"
                }`}
              >
                {stage.index}. {stage.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1.5 border-b border-border pb-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-terracotta">
            Stage {step} of 6
          </p>
          <h1 className="font-serif text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
            {currentStage?.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {currentStage?.subtitle}
          </p>
        </div>

        {step === 1 ? <Stage1Studio form={form} /> : null}
        {step === 2 ? <Stage2Work form={form} /> : null}
        {step === 3 ? <Stage3Objectives form={form} /> : null}
        {step === 4 ? <Stage4CreativeDirection form={form} /> : null}
        {step === 5 ? <Stage5Readiness form={form} /> : null}
        {step === 6 ? (
          <Stage6Review form={form} onJumpToStage={(s) => goToStep(s)} />
        ) : null}

        {submitError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive"
          >
            {submitError}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={submitting}
            className="h-11 gap-2 sm:w-auto"
          >
            <ArrowLeft className="size-4" />
            Back
          </Button>

          {step < 6 ? (
            <Button
              type="button"
              onClick={handleNext}
              className="h-11 gap-2 px-6 sm:w-auto"
            >
              Continue
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleFinalSubmit}
              disabled={submitting}
              className="h-11 gap-2 px-6 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting brief…
                </>
              ) : (
                <>
                  Submit discovery brief
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Draft responses are saved locally in this browser only and expire after 7 days. Do not use shared or public computers for confidential information.
      </p>
    </div>
  );
}
