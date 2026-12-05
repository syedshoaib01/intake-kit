import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { submitPublicIntake } from "@/features/questionnaire/server/intake-service";

const MAX_BODY_BYTES = 128 * 1024; // 128 KB

const PUBLIC_SECURITY_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = getClientIp(request);

  const rate = checkRateLimit(`public-submit:${ip}:${token.slice(0, 12)}`, {
    limit: 12,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message:
            "Too many submission attempts. Your answers remain saved in your browser—please wait briefly and try again.",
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

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      {
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Submission payload exceeds maximum allowed size.",
        },
      },
      { status: 413, headers: PUBLIC_SECURITY_HEADERS }
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_BODY",
          message: "Could not read request payload.",
        },
      },
      { status: 400, headers: PUBLIC_SECURITY_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      {
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Submission payload exceeds maximum allowed size.",
        },
      },
      { status: 413, headers: PUBLIC_SECURITY_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "Malformed JSON payload.",
        },
      },
      { status: 400, headers: PUBLIC_SECURITY_HEADERS }
    );
  }

  const outcome = await submitPublicIntake(token, body);
  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: {
          code: outcome.code,
          message: outcome.message,
          issues: outcome.issues,
        },
      },
      { status: outcome.statusCode, headers: PUBLIC_SECURITY_HEADERS }
    );
  }

  return NextResponse.json(
    { submission: outcome.submission },
    { status: outcome.statusCode, headers: PUBLIC_SECURITY_HEADERS }
  );
}
