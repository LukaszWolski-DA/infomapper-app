"use server";

// A person's canvases hidden from their own tabs (slice 64, D-S1 to D-S3, AD-51): «Hide from my canvas tabs», «Show in my
// canvas tabs», «Show all in my tabs». Every role, in an archived workspace too; never an undo step; each one write
// through its domain command (AD-23), which writes only the actor's own rows.

import { revalidatePath } from "next/cache";
import { hideCanvasTab, showCanvasTabs, type CanvasTabsState } from "@/domain/commands/canvas-tabs";
import type { Uuid } from "@/domain/ids";
import { runCommand, type ActionResult } from "../_lib/run-command";

const NOT_FOUND = { ok: false as const, error: { code: "not_found" as const, message: "This workspace does not exist." } };

async function tabsCommand<T>(
  workspaceId: unknown,
  projectId: unknown,
  run: (ctx: Parameters<typeof hideCanvasTab>[0], access: Parameters<typeof hideCanvasTab>[1], state: CanvasTabsState) => ReturnType<typeof hideCanvasTab> | ReturnType<typeof showCanvasTabs>,
): Promise<ActionResult<T>> {
  const result = await runCommand<T>(async (ctx, store, user) => {
    if (typeof workspaceId !== "string" || typeof projectId !== "string") return NOT_FOUND;
    const workspace = await store.workspaces.get(workspaceId);
    if (!workspace) return NOT_FOUND;
    const [member, links, canvases, hidden] = await Promise.all([
      store.workspaces.getMember(workspace.id, user.id),
      store.canvases.listLinksOfProject(workspace.id, projectId),
      store.canvases.list(workspace.id),
      store.canvases.hiddenTabs(workspace.id, user.id),
    ]);
    return run(ctx, { workspace, member }, { links, canvases, hidden }) as never;
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** «Hide from my canvas tabs» (AC-1): the project's hidden canvases after it, in tab order. */
export async function hideCanvasTabAction(workspaceId: string, projectId: string, canvasId: string): Promise<ActionResult<{ hidden: Uuid[] }>> {
  return tabsCommand(workspaceId, projectId, (ctx, access, state) => hideCanvasTab(ctx, access, state, { projectId, canvasId }));
}

/** «Show in my canvas tabs» for one canvas, or «Show all in my tabs» (`canvasIds: "all"`). */
export async function showCanvasTabsAction(
  workspaceId: string,
  projectId: string,
  canvasIds: Uuid[] | "all",
): Promise<ActionResult<{ hidden: Uuid[]; shown: number }>> {
  return tabsCommand(workspaceId, projectId, (ctx, access, state) => showCanvasTabs(ctx, access, state, { projectId, canvasIds }));
}
