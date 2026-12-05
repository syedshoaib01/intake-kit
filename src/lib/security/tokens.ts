import { createHash, randomBytes } from "node:crypto";

/**
 * Generates a URL-safe cryptographic invitation token with 256 bits of entropy.
 * Raw tokens are returned once at invitation creation and never stored in PostgreSQL.
 */
export function generateInvitationToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Computes the lowercase 64-character SHA-256 hex digest of an invitation token.
 */
export function hashInvitationToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

/**
 * Performs lightweight structural validation before hashing and querying the database.
 */
export function isPlausibleInvitationToken(rawToken: string): boolean {
  return /^[A-Za-z0-9_-]{32,128}$/.test(rawToken);
}
