// A person's canvas tabs in one project (slice 64, D-S1 to D-S3, H1 to H5; acceptance doc § 3, D-T7, D-T8). Pure: the
// strip, the project home's tiles, the commands and «Show on canvas» read the same rules.
//
// A hide belongs to the person, the project and the canvas (D-S3): the same canvas stays visible in the person's other
// projects and for every colleague. A project keeps at least one visible canvas (H5); a project whose visible canvases all
// went another way (a colleague deleted them, removed them from the project) reads as every canvas visible (D-T8), so the
// strip never shows only «+N hidden». The open canvas, when hidden, is a temporary tab (H2) that leaves the strip once
// another canvas opens: it follows from the address alone.

import type { Uuid } from "../ids";
import type { CanvasTabHidden } from "../types";

export const KEEP_ONE_VISIBLE = "Keep at least one canvas in your tabs.";
export const HIDDEN_TAB_TITLE = "Hidden from your tabs: shown while it is open. Its menu shows it again.";
export const HIDE_ITEM = "Hide from my canvas tabs";
export const SHOW_ITEM = "Show in my canvas tabs";
export const hiddenToast = (name: string) => `“${name}” is hidden from your canvas tabs. It stays in the project; colleagues still see it.`;
export const shownToast = (name: string) => `“${name}” is back in your canvas tabs.`;
export const allShownToast = (n: number) => (n === 1 ? "1 canvas is back in your tabs." : `${n} canvases are back in your tabs.`);
export const hiddenCount = (n: number) => `+${n} hidden`;
export const hiddenOnHome = (n: number) => `${n} hidden from your tabs`;

/** The canvases of one project the person hid, among the project's live canvases (`order`: the project's tab order). */
export function hiddenInProject(rows: readonly Pick<CanvasTabHidden, "project_id" | "canvas_id" | "deleted_at">[], projectId: Uuid, order: readonly Uuid[]): Set<Uuid> {
  const inProject = new Set(order);
  const hidden = new Set<Uuid>();
  for (const r of rows) if (r.deleted_at === null && r.project_id === projectId && inProject.has(r.canvas_id)) hidden.add(r.canvas_id);
  // D-T8: nothing visible reads as every canvas visible
  if (order.length > 0 && hidden.size >= order.length) return new Set();
  return hidden;
}

/** The project's canvases the person keeps in their tabs, in tab order. */
export const visibleIn = (order: readonly Uuid[], hidden: ReadonlySet<Uuid>): Uuid[] => order.filter((id) => !hidden.has(id));

/** Whether hiding the canvas would leave the project without a visible canvas (H5): the item's disabled state. */
export const isLastVisible = (order: readonly Uuid[], hidden: ReadonlySet<Uuid>, canvasId: Uuid): boolean =>
  !hidden.has(canvasId) && visibleIn(order, hidden).every((id) => id === canvasId);

export interface TabStrip {
  /** The tabs in the project's order: every visible canvas and the open one when it is hidden (the temporary tab). */
  tabs: { id: Uuid; temporary: boolean }[];
  /** «+N hidden ▾»'s list, in tab order: the hidden canvases except the open one. */
  hidden: Uuid[];
}

/** What the strip shows for the open canvas (`current`, null on the project home). */
export function tabStrip(order: readonly Uuid[], hidden: ReadonlySet<Uuid>, current: Uuid | null): TabStrip {
  const tabs: TabStrip["tabs"] = [];
  const rest: Uuid[] = [];
  for (const id of order) {
    if (!hidden.has(id)) tabs.push({ id, temporary: false });
    else if (id === current) tabs.push({ id, temporary: true });
    else rest.push(id);
  }
  return { tabs, hidden: rest };
}

/**
 * Where the page goes when the person hides the open canvas (H4): the first visible tab left once it is hidden, or null
 * when the canvas is not the open one (nothing moves).
 */
export function nextAfterHide(order: readonly Uuid[], hidden: ReadonlySet<Uuid>, canvasId: Uuid, current: Uuid | null): Uuid | null {
  if (canvasId !== current) return null;
  return order.find((id) => id !== canvasId && !hidden.has(id)) ?? null;
}

/**
 * Every (project, canvas) the person hid, each project read by `hiddenInProject`'s rule (D-T8), as "{project}:{canvas}"
 * keys: «Show on canvas» chooses such a canvas last (H3, D-T9). `links`: the live project links of the workspace's live
 * canvases.
 */
export function hiddenPlaces(rows: readonly { projectId: Uuid; canvasId: Uuid }[], links: readonly { project_id: Uuid; canvas_id: Uuid; sort_order: number }[]): Set<string> {
  const byProject = new Map<Uuid, Uuid[]>();
  for (const l of [...links].sort((a, b) => a.sort_order - b.sort_order)) {
    const order = byProject.get(l.project_id) ?? [];
    if (!order.includes(l.canvas_id)) order.push(l.canvas_id);
    byProject.set(l.project_id, order);
  }
  const keys = new Set<string>();
  for (const [projectId, order] of byProject) {
    const asRows = rows.filter((r) => r.projectId === projectId).map((r) => ({ project_id: r.projectId, canvas_id: r.canvasId, deleted_at: null }));
    for (const id of hiddenInProject(asRows, projectId, order)) keys.add(`${projectId}:${id}`);
  }
  return keys;
}
