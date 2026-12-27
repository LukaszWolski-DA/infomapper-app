// S70-04, S70-05 (slice 70, step 3): the loop between the provider and the tools, with a provider and tools of the test's own:
// what is sent, what stays when an answer does not end well, and a question's limits.

import { describe, expect, it, vi } from "vitest";
import { Conversation, LIMIT_ANSWER, LIMITS, LONG_CONVERSATION } from "./conversation";
import { ProblemError, type AskRequest, type ChatProvider, type ProviderAnswer, type ProviderEvent, type ToolCall } from "./provider";
import type { Subject } from "./subject";
import type { ToolReply } from "./tool-call";
import { CHAT_TEXTS } from "./words";

type Heard = (e: ProviderEvent) => void;
type Reply = (request: AskRequest, heard: Heard) => ProviderAnswer | Promise<ProviderAnswer>;
const usage = (read: number, written = 10, repeated = 0): ProviderEvent => ({ t: "usage", usage: { read, repeated, written } });
const says = (text: string, read = 1000, end: ProviderAnswer["end"] = "done"): Reply => (_, heard) => {
  heard(usage(read));
  if (text) heard({ t: "text", text });
  return { end, raw: [{ said: text }], calls: [] };
};
const calls = (n: number, read = 1000, text = ""): Reply => (_, heard) => {
  heard(usage(read));
  if (text) heard({ t: "text", text });
  return { end: "tools", raw: [{ calls: n }], calls: Array.from({ length: n }, (_x, i): ToolCall => ({ id: `t${i}`, name: "find_elements", input: { query: `w${i}` } })) };
};
/** Half an answer, then nothing until it is stopped. */
const hangs = (text: string): Reply => ({ signal }, heard) =>
  new Promise((_, reject) => {
    if (text) heard({ t: "text", text });
    signal.addEventListener("abort", () => reject(new DOMException("stopped", "AbortError")));
  });
const fails = (kind: "overloaded" | "key", text = ""): Reply => (_, heard) => {
  if (text) heard({ t: "text", text });
  throw new ProblemError({ kind });
};

const MODEL: Subject = { about: "model" };
function made(runTool: (call: ToolCall) => ToolReply | Promise<ToolReply> = () => ({ ok: true, text: "{}" })) {
  const sent: AskRequest[] = [];
  const c = new Conversation({ agent: { system: "S", tools: [] }, workspace: "W", runTool: async (call) => runTool(call), now: () => new Date(2026, 11, 27) });
  const provider = (...replies: Reply[]): ChatProvider => ({
    ask: async (request, heard) => {
      sent.push({ ...request, messages: [...request.messages] });
      return replies.shift()!(request, heard);
    },
  });
  const last = () => c.current().turns.at(-1)!;
  return { c, sent, provider, last };
}

