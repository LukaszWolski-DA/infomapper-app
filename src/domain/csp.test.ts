import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./csp";

describe("the Content Security Policy (slice 69, D-T1)", () => {
  it("is this text: a change of it is a decision", () => {
    expect(contentSecurityPolicy({ nonce: "abc" })).toBe(
      "default-src 'self'; script-src 'self' 'nonce-abc'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; " +
        "font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
  });

  it("adds eval and the web socket of its own host on the development server only", () => {
    const dev = contentSecurityPolicy({ nonce: "abc", development: { host: "localhost:3000" } });
    expect(dev).toContain("'nonce-abc' 'unsafe-eval';");
    expect(dev).toContain("connect-src 'self' ws://localhost:3000;");
  });

  it("lets a page reach the provider, and nothing else more, only when it is asked for", () => {
    const [page, chat] = [contentSecurityPolicy({ nonce: "abc" }), contentSecurityPolicy({ nonce: "abc", provider: "anthropic" })];
    expect(chat).toContain("connect-src 'self' https://api.anthropic.com;");
    expect(chat.replace(" https://api.anthropic.com", "")).toBe(page);
    expect(contentSecurityPolicy({ nonce: "abc", provider: "anthropic", development: { host: "localhost:3000" } })).toContain("connect-src 'self' ws://localhost:3000 https://api.anthropic.com;");
  });

  it("never writes a host header that is no host into the policy", () => {
    for (const host of [null, "a; script-src *", "x y", "*"]) expect(contentSecurityPolicy({ nonce: "abc", development: { host } })).toContain("connect-src 'self';");
  });
});
