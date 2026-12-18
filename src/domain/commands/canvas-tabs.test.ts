// Slice 64: hiding canvases from one's own tabs (AC-1, D-S1 to D-S3, H4, H5; D-T7, D-T8) and the strip's rules (AC-3, H2).

import { describe, expect, it } from "vitest";
import { access, archived, canvas, ids, link, makeCtx } from "../__fixtures__/domain";
import { hiddenInProject, hiddenPlaces, isLastVisible, KEEP_ONE_VISIBLE, nextAfterHide, tabStrip, visibleIn } from "../model/canvas-tabs";
import type { CanvasTabHidden } from "../types";
import { ALREADY_HIDDEN, hideCanvasTab, HIDE_TAB_LABEL, NOTHING_HIDDEN, showCanvasTabs, type CanvasTabsState } from "./canvas-tabs";

const C3 = "01900000-0000-7000-8000-000000002003";
const T = "2026-12-18T10:00:00.000Z";
const row = (canvasId: string, over: Partial<CanvasTabHidden> = {}): CanvasTabHidden => ({
  id: `01900000-0000-7000-8000-64${canvasId.slice(-10)}`,
  workspace_id: ids.ws,
  user_id: ids.actor,
  project_id: ids.projectA,
  canvas_id: canvasId,
  version: 1,
  created_at: T,
  created_by: ids.actor,
  updated_at: T,
  updated_by: ids.actor,
  deleted_at: null,
  ...over,
});
const state = (hidden: CanvasTabHidden[] = []): CanvasTabsState => ({
  links: [link(ids.projectA, ids.canvas1, 0), link(ids.projectA, ids.canvas2, 1), link(ids.projectA, C3, 2), link(ids.projectB, ids.canvas1, 0)],
  canvases: [canvas(ids.canvas1), canvas(ids.canvas2), canvas(C3)],
  hidden,
});

describe("hiding a canvas from my tabs (AC-1)", () => {
  it("writes the person's own row, outside undo: one insert", () => {
    const r = hideCanvasTab(makeCtx(), access("modeler"), state(), { projectId: ids.projectA, canvasId: ids.canvas2 });
    if (!r.ok) throw new Error(r.error.message);
    expect(r.value.hidden).toEqual([ids.canvas2]);
    expect(r.writeSet.writes).toHaveLength(1);
    expect(r.writeSet.writes[0]).toMatchObject({ kind: "insert", table: "canvas_tab_hidden", row: { user_id: ids.actor, created_by: ids.actor, project_id: ids.projectA, canvas_id: ids.canvas2 } });
    expect(r.writeSet.label).toBe(HIDE_TAB_LABEL);
  });

  it("is every role's, in an archived workspace too (D-S2)", () => {
    for (const role of ["owner", "admin", "modeler", "reviewer", "reader"] as const) {
      expect(hideCanvasTab(makeCtx(), access(role), state(), { projectId: ids.projectA, canvasId: ids.canvas2 }).ok).toBe(true);
      expect(hideCanvasTab(makeCtx(), access(role, archived), state(), { projectId: ids.projectA, canvasId: ids.canvas2 }).ok).toBe(true);
    }
    const stranger = hideCanvasTab(makeCtx(), access(null), state(), { projectId: ids.projectA, canvasId: ids.canvas2 });
    expect(stranger.ok ? null : stranger.error.code).toBe("forbidden");
  });

  it("refuses the project's last visible canvas (H5) and one hidden already", () => {
    const two = state([row(ids.canvas1), row(ids.canvas2)]);
    const last = hideCanvasTab(makeCtx(), access("reader"), two, { projectId: ids.projectA, canvasId: C3 });
    expect(last.ok ? null : last.error.message).toBe(KEEP_ONE_VISIBLE);
    const again = hideCanvasTab(makeCtx(), access("reader"), two, { projectId: ids.projectA, canvasId: ids.canvas1 });
    expect(again.ok ? null : again.error.message).toBe(ALREADY_HIDDEN);
  });

  it("is per project (D-S3): the same canvas hidden in A is still visible in B, and B's only canvas cannot be hidden", () => {
    const hidden = state([row(ids.canvas1)]);
    const b = hideCanvasTab(makeCtx(), access("modeler"), hidden, { projectId: ids.projectB, canvasId: ids.canvas1 });
    expect(b.ok ? null : b.error.message).toBe(KEEP_ONE_VISIBLE);
    expect(hiddenInProject(hidden.hidden, ids.projectB, [ids.canvas1]).size).toBe(0);
  });

  it("refuses a canvas not in the project, a deleted one, and reads only the actor's own rows", () => {
    const notIn = hideCanvasTab(makeCtx(), access("modeler"), state(), { projectId: ids.projectB, canvasId: ids.canvas2 });
    expect(notIn.ok ? null : notIn.error.code).toBe("not_found");
    const s = state();
    const gone = hideCanvasTab(makeCtx(), access("modeler"), { ...s, canvases: [canvas(ids.canvas1), canvas(ids.canvas2, { deleted_at: T }), canvas(C3)] }, { projectId: ids.projectA, canvasId: ids.canvas2 });
    expect(gone.ok ? null : gone.error.code).toBe("not_found");
    // a colleague's rows never count against the actor
    const others = state([row(ids.canvas1, { user_id: ids.someoneElse, created_by: ids.someoneElse }), row(ids.canvas2, { user_id: ids.someoneElse, created_by: ids.someoneElse })]);
    expect(hideCanvasTab(makeCtx(), access("modeler"), others, { projectId: ids.projectA, canvasId: C3 }).ok).toBe(true);
  });
});