describe("a question and its answer", () => {
  it("sends the subject before the question, runs the tools, and only ever adds to what it sent", async () => {
    const { c, sent, provider, last } = made(({ input }) => ({ ok: true, text: `found ${String(input.query)}`, elements: [["ID-1", "entity", "Rental"]] }));
    await c.ask(" What is it? ", { about: "selection", elements: [{ kind: "entity", id: "ID-2", name: "Bike" }], more: 0 }, provider(calls(2, 1000, "Let me look."), says("It is a rental.", 1500)));
    expect(last()).toMatchObject({ question: "What is it?", state: "done", text: "Let me look.\n\nIt is a rental.", steps: ["Searched for “w0”", "Searched for “w1”"], usage: { read: 2500, repeated: 0, written: 20 } });
    expect(sent[0]!.messages).toEqual([{ by: "person", texts: [expect.stringContaining('"about":"selection"'), "What is it?"] }]);
    expect(sent[1]!.messages.slice(1)).toEqual([{ by: "agent", raw: [{ calls: 2 }] }, { by: "tools", results: [{ id: "t0", text: "found w0", refused: false }, { id: "t1", text: "found w1", refused: false }] }]);
    expect([...c.known.keys()].sort()).toEqual(["id-1", "id-2"]);

    await c.ask("And then?", MODEL, provider(says("Nothing.")));
    expect(sent[2]!.messages.slice(0, 3)).toEqual(sent[1]!.messages);
    expect(sent[2]!.messages).toHaveLength(5);
  });

  it("knows the elements a canvas brought, so an answer may link to them", async () => {
    const { c, provider } = made();
    await c.ask("q", { about: "canvas", id: "c", name: "Rentals", elements: [{ kind: "entity", id: "E-1", name: "Rental" }], more: 0 }, provider(says("Yes.")));
    expect(c.known.get("e-1")?.name).toBe("Rental");
    expect(c.known.has("c")).toBe(false);
  });

  it("lists the steps as the agent asked for them, whichever read ends first", async () => {
    const { c, provider, last } = made(async ({ input }) => {
      await new Promise((r) => setTimeout(r, input.query === "w0" ? 20 : 1));
      return { ok: true, text: "{}" };
    });
    await c.ask("q", MODEL, provider(calls(3), calls(1), says("Yes.")));
    expect(last().steps).toEqual(["w0", "w1", "w2", "w0"].map((w) => `Searched for “${w}”`));
  });

  it("a refused tool goes back to the agent; a refused read ends the answer with its problem", async () => {
    const refused = made(() => ({ ok: false, message: "No such element." }));
    await refused.c.ask("q", MODEL, refused.provider(calls(1), says("Not there.")));
    expect(refused.sent[1]!.messages.at(-1)).toEqual({ by: "tools", results: [{ id: "t0", text: "No such element.", refused: true }] });
    const gone = made(() => ({ denied: "signed_out" }));
    await gone.c.ask("q", MODEL, gone.provider(calls(2)));
    expect(gone.last()).toMatchObject({ state: "broken", problem: { kind: "signed_out" }, question: "q" });
    expect(gone.c.current().running).toBe(false);
  });

  it("knows whether an earlier answer read the model: not a refused read, not one taken back", async () => {
    const { c, provider, last } = made(({ input }) => (input.query === "w0" ? { ok: true, text: "{}" } : { ok: false, message: "No." }));
    await c.ask("one", MODEL, provider(says("Hello.")));
    await c.ask("two", MODEL, provider(calls(1), fails("overloaded")));
    expect(last()).toMatchObject({ earlier: false, state: "broken" });
    await c.again(provider(calls(1), says("Read.")));
    expect(last().earlier).toBe(false);
    await c.ask("three", MODEL, provider(says("From before.")));
    expect(last()).toMatchObject({ earlier: true, steps: [] });
    c.clear();
    await c.ask("four", MODEL, provider(says("New.")));
    expect(last().earlier).toBe(false);
    expect([CHAT_TEXTS.steps.count(0, false), CHAT_TEXTS.steps.count(0, true), CHAT_TEXTS.steps.count(1, true)]).toEqual(["Answered without reading the model", "Used what was read earlier in this conversation", "Read the model in 1 step"]);
  });

  it("asks nothing empty, and one question at a time", async () => {
    const { c, sent, provider } = made();
    await c.ask("  ", MODEL, provider());
    const first = c.ask("one", MODEL, provider(hangs("")));
    await c.ask("two", MODEL, provider());
    expect(sent).toHaveLength(1);
    c.stop();
    await first;
    expect(c.current()).toMatchObject({ running: false, turns: [{ question: "one", state: "stopped" }] });
  });
});

