// Slice 70: one named window per workspace, found again without loading it; what the windows of one person tell each other;
// the models and the key's hint.

import { describe, expect, it, vi } from "vitest";
import { chatModel, CHAT_MODELS, DEFAULT_CHAT_MODEL, looksLikeKey } from "@/domain/chat/models";
import { NO_VIEW } from "@/domain/chat/subject";
import { agentChannelName, agentMessageOf, bringForward, MainWindows, type AgentMessage } from "@/ui/agent-channel";
import { rememberedModel, rememberModel } from "@/ui/chat-model";
import { CHAT_WINDOW_FEATURES, CHAT_WINDOW_TEXTS, chatTitle, openChatWindow } from "@/ui/chat-window";

const win = (pathname: string, person: string | null = null) => {
  const w = { focus: vi.fn(), location: { href: "as it was", pathname }, document: { querySelector: () => person && { getAttribute: () => person } } };
  return w as unknown as Window & typeof w;
};

describe("the chat's window", () => {
  vi.stubGlobal("window", { location: { origin: "http://localhost" } });
  const opened = (w: Window | null) => {
    const [open, say] = [vi.fn(() => w), vi.fn()];
    return { done: openChatWindow("ws1", "p1", say, open), open, say };
  };

  it("opens by the workspace's name and goes to its page", () => {
    const w = win("blank");
    const { done, open, say } = opened(w);
    expect(done).toBe(true);
    expect(open).toHaveBeenCalledWith("", "infomapper-agent-ws1", CHAT_WINDOW_FEATURES);
    expect(w.location.href).toBe("http://localhost/w/ws1/ask");
    expect(w.focus).toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
  });

  it("brings the person's open window forward without loading it; loads any other", () => {
    const same = win("/w/ws1/ask", "p1");
    opened(same);
    expect(same.location.href).toBe("as it was");
    expect(same.focus).toHaveBeenCalled();
    // on another page; of the person who was signed in before; signed out or turned off, so nobody's
    for (const other of [win("/w/ws1", "p1"), win("/w/ws1/ask", "p2"), win("/w/ws1/ask")]) {
      opened(other);
      expect(other.location.href).toBe("http://localhost/w/ws1/ask");
      expect(other.focus).toHaveBeenCalled();
    }
  });

  it("says so when the browser blocked it", () => {
    const { done, say } = opened(null);
    expect(done).toBe(false);
    expect(say).toHaveBeenCalledWith(CHAT_WINDOW_TEXTS.blocked);
  });

  it("is titled by its workspace, and by no name where the person may not see one", () => {
    expect(chatTitle("Sales")).toBe("Ask the agent – Sales · InfoMapper");
    expect(chatTitle(null)).toBe("Ask the agent · InfoMapper");
  });
});

