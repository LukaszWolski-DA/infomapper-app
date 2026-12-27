// Slice 70, step 3 (S70-04, S70-05): the one file that speaks to Anthropic, over a `fetch` of the test's own: the request it
// sends, the answer it hands on, and each way it fails. No request leaves the machine; the key is a made-up text.

import { afterEach, describe, expect, it, vi } from "vitest";
import { anthropicProvider, requestOf } from "@/app/_chat/anthropic";
import { CHAT_AGENT } from "@/compose/agent-read";
import type { AskRequest, ChatMessage, ProviderEvent } from "@/domain/chat/provider";
import { errorBody, errorEvent, streamOf, type StubAnswer } from "../e2e/slice-70/sse";

const KEY = "sk-ant-made-up-for-the-tests-0000";
const asked: ChatMessage[] = [{ by: "person", texts: ["<subject>{}</subject>", "What?"] }];
const request = (change: Partial<AskRequest> = {}): AskRequest => ({ system: "S", tools: [{ name: "find_elements", description: "D", input: { type: "object", properties: {} } }], messages: asked, mayRead: true, signal: new AbortController().signal, ...change });
const stream = (text: string) => new Response(text, { status: 200, headers: { "content-type": "text/event-stream" } });
const answer = (a: StubAnswer) => () => stream(streamOf(a).join(""));
const refuses = (status: number, type: string, message = "m", headers: Record<string, string> = {}, code?: string) => () => new Response(JSON.stringify(errorBody(type, message, code)), { status, headers: { "content-type": "application/json", ...headers } });

function made(...replies: (() => Response | Promise<Response>)[]) {
  const sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
  const send = vi.fn(async (url: unknown, init?: RequestInit) => {
    sent.push({ url: String(url), headers: new Headers(init!.headers), body: JSON.parse(String(init!.body)) as Record<string, unknown> });
    return replies.shift()!();
  });
  const heard: ProviderEvent[] = [];
  const provider = anthropicProvider({ key: KEY, model: "claude-sonnet-5-6" }, send as unknown as typeof fetch);
  return { sent, heard, ask: (change?: Partial<AskRequest>) => provider.ask(request(change), (e) => heard.push(e)) };
}
afterEach(() => vi.useRealTimers());

describe("the request", () => {
  it("goes to Anthropic with the key in its header and nowhere else", async () => {
    const { sent, ask } = made(answer({ blocks: [{ text: "Hi." }] }));
    await ask();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe("https://api.anthropic.com/v1/messages");
    expect([...sent[0]!.headers].filter(([, v]) => v.includes(KEY))).toHaveLength(1);
    expect(sent[0]!.headers.get("anthropic-dangerous-direct-browser-access")).toBe("true");
    expect(JSON.stringify(sent[0]!.body)).not.toContain(KEY);
    expect(sent[0]!.body).toMatchObject({ model: "claude-sonnet-5-6", stream: true, thinking: { type: "adaptive" }, output_config: { effort: "medium" } });
    expect(sent[0]!.body).not.toHaveProperty("tool_choice");
  });

  it("marks the cache after the fixed part and on our last two messages; a provider's own answer goes back as it came", () => {
    const raw = [{ type: "thinking", thinking: "", signature: "s" }, { type: "tool_use", id: "t1", name: "find_elements", input: {} }];
    const results: ChatMessage = { by: "tools", results: [{ id: "t1", text: "{}", refused: false }, { id: "t2", text: "No.", refused: true }] };
    const messages: ChatMessage[] = [...asked, { by: "agent", raw }, results, { by: "agent", text: "Half" }, { by: "person", texts: ["a", "b"] }];
    const body = requestOf(request({ messages, mayRead: false }), "m");
    const cached = { cache_control: { type: "ephemeral" } };
    expect(body.system).toEqual([{ type: "text", text: "S", ...cached }]);
    expect(body.tool_choice).toEqual({ type: "none" });
    expect(body.messages[1]).toEqual({ role: "assistant", content: raw });
    expect(body.messages[2]!.content).toEqual([{ type: "tool_result", tool_use_id: "t1", content: "{}" }, { type: "tool_result", tool_use_id: "t2", content: "No.", is_error: true, ...cached }]);
    expect(body.messages[4]!.content).toEqual([{ type: "text", text: "a" }, { type: "text", text: "b", ...cached }]);
    expect(JSON.stringify(body).match(/cache_control/g)).toHaveLength(3);
  });

  it("names the seven tools without a workspace, and says that the core is there", () => {
    expect(CHAT_AGENT.tools.map((t) => t.name)).toEqual(["get_model_overview", "find_elements", "get_element", "get_lineage", "get_model_checks", "get_modeling_guide", "get_model_export"].sort((a, b) => CHAT_AGENT.tools.findIndex((t) => t.name === a) - CHAT_AGENT.tools.findIndex((t) => t.name === b)));
    const text = JSON.stringify(CHAT_AGENT.tools);
    expect(text).not.toMatch(/workspace_id|list_workspaces|200 kilobytes|before your first answer/);
    expect(text).toContain("about 60 kilobytes");
    expect(text).toContain("You have “core” already");
    for (const t of CHAT_AGENT.tools) expect(t.input, t.name).toMatchObject({ type: "object" });
    expect(CHAT_AGENT.tools.find((t) => t.name === "find_elements")!.input).toMatchObject({ required: ["query"] });
  });
});

