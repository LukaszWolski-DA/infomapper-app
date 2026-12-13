// The address of a link a person sends to someone else (an invitation, a password reset, the organization's sign-in
// link; fix/links-branch-address). On a Vercel preview it is the branch's stable address (`VERCEL_BRANCH_URL`, set by
// Vercel itself, https), whatever deployment address the person came in through: a shareable link or the protection
// reaches the branch's address, not a single deployment's. Elsewhere (the laptop, dev:pg, a preview without the
// variable) it stays the request's own address, as before. Redirects never use it: they stay relative.

/** What the rule reads: Vercel's own variables and the request's headers. */
export type LinkOriginInput = {
  vercelEnv?: string | undefined;
  branchUrl?: string | undefined;
  forwardedHost?: string | null;
  host?: string | null;
  forwardedProto?: string | null;
};

/** A bare host name, with an optional port: no scheme, path, user or anything else a link must not carry. */
const HOST_RE = /^[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?(?::\d{1,5})?$/;

/** The origin (`https://host`, no trailing slash) of a link sent to someone else. */
export function linkOrigin(input: LinkOriginInput): string {
  const branch = input.branchUrl?.trim();
  if (input.vercelEnv === "preview" && branch && HOST_RE.test(branch)) return `https://${branch}`;
  const host = input.forwardedHost ?? input.host ?? "localhost:3000";
  const proto = input.forwardedProto ?? (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
