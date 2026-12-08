// The view the app is moving to (fix/s47-04-zoom). An animated view change takes 250 ms, and during it React Flow's
// transform is a view half-way. Whatever the app decides from "the view now" (the zoom a show keeps, the view Back
// returns to, where placements go, the view stored) reads the view it is moving to instead: `intendedView`. The person's
// own moves start from what they see, and drop the target: a pan, a wheel or a pinch on the canvas (React Flow's
// `onMoveStart` with an event), the Hand tool's drag, the edge push of a row's drag, the zoom buttons and the typed
// zoom. A target ends with its animation, or when another view change replaces it. D-98's rule is unchanged.

import type { ReactFlowInstance, Viewport } from "@xyflow/react";

/** How long the app's view changes animate (the fit since slice 1a, `fitBounds`' replacement, the shows of slice 47). */
export const VIEW_ANIMATION_MS = 250;
/** A target outlives its animation by a frame or so: React Flow's last step may land a frame after the duration. */
const SLACK_MS = 50;

/** React Flow's store (`useStoreApi()`): one per canvas, the key of its target. */
export interface ViewStore {
  getState(): { transform: [number, number, number] };
}

const targets = new WeakMap<ViewStore, { view: Viewport; until: number }>();

/** The view an animation still running is moving to, or null. */
export function viewTarget(store: ViewStore, now = performance.now()): Viewport | null {
  const t = targets.get(store);
  if (!t) return null;
  if (now >= t.until) {
    targets.delete(store);
    return null;
  }
  return t.view;
}

/** The view the canvas shows, or is moving to while the app's animation runs. */
export function intendedView(store: ViewStore): Viewport {
  const target = viewTarget(store);
  if (target) return target;
  const [x, y, zoom] = store.getState().transform;
  return { x, y, zoom };
}

/** The person moved the view by hand: no target is left to decide from. */
export function dropViewTarget(store: ViewStore): void {
  targets.delete(store);
}

/** An animated view change by the app: its view is the target until it ends. */
export function animateView(rf: Pick<ReactFlowInstance, "setViewport">, store: ViewStore, view: Viewport, duration = VIEW_ANIMATION_MS): void {
  targets.set(store, { view, until: performance.now() + duration + SLACK_MS });
  void rf.setViewport(view, { duration });
}

/** A view set at once (it stops a running animation): no target. */
export function jumpView(rf: Pick<ReactFlowInstance, "setViewport">, store: ViewStore, view: Viewport): void {
  targets.delete(store);
  void rf.setViewport(view);
}
