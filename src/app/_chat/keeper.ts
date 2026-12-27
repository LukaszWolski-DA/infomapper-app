// Keeps the window's conversation on the device (slice 70, Q3): written each time an answer has ended, under an id of its own
// until «New» or another one is opened. The store is given to it, so its rules are tested without a browser's.

import type { Conversation } from "@/domain/chat/conversation";
import { keptConversation, type KeptConversation } from "@/domain/chat/kept";
import { uuidv7 } from "@/domain/ids";
import { keepConversation, type KeptAt } from "@/ui/chat-history";

/** Why the conversation is not kept: the browser keeps nothing, or it was deleted in another window. */
export type NotKept = "no_storage" | "gone" | null;
interface Entry {
  id: string;
  rev: number;
  gone: boolean;
}

export class Keeper {
  private entry: Entry | null = null;
  private notKept: NotKept = null;
  private writing: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly conversation: Conversation,
    private readonly person: string,
    private readonly workspace: string,
    private readonly keep: (entry: KeptConversation, rev: number) => Promise<KeptAt> = keepConversation,
  ) {}

  readonly subscribe = (heard: () => void): (() => void) => {
    this.listeners.add(heard);
    return () => this.listeners.delete(heard);
  };
  readonly current = (): NotKept => this.notKept;
  private say(notKept: NotKept): void {
    this.notKept = notKept;
    for (const l of this.listeners) l();
  }

  /** Writes whenever an answer ends, until the answer is called. */
  start(): () => void {
    let running = this.conversation.current().running;
    return this.conversation.subscribe(() => {
      const now = this.conversation.current().running;
      if (running && !now) void this.write();
      running = now;
    });
  }

  private write(): Promise<void> {
    const talk = this.conversation.kept();
    if (!talk) return this.writing;
    const entry = (this.entry ??= { id: uuidv7(), rev: 0, gone: false });
    const at = new Date().toISOString();
    // one after another: each needs the count of the one before
    this.writing = this.writing.then(async () => {
      if (entry.gone) return;
      const written = await this.keep(keptConversation(talk, { id: entry.id, person: this.person, workspace: this.workspace, at }), entry.rev);
      if (written === "gone") entry.gone = true;
      else if (written) Object.assign(entry, written);
      if (this.entry === entry) this.say(written === "gone" ? "gone" : written ? null : "no_storage");
    });
    return this.writing;
  }

  isOpen(id: string): boolean {
    return this.entry?.id === id;
  }
  /** «New»: the conversation in the window ends; what is kept of it stays. */
  fresh(): void {
    this.entry = null;
    this.conversation.clear();
    if (this.notKept === "gone") this.say(null);
  }
  open(kept: KeptConversation): void {
    this.fresh();
    this.entry = { id: kept.id, rev: kept.rev, gone: false };
    this.conversation.open(kept);
  }
  /** Every write asked for has ended. */
  settled(): Promise<void> {
    return this.writing;
  }
}
