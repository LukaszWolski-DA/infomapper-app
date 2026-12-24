"use server";

// The project home's "Show all" of a model checks' group (slice 20, Łukasz's step 2 decisions) and, since slice 66, of a
// kind of "Not finished yet": the page renders 20 lines each; these reads give every line, computed again from the
// model as it stands (nothing is stored). Members of the workspace in any role, an unlocked organization; no write.

import type { DataStore } from "@/data";
import { modelRead } from "@/app/_lib/model-command";
import { homeChecks, homeUnfinished, projectModelChecks, projectUnfinished, type HomeCheckGroup, type HomeUnfinishedKind, type HomeWhere } from "@/app/_lib/project-checks";
import type { ActionResult } from "@/app/_lib/run-command";
import { hiddenInProject } from "@/domain/model/canvas-tabs";
import type { WorkspaceAccess } from "@/domain/permissions";

/** The project's live canvases in their order with the cards and the person's hidden tabs; null without a canvas. */
async function whereOf(access: WorkspaceAccess, store: DataStore, projectId: string): Promise<HomeWhere | null> {
  const ws = access.workspace.id;
  const [links, canvases, items, hiddenRows] = await Promise.all([
    store.canvases.listLinksOfProject(ws, projectId),
    store.canvases.list(ws),
    store.canvasItems.list(ws),
    access.member ? store.canvases.hiddenTabs(ws, access.member.user_id) : Promise.resolve([]),
  ]);
  const live = new Set(canvases.filter((c) => c.deleted_at === null).map((c) => c.id));
  const canvasIds = [...links].sort((a, b) => a.sort_order - b.sort_order).map((l) => l.canvas_id).filter((id) => live.has(id));
  if (!canvasIds.length) return null;
  // slice 64 (H3): the person's hidden canvases are chosen last, as on the home
  return { workspaceId: ws, projectId, canvasIds, items, hidden: [...hiddenInProject(hiddenRows, projectId, canvasIds)] };
}

export async function projectChecksAction(workspaceId: string, projectId: string, groupId: string): Promise<ActionResult<HomeCheckGroup | null>> {
  return modelRead(workspaceId, async (access, model, store) => {
    const where = await whereOf(access, store, projectId);
    if (!where) return null;
    return homeChecks(await projectModelChecks(access.workspace, model, where.items, where.canvasIds), where, Infinity, groupId).groups[0] ?? null;
  });
}

export async function projectUnfinishedAction(workspaceId: string, projectId: string, kindId: string): Promise<ActionResult<HomeUnfinishedKind | null>> {
  return modelRead(workspaceId, async (access, model, store) => {
    const where = await whereOf(access, store, projectId);
    if (!where) return null;
    return homeUnfinished(await projectUnfinished(access.workspace, model, where.items, where.canvasIds), where, Infinity, kindId).kinds[0] ?? null;
  });
}