describe("what a person's windows tell each other", () => {
  const [ws, w1, w2, id] = [1, 2, 3, 4].map((n) => `01a1d000-0000-7000-8000-00000000000${n}`) as [string, string, string, string];
  const element = { kind: "entity", id, name: "Rental" };
  const view = (window: string, used: number, change = {}): AgentMessage => ({ t: "view", workspace: ws, window, used, view: { canvas: { id, name: "Rentals" }, project: { id, name: "Bikes" }, elements: [element], more: 0, cards: { elements: [element], more: 2 }, ...change } });

  it("is a view in its exact shape, a question for it, or a farewell", () => {
    for (const m of [view(w1, 5), view(w1, 0, { canvas: null, project: null, elements: [] }), { t: "ask", workspace: ws }, { t: "gone", workspace: ws, window: w1 }]) expect(agentMessageOf(m)).toEqual(m);
    const v = view(w1, 5) as Extract<AgentMessage, { t: "view" }>;
    for (const wrong of [
      { ...v, key: "x" },
      { ...v, used: -1 },
      { ...v, workspace: "elsewhere" },
      { ...v, view: { ...v.view, note: "x" } },
      { ...v, view: { ...v.view, canvas: { id, name: 5 } } },
      { ...v, view: { ...v.view, elements: [{ ...element, definition: "x" }] } },
      { ...v, view: { ...v.view, elements: [{ ...element, kind: "<b>" }] } },
      { ...v, view: { ...v.view, elements: Array(51).fill(element) } },
      { ...v, view: { ...v.view, cards: { elements: Array(51).fill(element), more: 0 } } },
      { ...v, view: { ...v.view, cards: { elements: [{ ...element, x: 5 }], more: 0 } } },
      { ...v, view: { ...v.view, cards: { elements: [] } } },
      { t: "ask" },
      { t: "gone", workspace: ws },
    ])
      expect(agentMessageOf(wrong), JSON.stringify(wrong).slice(0, 200)).toBeNull();
  });

  it("the main window used last leads; when none is left, the project stays", () => {
    const windows = new MainWindows(ws);
    const named = (name: string) => ({ canvas: { id, name } });
    expect(windows.hear(view(w1, 10, named("One")))?.canvas?.name).toBe("One");
    expect(windows.hear(view(w2, 5, named("Two")))?.canvas?.name).toBe("One");
    expect(windows.hear(view(w2, 20, named("Two")))?.canvas?.name).toBe("Two");
    expect(windows.hear({ ...view(w1, 99), workspace: w1 } as AgentMessage)).toBeNull();
    expect(windows.hear({ t: "signed-out" })).toBeNull();
    expect(windows.hear({ t: "gone", workspace: ws, window: w2 })?.canvas?.name).toBe("One");
    expect(windows.hear({ t: "gone", workspace: ws, window: w1 })).toEqual({ ...NO_VIEW, project: { id, name: "Bikes" } });
  });

  it("asks a window to select or mark, and hears what came of it, each in its exact shape", () => {
    const at = { workspace: ws, window: w1 };
    for (const m of [{ t: "select", ...at, element }, { t: "mark", ...at, elements: [element] }, { t: "unmark", workspace: ws }, { t: "selected", ...at, found: "gone" }, { t: "marked", ...at, here: 1, of: 2 }, { t: "unmarked", ...at }]) expect(agentMessageOf(m)).toEqual(m);
    for (const wrong of [{ t: "select", ...at }, { t: "select", ...at, element: { ...element, href: "x" } }, { t: "mark", ...at, elements: Array(501).fill(element) }, { t: "unmark", ...at }, { t: "selected", ...at, found: "perhaps" }, { t: "marked", ...at, here: -1, of: 2 }, { t: "unmarked", workspace: ws }]) expect(agentMessageOf(wrong), JSON.stringify(wrong).slice(0, 200)).toBeNull();
  });

  it("the canvas used last shows an element, not a home used after it", () => {
    const windows = new MainWindows(ws);
    expect(windows.forCanvas()).toBe("none");
    windows.hear(view(w1, 10));
    windows.hear(view(w2, 20, { canvas: null }));
    expect(windows.forCanvas()).toEqual({ window: w1 });
    windows.drop(w1);
    expect(windows.forCanvas()).toBe("no_canvas");
  });

  it("only a hidden window comes forward, and only the one that opened the chat", () => {
    const opener = (visibilityState: string, id = w1) => ({ closed: false, __imMainWindow: id, document: { visibilityState }, focus: vi.fn() });
    const [hidden, seen, another] = [opener("hidden"), opener("visible"), opener("hidden", w2)];
    for (const o of [hidden, seen, another]) bringForward(w1, o);
    bringForward(w1, null);
    expect([hidden, seen, another].map((o) => o.focus.mock.calls.length)).toEqual([1, 0, 0]);
  });

  it("is one known word and nothing else", () => {
    expect(agentChannelName("p1")).toBe("infomapper-agent:p1");
    for (const t of ["key-stored", "key-removed", "signed-out"]) expect(agentMessageOf({ t })).toEqual({ t });
    for (const wrong of [null, "signed-out", ["signed-out"], {}, { t: "ask" }, { t: "key-stored", key: "x" }]) expect(agentMessageOf(wrong)).toBeNull();
  });
});

describe("the models and the key", () => {
  it("has three models, the middle one by default, also for an id that is gone", () => {
    expect(CHAT_MODELS.map((m) => m.name)).toEqual(["Claude Haiku 5.5", "Claude Sonnet 5.6", "Claude Opus 5.6"]);
    expect([chatModel(DEFAULT_CHAT_MODEL).name, chatModel("gone").name, chatModel(null).name]).toEqual(Array(3).fill("Claude Sonnet 5.6"));
    expect(CHAT_MODELS.filter((m) => m.note).map((m) => m.name)).toEqual(["Claude Opus 5.6"]);
  });
  it("remembers the chosen model per person, apart from the key; a browser that keeps nothing has none", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
    expect(chatModel(rememberedModel("p1")).id).toBe(DEFAULT_CHAT_MODEL);
    rememberModel("p1", "claude-haiku-5-5");
    expect([rememberedModel("p1"), rememberedModel("p2")]).toEqual(["claude-haiku-5-5", null]);
    vi.stubGlobal("window", { get localStorage(): Storage { throw new DOMException("no storage", "SecurityError"); } });
    expect(() => rememberModel("p1", "claude-haiku-5-5")).not.toThrow();
    expect(rememberedModel("p1")).toBeNull();
  });
  it("knows a key's beginning", () => {
    expect([looksLikeKey("sk-ant-made-up"), looksLikeKey("made-up")]).toEqual([true, false]);
  });
});
