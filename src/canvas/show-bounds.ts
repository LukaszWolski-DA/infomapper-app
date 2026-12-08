// Slice 38 (F10): React Flow's `fitBounds`, with the canvas toolbar's room kept at the top. Zoom to frame and bringing
// placed cards into view call it, so what they show never lies under the toolbar. The screen's size and the zoom limits
// come from React Flow's store (no layout read); the view is animated as `fitBounds` was (AD-24's note).

import type { ReactFlowInstance, ReactFlowState } from "@xyflow/react";
import { boundsViewport, TOOLBAR_TOP_ROOM } from "./geometry";
import { animateView } from "./view-target";

/** React Flow's store: its size and zoom limits, and the key of the view the animation moves to (fix/s47-04-zoom). */
type BoundsStore = { getState(): Pick<ReactFlowState, "width" | "height" | "minZoom" | "maxZoom" | "transform"> };

export function showBounds(
  rf: Pick<ReactFlowInstance, "setViewport">,
  store: BoundsStore,
  b: { x: number; y: number; width: number; height: number },
  padding = 0,
): void {
  const state = store.getState();
  const view = boundsViewport({ x: b.x, y: b.y, w: b.width, h: b.height }, { width: state.width, height: state.height }, {
    padding,
    top: TOOLBAR_TOP_ROOM,
    minZoom: state.minZoom,
    maxZoom: state.maxZoom,
  });
  animateView(rf, store, view);
}
