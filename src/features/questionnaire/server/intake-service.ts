import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  hashInvitationToken,
  isPlausibleInvitationToken,
} from "@/lib/security/tokens";
import { publicSubmissionRequestSchema } from "@/features/questionnaire/schemas/website-discovery-v1";
import { buildSubmissionOutboxPayload } from "@/integrations/google-workspace/payload";
import type { Json } from "@/types/database";

export type InvitationAvailability =
  | {
      available: true;
      invitation: {
        status: "active";
        expiresAt: string;
        projectName: string;
        clientBusinessName: string;
        clientContactName: string;
        businessCategoryHint: string;
        questionnaire: {
          slug: string;
          versionNumber: number;
          title: string;
        };
      };
    }
  | {
      available: false;
      reason: "not_found" | "expired" | "revoked" | "already_submitted";
    };

export type PublicSubmissionOutcome =
  | {
      ok: true;
      statusCode: 200 | 201;
      submission: {
        id: string;
        submissionReference: string;
        submittedAt: string;
        idempotentReplay: boolean;
      };
    }
  | {
      ok: false;
      statusCode: 400 | 404 | 409 | 410 | 500;
      code: string;
      message: string;
      issues?: unknown[];
    };

/**
 * Resolves a public invitation token server-side without exposing token hashes or workspace IDs.
 */
export async function resolveInvitationByToken(
  rawToken: string
): Promise<InvitationAvailability> {
  if (!isPlausibleInvitationToken(rawToken)) {
    return { available: false, reason: "not_found" };
  }

  const tokenHash = hashInvitationToken(rawToken);
  const admin = createAdminSupabaseClient();

  const { data: link, error } = await admin
    .from("intake_links")
    .select(
      "status, expires_at, revoked_at, submission_count, max_submissions, projects(name, clients(business_name, contact_name, business_category)), questionnaire_versions(version_number, questionnaire_templates(name, slug))"
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !link) {
    return { available: false, reason: "not_found" };
  }

  if (link.status === "revoked" || link.revoked_at !== null) {
    return { available: false, reason: "revoked" };
  }

  if (
    link.status === "exhausted" ||
    link.submission_count >= link.max_submissions
  ) {
    return { available: false, reason: "already_submitted" };
  }

  if (
    link.status === "expired" ||
    new Date(link.expires_at).getTime() <= Date.now()
  ) {
    return { available: false, reason: "expired" };
  }

  const project = Array.isArray(link.projects)
    ? link.projects[0]
    : link.projects;
  const client = project
    ? Array.isArray(project.clients)
      ? project.clients[0]
      : project.clients
    : null;
  const qv = Array.isArray(link.questionnaire_versions)
    ? link.questionnaire_versions[0]
    : link.questionnaire_versions;
  const template = qv
    ? Array.isArray(qv.questionnaire_templates)
      ? qv.questionnaire_templates[0]
      : qv.questionnaire_templates
    : null;

  return {
    available: true,
    invitation: {
      status: "active",
      expiresAt: link.expires_at,
      projectName: project?.name ?? "Website Discovery",
      clientBusinessName: client?.business_name ?? "",
      clientContactName: client?.contact_name ?? "",
      businessCategoryHint: client?.business_category ?? "",
      questionnaire: {
        slug: template?.slug ?? "website-discovery-v1",
        versionNumber: qv?.version_number ?? 1,
        title: template?.name ?? "Website Discovery Questionnaire",
      },
    },
  };
}

/**
 * Validates and transactionally stores a public questionnaire submission + outbox job.
 */
export async function submitPublicIntake(
  rawToken: string,
  payload: unknown
): Promise<PublicSubmissionOutcome> {
  if (!isPlausibleInvitationToken(rawToken)) {
    return {
      ok: false,
      statusCode: 404,
      code: "INVITATION_NOT_FOUND",
      message: "This invitation link is invalid or no longer available.",
    };
  }

  const parsed = publicSubmissionRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message:
        parsed.error.issues[0]?.message ??
        "Please review your answers for missing or invalid fields.",
      issues: parsed.error.issues,
    };
  }

  const tokenHash = hashInvitationToken(rawToken);
  const outboxPayload = buildSubmissionOutboxPayload(parsed.data.answers);
  const admin = createAdminSupabaseClient();

  const { data, error } = await admin.rpc("submit_intake_response", {
    p_token_hash: tokenHash,
    p_questionnaire_version: parsed.data.questionnaireVersion,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_answers: parsed.data.answers as unknown as Json,
    p_outbox_payload: outboxPayload as unknown as Json,
  });

  if (error) {
    return {
      ok: false,
      statusCode: 500,
      code: "SUBMISSION_STORAGE_FAILED",
      message:
        "We could not record your submission right now. Your responses are still saved locally—please retry.",
    };
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result) {
    return {
      ok: false,
      statusCode: 500,
      code: "SUBMISSION_EMPTY_RESULT",
      message:
        "We could not confirm your submission. Your responses remain saved locally—please retry.",
    };
  }

  if (result.error_code) {
    switch (result.error_code) {
      case "INVITATION_NOT_FOUND":
        return {
          ok: false,
          statusCode: 404,
          code: result.error_code,
          message: "This invitation link could not be found.",
        };
      case "INVITATION_EXPIRED":
        return {
          ok: false,
          statusCode: 410,
          code: result.error_code,
          message:
            "This discovery invitation has expired. Contact the studio for a fresh link.",
        };
      case "INVITATION_REVOKED":
        return {
          ok: false,
          statusCode: 410,
          code: result.error_code,
          message:
            "This discovery invitation has been revoked by the studio.",
        };
      case "INVITATION_ALREADY_SUBMITTED":
        return {
          ok: false,
          statusCode: 409,
          code: result.error_code,
          message:
            "A discovery submission has already been recorded for this invitation link.",
        };
      case "VERSION_MISMATCH":
        return {
          ok: false,
          statusCode: 400,
          code: result.error_code,
          message:
            "Questionnaire version mismatch. Please reload the page and retry.",
        };
      default:
        return {
          ok: false,
          statusCode: 400,
          code: result.error_code,
          message: "Unable to process this invitation.",
        };
    }
  }

  if (
    !result.submission_id ||
    !result.submission_reference ||
    !result.submitted_at
  ) {
    return {
      ok: false,
      statusCode: 500,
      code: "SUBMISSION_INCOMPLETE",
      message: "Unexpected response while saving your submission.",
    };
  }

  return {
    ok: true,
    statusCode: result.idempotent_replay ? 200 : 201,
    submission: {
      id: result.submission_id,
      submissionReference: result.submission_reference,
      submittedAt: result.submitted_at,
      idempotentReplay: Boolean(result.idempotent_replay),
    },
  };
}