describe("the answer", () => {
  it("comes in pieces with its tokens, then whole", async () => {
    const text = "It is a rental, and a rental has one bike and one customer.";
    const { heard, ask } = made(answer({ blocks: [{ thinking: true }, { text }], input: 100, cached: 900, output: 50 }));
    const { end, raw, calls } = await ask();
    expect(heard.flatMap((e) => (e.t === "text" ? e.text : [])).join("")).toBe(text);
    expect(heard.filter((e) => e.t === "text").length).toBeGreaterThan(1);
    expect(heard.findLast((e) => e.t === "usage")).toEqual({ t: "usage", usage: { read: 1000, repeated: 900, written: 50 } });
    expect([end, calls]).toEqual(["done", []]);
    // empty thinking and its signature kept: the next request is valid only so
    expect(raw).toMatchObject([{ type: "thinking", thinking: "", signature: "stub-signature-1-0" }, { type: "text", text }]);
  });

  it("says which tools it wants, and runs none of an answer cut off by its length", async () => {
    const blocks = [{ tool: "find_elements", input: { query: "bike" } }];
    expect(await made(answer({ blocks })).ask()).toMatchObject({ end: "tools", calls: [{ id: "toolu_stub_1_0", name: "find_elements", input: { query: "bike" } }] });
    expect(await made(answer({ blocks, stop: "max_tokens" })).ask()).toMatchObject({ end: "too_long", calls: [] });
    expect(await made(answer({ blocks: [], stop: "refusal" })).ask()).toMatchObject({ end: "declined" });
    expect(await made(answer({ blocks: [], stop: "model_context_window_exceeded" })).ask()).toMatchObject({ end: "no_room" });
  });
});

describe("a failure", () => {
  const problem = (p: unknown) => expect.objectContaining({ problem: p });

  it("is the problem its status, type and code say, at once", async () => {
    for (const [reply, p] of [
      [refuses(401, "authentication_error"), { kind: "key" }],
      [refuses(429, "rate_limit_error", "m", { "retry-after": "7" }), { kind: "too_many", seconds: 7 }],
      [refuses(429, "rate_limit_error", "m", {}, "enforced_spend_limit_reached"), { kind: "resources" }],
      [refuses(400, "invalid_request_error", "messages: odd"), { kind: "other", says: "messages: odd" }],
      [() => Promise.reject(new TypeError("Failed to fetch")), { kind: "connection" }],
      // the line went dead half-way, and a stream that simply ended
      [() => stream(streamOf({ blocks: [{ text: "Half" }] }).slice(0, 3).join("")), { kind: "connection" }],
      [() => stream(streamOf({ blocks: [{ text: "Half" }] }).slice(0, 3).join("") + errorEvent("overloaded_error", "Overloaded")), { kind: "overloaded" }],
    ] as const) {
      const { sent, ask } = made(reply);
      await expect(ask(), JSON.stringify(p)).rejects.toEqual(problem(p));
      expect(sent).toHaveLength(1);
    }
  });

  it("an overloaded provider is asked twice more, then said so", async () => {
    vi.useFakeTimers();
    const busy = refuses(529, "overloaded_error");
    const good = made(busy, answer({ blocks: [{ text: "Hi." }] }));
    const answered = good.ask();
    await vi.advanceTimersByTimeAsync(5000);
    expect((await answered).end).toBe("done");
    const bad = made(busy, busy, busy);
    const failed = expect(bad.ask()).rejects.toEqual(problem({ kind: "overloaded" }));
    await vi.advanceTimersByTimeAsync(5000);
    await failed;
    expect(bad.sent).toHaveLength(3);
  });

  it("«Stop» ends it while the provider is waited for, also between two tries", async () => {
    vi.useFakeTimers();
    const abort = new AbortController();
    const { sent, ask } = made(refuses(529, "overloaded_error"));
    const stopped = expect(ask({ signal: abort.signal })).rejects.not.toHaveProperty("problem");
    await vi.advanceTimersByTimeAsync(100);
    abort.abort();
    await stopped;
    expect(sent).toHaveLength(1);
  });
});
