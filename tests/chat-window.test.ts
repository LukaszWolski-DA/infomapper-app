// Slice 70: one named window per workspace, found again without loading it; what the windows of one person tell each other;
// the models and the key's hint.

import { describe, expect, it, vi } from "vitest";
import { chatModel, CHAT_MODELS, DEFAULT_CHAT_MODEL, looksLikeKey } from "@/domain/chat/models";
import { agentChannelName, agentMessageOf } from "@/ui/agent-channel";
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
  it("knows a key's beginning", () => {
    expect([looksLikeKey("sk-ant-made-up"), looksLikeKey("made-up")]).toEqual([true, false]);
  });
});