describe("showing canvases again (AC-1, AC-3)", () => {
  it("soft-deletes one row, or every row of the project with «all»", () => {
    const s = state([row(ids.canvas1), row(ids.canvas2), row(ids.canvas1, { id: "01900000-0000-7000-8000-640000000b01", project_id: ids.projectB })]);
    const one = showCanvasTabs(makeCtx(), access("reviewer"), s, { projectId: ids.projectA, canvasIds: [ids.canvas2] });
    if (!one.ok) throw new Error(one.error.message);
    expect(one.value).toEqual({ hidden: [ids.canvas1], shown: 1 });
    expect(one.writeSet.writes.map((w) => `${w.kind}:${w.table}`)).toEqual(["update:canvas_tab_hidden"]);
    const all = showCanvasTabs(makeCtx(), access("reviewer", archived), s, { projectId: ids.projectA, canvasIds: "all" });
    if (!all.ok) throw new Error(all.error.message);
    expect(all.value).toEqual({ hidden: [], shown: 2 });
    // project B's row stays
    expect(all.writeSet.writes.map((w) => (w.kind === "update" && w.table === "canvas_tab_hidden" ? w.row.project_id : null))).toEqual([ids.projectA, ids.projectA]);
  });

  it("says when nothing is hidden", () => {
    const r = showCanvasTabs(makeCtx(), access("modeler"), state(), { projectId: ids.projectA, canvasIds: "all" });
    expect(r.ok ? null : r.error.message).toBe(NOTHING_HIDDEN);
  });
});

describe("the strip's rules (AC-3, H2, H4, D-T8)", () => {
  const order = [ids.canvas1, ids.canvas2, C3];

  it("shows the open hidden canvas as a temporary tab and lists the others under «+N hidden»", () => {
    const hidden = new Set([ids.canvas2, C3]);
    expect(tabStrip(order, hidden, ids.canvas2)).toEqual({
      tabs: [
        { id: ids.canvas1, temporary: false },
        { id: ids.canvas2, temporary: true },
      ],
      hidden: [C3],
    });
    // another canvas opens: the temporary tab leaves
    expect(tabStrip(order, hidden, ids.canvas1)).toEqual({ tabs: [{ id: ids.canvas1, temporary: false }], hidden: [ids.canvas2, C3] });
    // the project home
    expect(tabStrip(order, hidden, null).hidden).toEqual([ids.canvas2, C3]);
  });

  it("moves to the first visible tab when the open canvas is hidden, and nowhere for another canvas (H4)", () => {
    expect(nextAfterHide(order, new Set(), ids.canvas1, ids.canvas1)).toBe(ids.canvas2);
    expect(nextAfterHide(order, new Set([ids.canvas2]), ids.canvas1, ids.canvas1)).toBe(C3);
    expect(nextAfterHide(order, new Set(), C3, ids.canvas1)).toBeNull();
  });

  it("knows the last visible canvas, and reads a project with nothing visible as all visible (D-T8)", () => {
    expect(isLastVisible(order, new Set([ids.canvas1, ids.canvas2]), C3)).toBe(true);
    expect(isLastVisible(order, new Set([ids.canvas1]), C3)).toBe(false);
    expect(hiddenInProject([row(ids.canvas1), row(ids.canvas2)], ids.projectA, [ids.canvas1, ids.canvas2]).size).toBe(0);
    expect(visibleIn(order, hiddenInProject([row(ids.canvas1)], ids.projectA, order))).toEqual([ids.canvas2, C3]);
    // a row of a canvas no longer in the project is ignored
    expect(hiddenInProject([row(ids.canvas1)], ids.projectA, [ids.canvas2, C3]).size).toBe(0);
  });

  it("keys every project's hides for «Show on canvas», each project by its own rule (H3, D-T8)", () => {
    const links = [link(ids.projectA, ids.canvas1, 0), link(ids.projectA, ids.canvas2, 1), link(ids.projectB, ids.canvas1, 0)];
    const rows = [
      { projectId: ids.projectA, canvasId: ids.canvas1 },
      { projectId: ids.projectB, canvasId: ids.canvas1 },
    ];
    // B's only canvas reads as visible; A's first is hidden
    expect([...hiddenPlaces(rows, links)]).toEqual([`${ids.projectA}:${ids.canvas1}`]);
  });
});
