// Hiding a canvas from one's own tabs and showing it again (slice 64, D-S1 to D-S3, AD-51). A person's view state: every
// role, in an archived workspace too (`canvas.hide_tab`), never an undo step (the table is outside undo), its change events
// kept (AD-13). A command writes only the actor's own rows.

import { z } from "zod";
import { fail, newRowColumns, type CommandContext, type CommandResult, type Write } from "../changes";
import { domainError, notFound } from "../errors";
import type { Uuid } from "../ids";
import { hiddenInProject, isLastVisible, KEEP_ONE_VISIBLE } from "../model/canvas-tabs";
import type { WorkspaceAccess } from "../permissions";
import type { Canvas, CanvasTabHidden, ProjectCanvas } from "../types";
import { uuidSchema } from "../validation";
import { begin, done, softDelete } from "./shared";

export const HIDE_TAB_LABEL = "Hide a canvas from my tabs";
export const SHOW_TAB_LABEL = "Show canvases in my tabs";
export const ALREADY_HIDDEN = "That canvas is hidden from your tabs already.";
export const NOTHING_HIDDEN = "Nothing is hidden from your tabs here.";

export interface CanvasTabsState {
  /** The project's live links to live canvases, in tab order. */
  links: readonly ProjectCanvas[];
  canvases: readonly Canvas[];
  /** The actor's live rows in the workspace (`canvases.hiddenTabs`). */
  hidden: readonly CanvasTabHidden[];
}

/** The project's canvases and the actor's hidden ones among them, by the same rule the strip reads. */
function projectTabs(state: CanvasTabsState, access: WorkspaceAccess, projectId: Uuid) {
  const live = new Set(state.canvases.filter((c) => c.workspace_id === access.workspace.id && c.deleted_at === null).map((c) => c.id));
  const order = state.links.filter((l) => l.project_id === projectId && l.workspace_id === access.workspace.id && live.has(l.canvas_id)).map((l) => l.canvas_id);
  const own = state.hidden.filter((r) => r.workspace_id === access.workspace.id && r.user_id === access.member?.user_id && r.deleted_at === null);
  return { order, own, hidden: hiddenInProject(own, projectId, order) };
}

const hideInput = z.object({ projectId: uuidSchema, canvasId: uuidSchema }).strict();

/** «Hide from my canvas tabs» (AC-1, H5): refused for the project's last visible canvas. */
export function hideCanvasTab(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: CanvasTabsState,
  input: unknown,
): CommandResult<{ hidden: Uuid[] }> {
  const parsed = begin(access, "canvas.hide_tab", hideInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { projectId, canvasId } = parsed.data;
  const { order, hidden } = projectTabs(state, access, projectId);
  if (!order.includes(canvasId)) return fail(notFound("canvas"));
  if (hidden.has(canvasId)) return fail(domainError("invalid", ALREADY_HIDDEN));
  if (isLastVisible(order, hidden, canvasId)) return fail(domainError("invalid", KEEP_ONE_VISIBLE));
  const row: CanvasTabHidden = {
    ...newRowColumns(ctx),
    workspace_id: access.workspace.id,
    user_id: ctx.actorId,
    project_id: projectId,
    canvas_id: canvasId,
  };
  const r = done(ctx, access, { hidden: order.filter((id) => hidden.has(id) || id === canvasId) }, [{ kind: "insert", table: "canvas_tab_hidden", row }]);
  if (r.ok) r.writeSet.label = HIDE_TAB_LABEL;
  return r;
}

const showInput = z.object({ projectId: uuidSchema, canvasIds: z.array(uuidSchema).min(1).max(500).or(z.literal("all")) }).strict();

/** «Show in my canvas tabs» for one or several canvases, or «Show all in my tabs» (`canvasIds: "all"`). */
export function showCanvasTabs(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: CanvasTabsState,
  input: unknown,
): CommandResult<{ hidden: Uuid[]; shown: number }> {
  const parsed = begin(access, "canvas.hide_tab", showInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { projectId, canvasIds } = parsed.data;
  const { order, own } = projectTabs(state, access, projectId);
  const wanted = canvasIds === "all" ? null : new Set(canvasIds);
  // every row of the project that names a wanted canvas, also one that names a canvas no longer in the project
  const rows = own.filter((r) => r.project_id === projectId && (wanted === null || wanted.has(r.canvas_id)));
  if (!rows.length) return fail(domainError("invalid", NOTHING_HIDDEN));
  const writes: Write[] = rows.map((r) => softDelete(ctx, "canvas_tab_hidden", r));
  const gone = new Set(rows.map((r) => r.id));
  const left = hiddenInProject(
    own.filter((r) => !gone.has(r.id)),
    projectId,
    order,
  );
  const shown = new Set(rows.map((r) => r.canvas_id)).size;
  const r = done(ctx, access, { hidden: order.filter((id) => left.has(id)), shown }, writes);
  if (r.ok) r.writeSet.label = SHOW_TAB_LABEL;
  return r;
}
