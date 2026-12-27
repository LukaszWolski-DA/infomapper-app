// Which problem a provider's refusal is (slice 70, D-T9; slice 69's Q2 and slice 70's Q4): told apart by status, type and
// code. A message's beginning is read in the documented cases only that nothing else tells apart; when the provider changes
// one, the person sees the provider's own words («other»). And which problem a refused read of the model is. Pure.

import type { Problem } from "./provider";
import type { ToolDenial } from "./tool-call";

export interface Refusal {
  /** Null: an error inside an answer that had already begun. */
  readonly status: number | null;
  readonly type: string | null;
  readonly code: string | null;
  readonly message: string;
  /** What the provider asks to wait, in seconds. */
  readonly wait: number | null;
}

const NO_BROWSERS = "CORS requests are not allowed for this Organization";
const OWN_LIMIT = /^You have reached your specified (?:workspace )?API usage limits/;
const ORGANIZATION_KEY = "This API key is not scoped to a workspace";
const NO_RETENTION = "In order to access this model, your organization or workspace must have data retention enabled";
const SAYS_MAX = 500;

export function problemOf({ status, type, code, message, wait }: Refusal): Problem {
  const says = message.trim();
  if (status === 402 || type === "billing_error" || code === "enforced_spend_limit_reached") return { kind: "resources" };
  if (status === 401 || type === "authentication_error") return { kind: says.startsWith(NO_BROWSERS) ? "no_browsers" : "key" };
  if (status === 429 || type === "rate_limit_error") return wait !== null && wait > 0 ? { kind: "too_many", seconds: Math.ceil(wait) } : { kind: "too_many" };
  if (status === 529 || type === "overloaded_error") return { kind: "overloaded" };
  if (status === 400) {
    if (OWN_LIMIT.test(says)) return { kind: "resources" };
    if (says.startsWith(ORGANIZATION_KEY)) return { kind: "organization_key" };
    if (says.startsWith(NO_RETENTION)) return { kind: "retention" };
  }
  if (status === 403 || status === 404) return { kind: "not_allowed" };
  if (status === 413) return { kind: "no_room" };
  return { kind: "other", says: says.slice(0, SAYS_MAX) || (status === null ? "an error" : `error ${status}`) };
}

/** Whether asking the same once more may help at once: the provider's own passing trouble. */
export const passes = ({ status, type }: Refusal): boolean => status === 529 || type === "overloaded_error" || (status !== null && status >= 500);

export function deniedProblem(denied: ToolDenial): Problem {
  return { kind: denied === "signed_out" || denied === "other_person" || denied === "locked" || denied === "off" ? denied : "not_read" };
}
