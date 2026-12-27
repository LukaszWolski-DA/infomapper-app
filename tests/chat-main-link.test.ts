// S70-03 (slice 70, step 4): the chat asks the main window used last, says what came of it, and tries the next one when a window
// does not answer.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANSWER_MS, MainLink } from "@/app/_chat/main-link";
import { agentChannel, type AgentMessage } from "@/ui/agent-channel";
import { NO_VIEW } from "@/domain/chat/subject";

const [ws, w1, w2, id] = [1, 2, 3, 4].map((n) => `01a1d000-0000-7000-8000-00000000000${n}`) as [string, string, string, string];
const element = { kind: "entity", id, name: "Rental" };

/** Channels that deliver at once, to every end but the sender's. */
class Channel {
  static all = new Set<Channel>();
  onmessage: ((e: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) {
    Channel.all.add(this);
  }
  postMessage(data: unknown) {
    for (const c of [...Channel.all]) if (c !== this && c.name === this.name) c.onmessage?.({ data });
  }
  close() {
    Channel.all.delete(this);
  }
}

const closers: (() => void)[] = [];
function mainWindow(window: string, used: number, answer: (m: AgentMessage) => AgentMessage | null, canvas = true) {
  const heard: AgentMessage[] = [];
  const channel = agentChannel("p", (m) => {
    if (m.t === "ask") channel.tell({ t: "view", workspace: ws, window, used, view: { ...NO_VIEW, canvas: canvas ? { id, name: "C" } : null } });
    else if ("window" in m && m.window === window) {
      heard.push(m);
      const says = answer(m);
      if (says) channel.tell(says);
    } else if (m.t === "unmark") heard.push(m);
  });
  closers.push(channel.close);
  return { heard, tell: channel.tell };
}
function chat() {
  const link = new MainLink("p", ws);
  closers.push(link.open(() => undefined));
  return link;
}
const at = (window: string) => ({ workspace: ws, window });
const shown = (window: string) => (): AgentMessage => ({ t: "selected", ...at(window), found: "shown" });
const marked = (window: string, here = 1) => (): AgentMessage => ({ t: "marked", ...at(window), here, of: 2 });

describe("the chat and the main windows", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("BroadcastChannel", Channel);
    vi.stubGlobal("window", { opener: null });
  });
  afterEach(() => {
    closers.splice(0).forEach((close) => close());
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("asks the one used last; no window and no canvas are said", () => {
    const none = chat();
    none.select(1, element);
    expect(none.current()).toEqual({ turn: 1, t: "none" });
    const home = mainWindow(w2, 9, () => null, false);
    const link = chat();
    link.select(1, element);
    expect(link.current()).toEqual({ turn: 1, t: "no_canvas" });
    const canvas = mainWindow(w1, 5, shown(w1));
    const now = chat();
    now.select(1, element);
    expect(canvas.heard).toEqual([{ t: "select", ...at(w1), element }]);
    expect(home.heard).toEqual([]);
    expect(now.current()).toBeNull();
  });

  it("says that an element is gone, by its name", () => {
    mainWindow(w1, 5, () => ({ t: "selected", ...at(w1), found: "gone" }));
    const link = chat();
    link.select(3, element);
    expect(link.current()).toEqual({ turn: 3, t: "gone", name: "Rental" });
  });

  it("a window that does not answer is left out, and the next is asked", () => {
    mainWindow(w1, 9, () => null);
    const second = mainWindow(w2, 5, marked(w2));
    const link = chat();
    link.mark(1, [element]);
    expect(link.current()).toBeNull();
    vi.advanceTimersByTime(ANSWER_MS);
    expect(second.heard).toHaveLength(1);
    expect(link.current()).toEqual({ turn: 1, t: "marks", here: 1, of: 2 });
  });

  it("the marks' words go when they end there, when that window goes, and with Escape here", () => {
    const main = mainWindow(w1, 5, marked(w1));
    const link = chat();
    for (const end of [() => main.tell({ t: "unmarked", ...at(w1) }), () => main.tell({ t: "gone", ...at(w1) }), () => link.unmark()]) {
      main.tell({ t: "view", ...at(w1), used: 5, view: { ...NO_VIEW, canvas: { id, name: "C" } } });
      link.mark(1, [element]);
      expect(link.current()?.t).toBe("marks");
      end();
      expect(link.current()).toBeNull();
    }
    expect(main.heard.at(-1)).toEqual({ t: "unmark", workspace: ws });
  });
});
