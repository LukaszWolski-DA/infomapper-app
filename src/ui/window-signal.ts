// The change signal between windows (slice 60, D-T4, D-T5; AD-43's rule): after a write of this page is stored, the
// other windows of the same browser and workspace read their page again. One `BroadcastChannel` per workspace carries
// only «changed», never model data; anything else that arrives is dropped. A channel never delivers to the object that
// sent, so a window's own writes never refresh it; a refresh is a read and sends nothing. Each window reads for itself,
// through its own page. This file holds the words and the rules (pure); `window-sync.tsx` is the page's part.

/** The channel of one workspace's windows. */
export const channelName = (workspaceId: string): string => `infomapper-workspace:${workspaceId}`;

/** The one message: something of the workspace was stored. */
export interface ChangedSignal {
  readonly t: "changed";
}
export const CHANGED: ChangedSignal = { t: "changed" };

/** The message as it arrived, or null: only `{ t: "changed" }` and nothing else is a signal. */
export function signalOf(data: unknown): ChangedSignal | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const keys = Object.keys(data);
  return keys.length === 1 && (data as { t?: unknown }).t === "changed" ? CHANGED : null;
}

/** How long after the last signal a window reads its page again: several saves, one refresh (D-T5). */
export const REFRESH_DELAY_MS = 300;

export interface RefresherDeps {
  /** Reads the page again; settles when its page is shown. */
  refresh: () => Promise<void>;
  /** While true the refresh waits (typed text not yet sent, a save on its way, a button held, a hidden page; D-S7). */
  waiting: () => boolean;
  /** A timer: answers its cancel. */
  later: (run: () => void, ms: number) => () => void;
}

/**
 * When a window reads its page again (D-T5): `REFRESH_DELAY_MS` after the last signal; while `waiting` it waits, and
 * `poke` (a wait may have ended) refreshes right after; a signal during a refresh asks for one more after it, since that
 * page may have been read before the other window's last write.
 */
export class Refresher {
  private due = false;
  private timer: (() => void) | null = null;
  private running = false;
  private again = false;

  constructor(private readonly deps: RefresherDeps) {}

  /** A signal arrived. */
  signal(): void {
    if (this.running) {
      this.again = true;
      return;
    }
    this.due = true;
    this.timer?.();
    this.timer = this.deps.later(() => {
      this.timer = null;
      this.fire();
    }, REFRESH_DELAY_MS);
  }

  /** A wait may have ended: refresh now if one is due and its delay has passed. */
  poke(): void {
    if (this.due && !this.timer && !this.running) this.fire();
  }

  /** Stops every timer (the page goes). */
  stop(): void {
    this.timer?.();
    this.timer = null;
    this.due = false;
    this.again = false;
  }

  private fire(): void {
    if (!this.due || this.running || this.deps.waiting()) return;
    this.due = false;
    this.running = true;
    void this.deps.refresh().finally(() => {
      this.running = false;
      if (this.again) {
        this.again = false;
        this.due = true;
        this.fire();
      }
    });
  }
}
