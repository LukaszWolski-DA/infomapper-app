"use client";

// A person's canvases hidden from their own tabs, in the browser (slice 64, AC-1 to AC-3; acceptance doc § 3, D-T7).
// The page's `ProjectView.hidden` is the stored list; a hide or a show changes what the strip, the tiles and the heading's
// count show at once (the same store for all three), and the action's fresh page then brings the same list. A change
// never reloads or re-keys the home: its tiles keep their elements, so the scroll and the focus on the eye stay (AC-2).
//
// The override is tied to the stored list it was made over (`base`): once a fresh page brings another stored list, that
// list is shown again, so a hide from another window or a refused write never leaves an old answer behind.

import { useRouter } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";
import { hideCanvasTabAction, showCanvasTabsAction } from "@/app/_actions/canvas-tabs";
import { canvasHref } from "@/app/_lib/paths";
import type { ProjectView } from "@/app/_lib/project-view";
import type { ActionResult } from "@/app/_lib/run-command";
import type { Uuid } from "@/domain/ids";
import { allShownToast, hiddenToast, isLastVisible, nextAfterHide, shownToast } from "@/domain/model/canvas-tabs";
import { useAction } from "./use-action";

const overrides = new Map<Uuid, { base: string; hidden: Uuid[] }>();
const listeners = new Set<() => void>();
let version = 0;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const snapshot = () => version;
function put(projectId: Uuid, base: string, hidden: Uuid[] | null) {
  if (hidden === null) overrides.delete(projectId);
  else overrides.set(projectId, { base, hidden });
  version++;
  for (const l of listeners) l();
}

/** The project's canvases hidden from the person's tabs as shown now, in tab order. */
export function useHiddenTabs(view: Pick<ProjectView, "project" | "hidden">): Uuid[] {
  useSyncExternalStore(subscribe, snapshot, snapshot);
  const base = view.hidden.join(",");
  const o = overrides.get(view.project.id);
  return o && o.base === base ? o.hidden : view.hidden;
}

/** Hide and show: what the menus, the eyes and «+N hidden ▾» do. */
export function useTabHiding(view: ProjectView) {
  const hidden = useHiddenTabs(view);
  const { run } = useAction();
  const router = useRouter();
  const order = view.canvases.map((c) => c.id);
  const hiddenSet = new Set(hidden);
  const nameOf = (id: Uuid) => view.canvases.find((c) => c.id === id)?.name ?? "";

  const send = useCallback(
    async (next: Uuid[], write: () => Promise<ActionResult<{ hidden: Uuid[] }>>, success: string) => {
      const base = view.hidden.join(",");
      put(view.project.id, base, next);
      const result = await run(write, success);
      put(view.project.id, base, result.ok ? result.value.hidden : null);
    },
    [run, view.hidden, view.project.id],
  );

  /** «Hide from my canvas tabs» (AC-1); the open canvas goes to the first visible tab before the hide is sent (H4, D-T7). */
  const hide = (canvasId: Uuid, currentCanvasId: Uuid | null) => {
    if (hiddenSet.has(canvasId) || isLastVisible(order, hiddenSet, canvasId)) return;
    const next = nextAfterHide(order, hiddenSet, canvasId, currentCanvasId);
    if (next) router.push(canvasHref(view.workspaceId, view.project.id, next));
    void send(
      order.filter((id) => hiddenSet.has(id) || id === canvasId),
      () => hideCanvasTabAction(view.workspaceId, view.project.id, canvasId),
      hiddenToast(nameOf(canvasId)),
    );
  };
  /** «Show in my canvas tabs» for one canvas. */
  const show = (canvasId: Uuid) => {
    if (!hiddenSet.has(canvasId)) return;
    void send(
      hidden.filter((id) => id !== canvasId),
      () => showCanvasTabsAction(view.workspaceId, view.project.id, [canvasId]),
      shownToast(nameOf(canvasId)),
    );
  };
  /** «Show all in my tabs». */
  const showAll = () => {
    if (!hidden.length) return;
    void send([], () => showCanvasTabsAction(view.workspaceId, view.project.id, "all"), allShownToast(hidden.length));
  };
  const toggle = (canvasId: Uuid, currentCanvasId: Uuid | null) => (hiddenSet.has(canvasId) ? show(canvasId) : hide(canvasId, currentCanvasId));
  return { hidden, hiddenSet, order, hide, show, showAll, toggle, isLast: (canvasId: Uuid) => isLastVisible(order, hiddenSet, canvasId) };
}
