// The AI provider's stand-in (slice 70, D-T12): answered by Playwright in the browser, so nothing leaves the machine and the
// app has no switch for it. `stubProvider` gives whole answers in order; `streamInPage` one that comes in pieces and can hang,
// which a route cannot do.

import type { BrowserContext, Page } from "../base";
import { errorBody, streamOf, type StubAnswer } from "./sse";

export type { StubAnswer } from "./sse";
export interface StubError {
  readonly status: number;
  readonly type: string;
  readonly message?: string;
  readonly code?: string;
}
type Reply = StubAnswer | StubError | "no line";
export interface SentBody {
  readonly model: string;
  readonly tools: { name: string }[];
  readonly messages: { role: string; content: unknown[] }[];
}

export async function stubProvider(context: BrowserContext, ...replies: Reply[]) {
  const sent: SentBody[] = [];
  await context.route("https://api.anthropic.com/v1/messages*", async (route) => {
    const request = route.request();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": request.headers()["access-control-request-headers"] ?? "*", "access-control-allow-methods": "*" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    sent.push(request.postDataJSON() as SentBody);
    const reply = replies.shift();
    if (!reply) return route.fallback(); // the fixture stops it and says so
    if (reply === "no line") return route.abort("internetdisconnected");
    if ("status" in reply) return route.fulfill({ status: reply.status, headers: cors, contentType: "application/json", body: JSON.stringify(errorBody(reply.type, reply.message ?? "stub", reply.code)) });
    return route.fulfill({ status: 200, headers: cors, contentType: "text/event-stream", body: streamOf(reply, sent.length).join("") });
  });
  return { sent, answer: async (...more: Reply[]) => void replies.push(...more) };
}

/** Holds the page's next request to the provider until the answer is called. */
export async function holdNext(window: Page): Promise<() => void> {
  await window.evaluate(() => {
    const w = globalThis as unknown as { __release?: () => void };
    const real = globalThis.fetch;
    const held = new Promise<void>((r) => (w.__release = r));
    globalThis.fetch = async (...args) => {
      const url = args[0] instanceof Request ? args[0].url : String(args[0]);
      if (!url.startsWith("https://api.anthropic.com/")) return real(...args);
      globalThis.fetch = real;
      await held;
      return real(...args);
    };
  });
  return () => void window.evaluate(() => (globalThis as unknown as { __release: () => void }).__release());
}

/** The page's next request to the provider is answered in the page: this text arrives, then nothing until the window stops it, or the line breaks. */
export async function streamInPage(window: Page, text: string, then: "hangs" | "breaks" = "hangs"): Promise<void> {
  const events = streamOf({ blocks: [{ text }] }).slice(0, -3).join("");
  await window.evaluate(
    ([sent, ends]) => {
      const real = globalThis.fetch;
      globalThis.fetch = async (...args) => {
        const url = args[0] instanceof Request ? args[0].url : String(args[0]);
        if (!url.startsWith("https://api.anthropic.com/")) return real(...args);
        globalThis.fetch = real;
        const signal = args[1]?.signal;
        const body = new ReadableStream({
          start(stream) {
            stream.enqueue(new TextEncoder().encode(sent));
            if (ends === "breaks") setTimeout(() => stream.error(new TypeError("network error")), 50);
            signal?.addEventListener("abort", () => stream.error(new DOMException("stopped", "AbortError")));
          },
        });
        return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
      };
    },
    [events, then] as const,
  );
}
