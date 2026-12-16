"use client";

// The page's part of the change signal between windows (slice 60, D-S6, D-S7, D-T4 to D-T6; the rules in
// `src/ui/window-signal.ts`). Every workspace page sends: each write the save state hears as stored (`onStored`) posts
// «changed» on the workspace's channel. Pages that follow (`follow`: canvas pages and both homes; InfoDocumenter's pages
// read their snapshot once, D-S6) read their page again 300 ms after the last signal (`router.refresh()`), waiting while
// they have typed text not yet sent, a save on its way, a mouse button held, or are hidden, and refreshing right after.
// A refresh keeps what the page keeps after its own writes' fresh pages: D-66's drafts, the view, the selection, the
// panels (`docs/prd/slice-60-acceptance.md`, Q3). The working context hears every signal at once (D-S2, `onWindowSignal`).

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { isTyping, onGuardChange, savesOnTheWay } from "@/ui/leave-guard";
import { saveState } from "@/ui/save-state";
import { channelName, CHANGED, Refresher, signalOf } from "@/ui/window-signal";

/** The page's channel while its `WindowSync` is mounted (one per page). */
let current: BroadcastChannel | null = null;
/** Who hears a signal at once, before the refresh (the working context, D-S2). */
const heard = new Set<() => void>();

/** Tells the other windows of the workspace that something changed without a write (the working context's switch). */
export function announceChange(): void {
  try {
    current?.postMessage(CHANGED);
  } catch {
    // a closed channel: the page is going
  }
}

/** Hears every signal from another window at once; answers its removal. */
export function onWindowSignal(listener: () => void): () => void {
  heard.add(listener);
  return () => heard.delete(listener);
}

/** The longest a refresh is waited for before the next may start (a transition that never ends). */
const REFRESH_LONGEST_MS = 10_000;

export function WindowSync({ workspaceId, follow, testHooks = false }: { workspaceId: string; follow: boolean; testHooks?: boolean }) {
  const router = useRouter();
  const [refreshing, start] = useTransition();
  /** Settles the refresh on its way once its transition has ended (its page is shown). */
  const settle = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (refreshing || !settle.current) return;
    const done = settle.current;
    settle.current = null;
    done();
  }, [refreshing]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(channelName(workspaceId));
    current = ch;
    const stopSending = saveState.onStored(() => {
      try {
        ch.postMessage(CHANGED);
      } catch {
        // a closed channel: the page is going
      }
    });
    const counters = testHooks ? (window as unknown as { __imWindowRefreshes?: number; __imWindowSignals?: number }) : null;
    if (counters) {
      counters.__imWindowRefreshes ??= 0;
      counters.__imWindowSignals ??= 0;
    }

    let held = false;
    const refresher = new Refresher({
      refresh: () =>
        new Promise<void>((resolve) => {
          if (counters) counters.__imWindowRefreshes = (counters.__imWindowRefreshes ?? 0) + 1;
          const longest = setTimeout(() => finish(), REFRESH_LONGEST_MS);
          const finish = () => {
            clearTimeout(longest);
            resolve();
          };
          settle.current = finish;
          start(() => router.refresh());
        }),
      waiting: () => isTyping() || savesOnTheWay() > 0 || held || document.visibilityState === "hidden",
      later: (run, ms) => {
        const t = setTimeout(run, ms);
        return () => clearTimeout(t);
      },
    });
    // a wait may have ended: after the event that ended it has run (a field's blur sends its save first)
    const poke = () => void setTimeout(() => refresher.poke(), 0);
    ch.onmessage = (e: MessageEvent) => {
      if (!signalOf(e.data)) return;
      if (counters) counters.__imWindowSignals = (counters.__imWindowSignals ?? 0) + 1;
      for (const l of heard) l();
      if (follow) refresher.signal();
    };
    const down = () => void (held = true);
    const up = () => {
      held = false;
      poke();
    };
    const stopGuard = onGuardChange(poke);
    if (follow) {
      window.addEventListener("pointerdown", down, true);
      window.addEventListener("pointerup", up, true);
      window.addEventListener("pointercancel", up, true);
      window.addEventListener("blur", up);
      document.addEventListener("visibilitychange", poke);
    }
    return () => {
      stopSending();
      stopGuard();
      refresher.stop();
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      window.removeEventListener("blur", up);
      document.removeEventListener("visibilitychange", poke);
      if (current === ch) current = null;
      ch.close();
    };
  }, [workspaceId, follow, testHooks, router]);

  return null;
}
