// The chat's window and the main windows of its workspace (slice 70): what the one used last shows, and what the chat asks of
// it: to select an element of an answer, or to mark several. What came of it is said under the answer it was asked from.

import type { MainView, SubjectElement } from "@/domain/chat/subject";
import { agentChannel, bringForward, MainWindows, MARKS_MAX, type AgentMessage } from "@/ui/agent-channel";

/** An open main window answers within this time; one that does not is gone, and the next one is asked. */
export const ANSWER_MS = 1500;

export type Said = { readonly turn: number } & (
  | { readonly t: "none" | "no_canvas" }
  | { readonly t: "gone"; readonly name: string }
  | { readonly t: "marks"; readonly here: number; readonly of: number }
);
interface Waiting {
  readonly window: string;
  readonly heard: (m: Extract<AgentMessage, { t: "selected" | "marked" }>) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

export class MainLink {
  private said: Said | null = null;
  private marked: string | null = null;
  private waiting: Waiting | null = null;
  private windows: MainWindows;
  private channel: ReturnType<typeof agentChannel> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly person: string,
    private readonly workspace: string,
  ) {
    this.windows = new MainWindows(workspace);
  }

  readonly subscribe = (heard: () => void): (() => void) => {
    this.listeners.add(heard);
    return () => this.listeners.delete(heard);
  };
  readonly current = (): Said | null => this.said;
  private say(said: Said | null): void {
    if (said === this.said) return;
    this.said = said;
    for (const l of this.listeners) l();
  }

  /** Listens to the main windows until the answer is called; `onView`: what the leading one shows. */
  open(onView: (view: MainView) => void): () => void {
    this.windows = new MainWindows(this.workspace);
    const channel = agentChannel(this.person, (m) => {
      const view = this.windows.hear(m);
      if (view) onView(view);
      if (!("window" in m) || m.workspace !== this.workspace) return;
      if ((m.t === "selected" || m.t === "marked") && m.window === this.waiting?.window) {
        const { heard, timer } = this.waiting;
        clearTimeout(timer);
        this.waiting = null;
        heard(m);
      }
      if ((m.t === "unmarked" || m.t === "gone") && m.window === this.marked) this.ended();
    });
    this.channel = channel;
    channel.tell({ t: "ask", workspace: this.workspace });
    return () => {
      if (this.waiting) clearTimeout(this.waiting.timer);
      this.waiting = null;
      this.channel = null;
      channel.close();
    };
  }

  private ended(): void {
    this.marked = null;
    if (this.said?.t === "marks") this.say(null);
  }

  private ask(turn: number, message: (window: string) => AgentMessage, heard: Waiting["heard"]): void {
    if (this.waiting) clearTimeout(this.waiting.timer);
    this.waiting = null;
    const at = this.windows.forCanvas();
    if (typeof at === "string") return this.say({ turn, t: at });
    const { window } = at;
    const timer = setTimeout(() => {
      this.windows.drop(window);
      this.ask(turn, message, heard);
    }, ANSWER_MS);
    this.waiting = {
      window,
      timer,
      heard: (m) => (m.t === "selected" && m.found === "no_canvas" ? this.say({ turn, t: "no_canvas" }) : heard(m)),
    };
    // in the click itself, or the browser refuses
    bringForward(window);
    this.channel?.tell(message(window));
  }

  select(turn: number, element: SubjectElement): void {
    this.ask(
      turn,
      (window) => ({ t: "select", workspace: this.workspace, window, element }),
      (m) => this.say(m.t === "selected" && m.found === "gone" ? { turn, t: "gone", name: element.name } : null),
    );
  }

  mark(turn: number, elements: readonly SubjectElement[]): void {
    this.ask(
      turn,
      (window) => ({ t: "mark", workspace: this.workspace, window, elements: elements.slice(0, MARKS_MAX) }),
      (m) => {
        if (m.t !== "marked") return;
        this.marked = m.here ? m.window : null;
        this.say({ turn, t: "marks", here: m.here, of: m.of });
      },
    );
  }

  /** Escape in the chat, a new conversation: the marks end wherever they are. */
  unmark(): void {
    if (this.marked) this.channel?.tell({ t: "unmark", workspace: this.workspace });
    this.marked = null;
    this.say(null);
  }
}
