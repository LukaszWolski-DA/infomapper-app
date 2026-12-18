import "server-only";
import { revalidatePath } from "next/cache";
import { moduleRowFeeds } from "@/compose";
import type { DataStore } from "@/data";
import { importModel, type ModelImportOutcome } from "@/domain/commands/model-import";
import type { LdmFacts } from "@/domain/ldm/files";
import { canvasThumbnail, thumbnailIndex } from "@/domain/model/thumbnail";
import { byStereotypeOrder } from "@/domain/model/stereotypes";
import type { Canvas, Workspace, WorkspaceModel } from "@/domain/types";
import { runCommand, type ActionResult } from "./run-command";

/**
 * A logical model's import (slice 62, D-T6 to D-T8): the route handler's write, as a server action's (AD-23): the
 * signed-in user, the workspace's live model, the canvas and the bounds of what it holds (the thumbnail's rule: cards,
 * frames, notes, requirement cards), the domain command, the live canvas rules, the adapter, the undo history.
 */
export async function runModelImport(workspaceId: string, input: unknown): Promise<ActionResult<ModelImportOutcome>> {
  const canvasId = typeof input === "object" && input !== null && typeof (input as { canvasId?: unknown }).canvasId === "string" ? (input as { canvasId: string }).canvasId : "";
  const result = await runCommand<ModelImportOutcome>(async (ctx, store, user) => {
    const workspace = await store.workspaces.get(workspaceId);
    if (!workspace) return { ok: false, error: { code: "not_found", message: "This workspace does not exist." } };
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const canvas = canvasId ? await store.canvases.get(workspace.id, canvasId) : null;
    const model = await store.model.load(workspace.id);
    const content = canvas ? await contentOf(store, workspace.id, canvas, model) : null;
    return importModel(ctx, access, { concepts: model.concepts, entities: model.entities, stereotypes: model.stereotypes, canvas, content }, input);
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** What the canvas holds, as its thumbnail draws it: its bounds, or null for an empty canvas. */
async function contentOf(store: DataStore, ws: string, canvas: Canvas, model: WorkspaceModel) {
  const [items, frames, notes, labels, labelLinks, requirements] = await Promise.all([
    store.canvasItems.listOfCanvas(ws, canvas.id),
    store.frames.listOfCanvas(ws, canvas.id),
    store.notes.listOfCanvas(ws, canvas.id),
    store.labels.list(ws),
    store.labels.listLinks(ws),
    store.requirements.list(ws),
  ]);
  const rowFeeds = await moduleRowFeeds(ws, model, store);
  return canvasThumbnail(canvas, { items, frames, notes }, thumbnailIndex(model, { requirements, labels, labelLinks, rowFeeds })).bounds;
}

/** The workspace's facts the three files are made for (L5): its language, settings and live stereotypes in their order. */
export async function ldmFactsOf(store: DataStore, workspace: Workspace, day: string): Promise<LdmFacts> {
  const model = await store.model.load(workspace.id);
  return {
    workspace: workspace.name,
    language: workspace.doc_language,
    dataVault: workspace.dv2_mode,
    namingConventions: workspace.naming_conventions,
    stereotypes: model.stereotypes
      .filter((s) => s.deleted_at === null)
      .sort(byStereotypeOrder)
      .map((s) => ({ code: s.code, name: s.name, definition: s.definition })),
    day,
    // slice 63 (N8): the rules the instructions and the template list, and the example follows
    namingRules: model.namingRules,
  };
}
