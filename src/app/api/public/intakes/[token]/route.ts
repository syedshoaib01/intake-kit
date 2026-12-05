import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { resolveInvitationByToken } from "@/features/questionnaire/server/intake-service";

const PUBLIC_SECURITY_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`public-lookup:${ip}`, {
    limit: 60,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Please wait a moment and try again.",
        },
      },
      {
        status: 429,
        headers: {
          ...PUBLIC_SECURITY_HEADERS,
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  const { token } = await context.params;
  const resolved = await resolveInvitationByToken(token);

  if (!resolved.available) {
    const status = resolved.reason === "not_found" ? 404 : 410;
    return NextResponse.json(
      {
        error: {
          code: resolved.reason.toUpperCase(),
          message:
            resolved.reason === "already_submitted"
              ? "This discovery link has already been completed."
              : resolved.reason === "expired"
                ? "This discovery link has expired."
                : resolved.reason === "revoked"
                  ? "This discovery link is no longer active."
                  : "Discovery invitation not found.",
        },
      },
      { status, headers: PUBLIC_SECURITY_HEADERS }
    );
  }

  return NextResponse.json(
    { invitation: resolved.invitation },
    { status: 200, headers: PUBLIC_SECURITY_HEADERS }
  );
}
