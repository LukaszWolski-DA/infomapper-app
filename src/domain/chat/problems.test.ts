// S70-05 (slice 70, D-T9): which problem a refusal of the provider is, by its status, type and code.

import { describe, expect, it } from "vitest";
import { deniedProblem, passes, problemOf, type Refusal } from "./problems";
import { CHAT_TEXTS } from "./words";

const refusal = (r: Partial<Refusal>): Refusal => ({ status: 400, type: "invalid_request_error", code: null, message: "", wait: null, ...r });

describe("the provider's refusals", () => {
  it.each<[string, Partial<Refusal>, unknown]>([
    ["no credit", { status: 402, type: "billing_error" }, { kind: "resources" }],
    ["a spend limit of the account", { status: 429, type: "rate_limit_error", code: "enforced_spend_limit_reached" }, { kind: "resources" }],
    ["a limit the person set", { message: "You have reached your specified API usage limits. You will regain access on 2027-01-01." }, { kind: "resources" }],
    ["a limit of the workspace", { message: "You have reached your specified workspace API usage limits." }, { kind: "resources" }],
    ["a wrong key", { status: 401, type: "authentication_error", message: "invalid x-api-key" }, { kind: "key" }],
    ["no browsers", { status: 401, type: "authentication_error", message: "CORS requests are not allowed for this Organization because …" }, { kind: "no_browsers" }],
    ["an organization's key", { message: "This API key is not scoped to a workspace, so this request must include …" }, { kind: "organization_key" }],
    ["no retention", { message: "In order to access this model, your organization or workspace must have data retention enabled." }, { kind: "retention" }],
    ["a model not allowed", { status: 403, type: "permission_error" }, { kind: "not_allowed" }],
    ["a model not found", { status: 404, type: "not_found_error" }, { kind: "not_allowed" }],
    ["too large", { status: 413, type: "request_too_large" }, { kind: "no_room" }],
    ["too many, with a wait", { status: 429, type: "rate_limit_error", wait: 12.2 }, { kind: "too_many", seconds: 13 }],
    ["too many", { status: 429, type: "rate_limit_error" }, { kind: "too_many" }],
    ["overloaded", { status: 529, type: "overloaded_error" }, { kind: "overloaded" }],
    ["overloaded inside an answer", { status: null, type: "overloaded_error" }, { kind: "overloaded" }],
    ["anything else", { message: "messages.0: too odd" }, { kind: "other", says: "messages.0: too odd" }],
    ["an error without words", { status: 500, type: "api_error" }, { kind: "other", says: "error 500" }],
  ])("%s", (_, r, problem) => expect(problemOf(refusal(r))).toEqual(problem));

  it("asks once more by itself only for the provider's passing trouble", () => {
    expect([529, 500, 504].every((status) => passes(refusal({ status, type: null })))).toBe(true);
    expect([400, 401, 402, 429].some((status) => passes(refusal({ status })))).toBe(false);
  });

  it("a refused read says what InfoMapper knows, and every problem has its words", () => {
    expect((["signed_out", "other_person", "locked", "off", "missing", "failed", "foreign", "invalid"] as const).map((d) => deniedProblem(d).kind)).toEqual(["signed_out", "other_person", "locked", "off", "not_read", "not_read", "not_read", "not_read"]);
    for (const [kind, [title, text]] of Object.entries(CHAT_TEXTS.problems)) expect([title, text].every((t) => t.length > 10), kind).toBe(true);
  });
});
