// Slice 69 (D-T1): the proxy puts the Content Security Policy on a page's answer and on the request Next.js renders from,
// with a new nonce each time; a resource and the agents' endpoint get none, and a caller's own policy never gets through.

import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { DEV_SESSION_COOKIE } from "@/app/_lib/dev-session";
import { proxy } from "@/proxy";

const ask = (path: string, headers: Record<string, string> = {}) => proxy(new NextRequest(`http://localhost:3000${path}`, { headers: { cookie: `${DEV_SESSION_COOKIE}=x`, ...headers } }));
const POLICY = "content-security-policy";
const forNext = `x-middleware-request-${POLICY}`;

describe("the policy in the proxy", () => {
  it("is the same on the answer and on the request, new each time, on every page", async () => {
    const seen = new Set<string>();
    for (const path of ["/", "/sign-in", "/invite/abc", "/reset/abc", "/catalog", "/catalog/window", "/w/a/p/b/c/d", "/w/a/d/b/view", "/no/such/page", "/favicon.icon"]) {
      const answer = await ask(path, { [POLICY]: "script-src 'nonce-mine'" });
      const policy = answer.headers.get(POLICY)!;
      expect(policy, path).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/]{22}==' 'strict-dynamic';/);
      expect(answer.headers.get(forNext), path).toBe(policy);
      seen.add(policy);
    }
    expect(seen.size).toBe(10);
  });

  it("is on the way to the sign-in page too", async () => {
    const answer = await proxy(new NextRequest("http://localhost:3000/w/a"));
    expect(answer.headers.get("location")).toBe("http://localhost:3000/sign-in");
    expect(answer.headers.get(POLICY)).toContain("frame-ancestors 'none'");
  });

  it("is on no resource and not on the agents' endpoint", async () => {
    for (const path of ["/w/a/thumbnail/b", "/catalog/export", "/help/figure/t_x", "/w/a/model-export", "/mcp"]) {
      const answer = await ask(path, path === "/mcp" ? {} : { [POLICY]: "script-src 'nonce-mine'" });
      expect([answer.headers.get(POLICY), answer.headers.get(forNext)], path).toEqual([null, null]);
    }
  });
});
