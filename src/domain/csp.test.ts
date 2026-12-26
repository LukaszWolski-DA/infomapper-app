import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./csp";

describe("the Content Security Policy (slice 69, D-T1)", () => {
  it("is this text: a change of it is a decision", () => {
    expect(contentSecurityPolicy({ nonce: "abc" })).toBe(
      "default-src 'self'; script-src 'self' 'nonce-abc' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; " +
        "font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
  });

  it("adds eval and the web socket of its own host on the development server only", () => {
    const dev = contentSecurityPolicy({ nonce: "abc", development: { host: "localhost:3000" } });
    expect(dev).toContain("'strict-dynamic' 'unsafe-eval';");
    expect(dev).toContain("connect-src 'self' ws://localhost:3000;");
  });

  it("never writes a host header that is no host into the policy", () => {
    for (const host of [null, "a; script-src *", "x y", "*"]) expect(contentSecurityPolicy({ nonce: "abc", development: { host } })).toContain("connect-src 'self';");
  });
});
