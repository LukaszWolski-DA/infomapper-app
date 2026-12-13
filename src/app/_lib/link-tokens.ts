import "server-only";
// The links of invitations and password resets (slice 33, PT2, Q5): 32 random bytes as base64url (43 characters) in the
// link; only their SHA-256 goes to the domain and the database. The token is in the action's answer once, never in a
// log, a change event or a stored row. The link's address is `sentLinkOrigin()` (link-origin.ts: a preview's branch address,
// else the request's own).

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { linkOrigin } from "./link-origin";

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

/** The SHA-256 (hex) of a link's token, or null when the text cannot be one (an altered or cut link). */
export function hashOfToken(token: unknown): string | null {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** A new token and its hash. */
export function newLinkToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashOfToken(token)! };
}

/** The origin of a link a person sends to someone else (fix/links-branch-address). */
export async function sentLinkOrigin(): Promise<string> {
  const h = await headers();
  return linkOrigin({
    vercelEnv: process.env.VERCEL_ENV,
    branchUrl: process.env.VERCEL_BRANCH_URL,
    forwardedHost: h.get("x-forwarded-host"),
    host: h.get("host"),
    forwardedProto: h.get("x-forwarded-proto"),
  });
}

/** The link to send: `/invite/{token}` or `/reset/{token}`. */
export async function linkFor(kind: "invite" | "reset", token: string): Promise<string> {
  return `${await sentLinkOrigin()}/${kind}/${token}`;
}