describe("an answer that does not end well", () => {
  it("stopped: what had arrived stays and is sent with the next question; nothing arrived: the question leaves what is sent", async () => {
    const { c, sent, provider, last } = made();
    const asked = c.ask("one", MODEL, provider(hangs("Half an ans")));
    await vi.waitFor(() => expect(last().text).toBe("Half an ans"));
    c.stop();
    await asked;
    expect(last()).toMatchObject({ state: "stopped", text: "Half an ans", problem: null });
    const empty = c.ask("two", MODEL, provider(hangs("")));
    c.stop();
    await empty;
    await c.ask("three", MODEL, provider(says("Yes.")));
    expect(sent.at(-1)!.messages.map((m) => (m.by === "person" ? m.texts[1] : "text" in m ? m.text : m.by))).toEqual(["one", "Half an ans", "three"]);
  });

  it("broken off: «Try again» asks the same once more; what had arrived stays above", async () => {
    const { c, sent, provider, last } = made();
    await c.ask("one", MODEL, provider(fails("overloaded", "The first")));
    expect(last()).toMatchObject({ state: "broken", text: "The first", problem: { kind: "overloaded" } });
    await c.again(provider(fails("key")));
    expect(c.current().turns.map((t) => [t.question, t.text])).toEqual([["one", "The first"], ["one", ""]]);
    await c.again(provider(says("Done.")));
    expect(c.current().turns.map((t) => [t.question, t.text])).toEqual([["one", "The first"], ["one", "Done."]]);
    expect(sent.at(-1)!.messages).toHaveLength(1);
  });

  it("declined or empty: the question can be edited, and is not sent again by itself", async () => {
    for (const [reply, kind] of [[says("Some", 1, "declined"), "declined"], [says("  "), "empty"]] as const) {
      const { c, sent, provider, last } = made();
      await c.ask("one", MODEL, provider(reply));
      expect(last().problem).toEqual({ kind });
      expect(c.edit()).toBe("one");
      await c.ask("other words", MODEL, provider(says("Yes.")));
      expect(sent.at(-1)!.messages).toHaveLength(1);
    }
  });

  it("too long: it ends there and says so; no room: a problem", async () => {
    const { c, provider, last } = made();
    await c.ask("one", MODEL, provider(says("Long", 1, "too_long")));
    expect(last()).toMatchObject({ state: "too_long", text: "Long", problem: null });
    await c.ask("two", MODEL, provider(says("", 1, "no_room")));
    expect(last()).toMatchObject({ state: "broken", problem: { kind: "no_room" } });
  });

  it("«New» while an answer is on its way: nothing of it is written any more", async () => {
    const { c, sent, provider } = made();
    const asked = c.ask("one", MODEL, provider(hangs("Half")));
    c.clear();
    const next = c.ask("two", MODEL, provider(says("Yes.")));
    await Promise.all([asked, next]);
    expect(c.current()).toMatchObject({ running: false, turns: [{ question: "two", state: "done" }] });
    expect(sent.at(-1)!.messages).toHaveLength(1);
  });
});

describe("a question's limits", () => {
  it(`runs ${LIMITS.calls} tools, ${LIMITS.atOnce} at once, then answers from what was read`, async () => {
    let now = 0;
    let most = 0;
    let ran = 0;
    const { c, sent, provider, last } = made(async () => {
      ran++;
      most = Math.max(most, ++now);
      await new Promise((r) => setTimeout(r, 1));
      now--;
      return { ok: true, text: "{}" };
    });
    await c.ask("q", MODEL, provider(calls(20), calls(7), calls(1), says("So far.")));
    expect([ran, most]).toEqual([LIMITS.calls, LIMITS.atOnce]);
    expect(sent[2]!.messages.at(-1)).toMatchObject({ results: [{}, {}, {}, {}, {}, { text: LIMIT_ANSWER }, { text: LIMIT_ANSWER }] });
    // told so, it asked for more: the next request forbids reading
    expect(sent.map((s) => s.mayRead)).toEqual([true, true, true, false]);
    expect(last()).toMatchObject({ state: "done", limited: true, text: "So far." });
    expect(last().steps.filter((s) => s.startsWith("Not read"))).toHaveLength(1);
  });

  it("counts what this question read, not the conversation before it, and not twice", async () => {
    const { c, provider, last } = made();
    // a long conversation, read again with every request, is no new reading
    await c.ask("q", MODEL, provider(calls(1, 300_000), calls(1, 300_500), calls(1, 301_000), says("Yes.", 301_500)));
    expect(last().limited).toBe(false);
    // one large answer, before the provider has counted it
    const big = made(() => ({ ok: true, text: "x".repeat(LIMITS.reading * 3) }));
    await big.c.ask("q", MODEL, big.provider(calls(6), says("Yes.")));
    expect(big.last().limited).toBe(true);
  });

  it("says when the conversation has become long, until a new one", async () => {
    const { c, provider } = made();
    await c.ask("q", MODEL, provider(says("Yes.", LONG_CONVERSATION)));
    expect(c.current().long).toBe(true);
    c.clear();
    expect(c.current().long).toBe(false);
  });
});
