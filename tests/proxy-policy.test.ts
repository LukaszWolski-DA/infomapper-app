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
      expect(policy, path).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/]{22}==';/);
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

  it("lets only the chat's page reach the provider (slice 70)", async () => {
    const reach = async (path: string) => /connect-src ([^;]*);/.exec((await ask(path)).headers.get(POLICY)!)![1];
    expect(await reach("/w/a/ask")).toBe("'self' https://api.anthropic.com");
    for (const path of ["/", "/sign-in", "/w/a", "/w/a/p/b", "/w/a/p/b/c/ask", "/w/a/ask/b", "/w/ask", "/ask", "/w/a/d/ask", "/catalog/window"]) expect(await reach(path), path).toBe("'self'");
  });

  it("gives the chat's page without a session too, and refuses its tool calls with 401, never the sign-in page", async () => {
    const bare = (path: string, method = "GET") => proxy(new NextRequest(`http://localhost:3000${path}`, { method }));
    const page = await bare("/w/a/ask");
    expect([page.status, page.headers.get("location"), page.headers.get("x-middleware-next")]).toEqual([200, null, "1"]);
    const call = await bare("/w/a/agent-tool", "POST");
    expect([call.status, call.headers.get("location"), call.headers.get(POLICY), await call.json()]).toEqual([401, null, null, { denied: "signed_out" }]);
    // the chat's window is never the last page of a workspace
    const ws = "/w/01a1d000-0000-7000-8000-000000000001";
    expect((await ask(`${ws}/ask`)).headers.get("set-cookie")).toBeNull();
    expect((await ask(ws)).headers.get("set-cookie")).not.toBeNull();
  });

  it("is on no resource and not on the agents' endpoint", async () => {
    for (const path of ["/w/a/thumbnail/b", "/catalog/export", "/help/figure/t_x", "/w/a/model-export", "/w/a/agent-tool", "/mcp"]) {
      const answer = await ask(path, path === "/mcp" ? {} : { [POLICY]: "script-src 'nonce-mine'" });
      expect([answer.headers.get(POLICY), answer.headers.get(forNext)], path).toEqual([null, null]);
    }
  });
});
