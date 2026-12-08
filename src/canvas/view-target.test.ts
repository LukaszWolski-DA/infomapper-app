import { afterEach, describe, expect, it, vi } from "vitest";
import { animateView, dropViewTarget, intendedView, jumpView, VIEW_ANIMATION_MS, viewTarget, type ViewStore } from "./view-target";

// fix/s47-04-zoom: the view the app is moving to, and when it stops counting.
function canvas(at: [number, number, number] = [0, 0, 0.3]) {
  const state = { transform: at };
  const store: ViewStore = { getState: () => state };
  const rf = {
    setViewport: vi.fn(async (v: { x: number; y: number; zoom: number }) => {
      state.transform = [v.x, v.y, v.zoom];
      return true;
    }),
  };
  return { store, rf, state };
}

afterEach(() => vi.restoreAllMocks());

describe("intendedView", () => {
  it("is the view shown when nothing animates", () => {
    const { store } = canvas([10, 20, 0.5]);
    expect(intendedView(store)).toEqual({ x: 10, y: 20, zoom: 0.5 });
  });

  it("is the target while the app's animation runs, and the view shown once it has ended", () => {
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { store, rf, state } = canvas();
    animateView(rf, store, { x: 1, y: 2, zoom: 1 });
    state.transform = [5, 5, 0.75]; // half-way
    expect(intendedView(store)).toEqual({ x: 1, y: 2, zoom: 1 });
    now += VIEW_ANIMATION_MS + 60;
    expect(viewTarget(store)).toBeNull();
    expect(intendedView(store)).toEqual({ x: 5, y: 5, zoom: 0.75 });
  });

  it("is the newer target when another animation replaces it", () => {
    const { store, rf } = canvas();
    animateView(rf, store, { x: 1, y: 1, zoom: 1 });
    animateView(rf, store, { x: 2, y: 2, zoom: 0.8 });
    expect(intendedView(store)).toEqual({ x: 2, y: 2, zoom: 0.8 });
  });

  it("is the view shown after a hand move or a jump during the animation", () => {
    const { store, rf, state } = canvas();
    animateView(rf, store, { x: 1, y: 1, zoom: 1 });
    state.transform = [7, 7, 0.6];
    dropViewTarget(store);
    expect(intendedView(store)).toEqual({ x: 7, y: 7, zoom: 0.6 });
    animateView(rf, store, { x: 1, y: 1, zoom: 1 });
    jumpView(rf, store, { x: 3, y: 3, zoom: 0.9 });
    expect(intendedView(store)).toEqual({ x: 3, y: 3, zoom: 0.9 });
  });

  it("keeps one target per canvas", () => {
    const a = canvas(), b = canvas([4, 4, 0.4]);
    animateView(a.rf, a.store, { x: 1, y: 1, zoom: 1 });
    expect(intendedView(b.store)).toEqual({ x: 4, y: 4, zoom: 0.4 });
  });
});
