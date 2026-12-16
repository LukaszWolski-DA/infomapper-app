// The change signal between windows (slice 60, D-T4, D-T5, D-S7): only «changed» is a signal; a refresh 300 ms after the
// last signal, waiting while the window may not refresh, one more after a signal during a refresh.

import { describe, expect, it, vi } from "vitest";
import { channelName, Refresher, REFRESH_DELAY_MS, signalOf } from "@/ui/window-signal";

/** A refresher with a manual clock, a wait switch and refreshes the test settles. */
function setup() {
  let now = 0;
  const timers: { at: number; run: () => void; on: boolean }[] = [];
  const pending: (() => void)[] = [];
  const state = { waiting: false, refreshes: 0 };
  const r = new Refresher({
    refresh: () => {
      state.refreshes++;
      return new Promise<void>((done) => pending.push(done));
    },
    waiting: () => state.waiting,
    later: (run, ms) => {
      const t = { at: now + ms, run, on: true };
      timers.push(t);
      return () => void (t.on = false);
    },
  });
  const advance = (ms: number) => {
    now += ms;
    for (const t of timers) if (t.on && t.at <= now) {
      t.on = false;
      t.run();
    }
  };
  const settle = async () => {
    pending.shift()?.();
    await Promise.resolve();
    await Promise.resolve();
  };
  return { r, state, advance, settle };
}

describe("the window signal", () => {
  it("names one channel per workspace and takes «changed» alone", () => {
    expect(channelName("ws-1")).toBe("infomapper-workspace:ws-1");
    expect(signalOf({ t: "changed" })).toEqual({ t: "changed" });
    for (const bad of [null, "changed", { t: "show" }, { t: "changed", model: { name: "Customer" } }, ["changed"], 1]) expect(signalOf(bad), JSON.stringify(bad)).toBeNull();
  });

  it("refreshes once, 300 ms after the last of several signals", () => {
    const { r, state, advance } = setup();
    r.signal();
    advance(200);
    r.signal();
    advance(REFRESH_DELAY_MS - 1);
    expect(state.refreshes).toBe(0);
    advance(1);
    expect(state.refreshes).toBe(1);
  });

  it("waits while the window may not refresh, then refreshes on the first poke after", () => {
    const { r, state, advance } = setup();
    state.waiting = true;
    r.signal();
    advance(REFRESH_DELAY_MS);
    r.poke();
    expect(state.refreshes).toBe(0);
    state.waiting = false;
    r.poke();
    expect(state.refreshes).toBe(1);
    r.poke();
    expect(state.refreshes).toBe(1);
  });

  it("does not refresh on a poke before the delay, nor without a signal", () => {
    const { r, state, advance } = setup();
    r.poke();
    r.signal();
    advance(100);
    r.poke();
    expect(state.refreshes).toBe(0);
    advance(REFRESH_DELAY_MS);
    expect(state.refreshes).toBe(1);
  });

  it("asks for one more refresh after a signal that arrived during one", async () => {
    const { r, state, advance, settle } = setup();
    r.signal();
    advance(REFRESH_DELAY_MS);
    expect(state.refreshes).toBe(1);
    r.signal();
    r.signal();
    advance(REFRESH_DELAY_MS);
    expect(state.refreshes).toBe(1);
    await settle();
    expect(state.refreshes).toBe(2);
    await settle();
    expect(state.refreshes).toBe(2);
  });

  it("stops with its page", () => {
    const { r, state, advance } = setup();
    r.signal();
    r.stop();
    advance(REFRESH_DELAY_MS);
    r.poke();
    expect(state.refreshes).toBe(0);
    expect(vi.isFakeTimers()).toBe(false);
  });
});
