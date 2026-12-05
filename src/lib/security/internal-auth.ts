import { createHash, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env";

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Verifies an Authorization: Bearer <secret> header in constant time.
 * Hashing both sides with SHA-256 ensures fixed-length buffer comparison.
 */
export function verifyBearerSecret(
  authorizationHeader: string | null,
  expectedSecret: string
): boolean {
  if (!authorizationHeader || !expectedSecret) {
    return false;
  }

  const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return false;
  }

  const providedToken = match[1]?.trim();
  if (!providedToken) {
    return false;
  }

  const providedHash = sha256Buffer(providedToken);
  const expectedHash = sha256Buffer(expectedSecret);

  return timingSafeEqual(providedHash, expectedHash);
}

/**
 * Authorizes internal Google Workspace worker requests against GOOGLE_SHEETS_SYNC_SECRET.
 */
export function isAuthorizedInternalRequest(request: Request): boolean {
  const { GOOGLE_SHEETS_SYNC_SECRET } = getServerEnv();
  return verifyBearerSecret(
    request.headers.get("authorization"),
    GOOGLE_SHEETS_SYNC_SECRET
  );
}
