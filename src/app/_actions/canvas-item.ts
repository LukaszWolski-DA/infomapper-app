"use server";

// Card writes on the canvas (slice 1a): collapse and row filter, which need no fresh page; placing a card and removing
// it, which do; slice 1b: placing several at once (feeding sources, B-08); slice 2a: removing a group of selected
// cards in one change. Positions and widths are in `frame.ts` (`moveOnCanvasAction`, slice 2b).

import { revalidatePath } from "next/cache";
import {
  placeContext,
  placeManyOnCanvas,
  placeOnCanvas,
  placeRequirementCards,
  removeCanvasItems,
  removeFromCanvas,
  updateCanvasItem,
  type CanvasItemsState,
  type PlaceContextInput,
} from "@/domain/commands/canvas-item";
import type { CommandContext, CommandResult } from "@/domain/changes";
import type { WorkspaceAccess } from "@/domain/permissions";
import { runCommand, type ActionResult } from "../_lib/run-command";

const NOT_FOUND = { ok: false as const, error: { code: "not_found" as const, message: "This workspace does not exist." } };

export interface CardChangeInput {
  canvasItemId: string;
  expectedVersion: number;
  collapsed?: boolean;
  rowFilter?: string;
  /** The card's own names or aliases (slice 11): `name`, `alias`, or null to follow the canvas. */
  entityNames?: string | null;
  attributeNames?: string | null;
  /** A card opened to show a found row (slice 17): the undo step is "Show row". */
  showRow?: true;
}

/** Saves a card's collapse state, row filter or names (slice 11). Returns the card's new version for the next change. */
export async function updateCardAction(workspaceId: string, change: CardChangeInput): Promise<ActionResult<{ version: number }>> {
  return runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const id = typeof change?.canvasItemId === "string" ? change.canvasItemId : "";
    const item = await store.canvasItems.get(workspace.id, id);
    // the labeled filter only on live canvases (slice 3b); a card's names against its canvas's (slice 11)
    const needsCanvas = change?.rowFilter === "labeled" || change?.entityNames !== undefined || change?.attributeNames !== undefined;
    const canvas = item && needsCanvas ? await store.canvases.get(workspace.id, item.canvas_id) : null;
    const result = updateCanvasItem(ctx, access, { item, canvas }, change);
    return result.ok ? { ...result, value: { version: result.value.item.version } } : result;
  });
}

/** Places an entity or a source table on a canvas (a click or a drop from the left panel). */
export async function placeCardAction(
  workspaceId: string,
  canvasId: string,
  input: {
    entityId?: string;
    sourceTableId?: string;
    x: number;
    y: number;
    height?: number;
    frames?: { frameId: string; expectedVersion: number }[];
    /** Dropped from the left panel (slice 2c): it may join a collapsed frame by landing on its block. */
    dragDrop?: boolean;
    moveToConcepts?: boolean;
  },
): Promise<ActionResult<{ canvasItemId: string }>> {
  const result = await runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const cid = typeof canvasId === "string" ? canvasId : "";
    const [canvas, model, items, frames] = await Promise.all([
      store.canvases.get(workspace.id, cid),
      store.model.load(workspace.id),
      store.canvasItems.listOfCanvas(workspace.id, cid),
      store.frames.listOfCanvas(workspace.id, cid),
    ]);
    const state = {
      canvas,
      entity: model.entities.find((e) => e.id === input?.entityId) ?? null,
      sourceTable: model.sourceTables.find((t) => t.id === input?.sourceTableId) ?? null,
      items,
      frames,
    };
    return placeOnCanvas(ctx, access, state, { ...input, canvasId });
    // a drop that moves its entity to the frame's concept answers with the entity's version (slice 10a, D-05)
  }, { versions: !!input?.moveToConcepts });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** Places several entities or source tables on a canvas in one change (feeding sources and fed entities). */
export async function placeCardsAction(
  workspaceId: string,
  canvasId: string,
  cards: { entityId?: string; sourceTableId?: string; x: number; y: number; height?: number }[],
  frames?: { frameId: string; expectedVersion: number }[],
): Promise<ActionResult<{ canvasItemIds: string[] }>> {
  const result = await runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const cid = typeof canvasId === "string" ? canvasId : "";
    const [canvas, model, items, frameRows] = await Promise.all([
      store.canvases.get(workspace.id, cid),
      store.model.load(workspace.id),
      store.canvasItems.listOfCanvas(workspace.id, cid),
      store.frames.listOfCanvas(workspace.id, cid),
    ]);
    const state = { canvas, entities: model.entities, sourceTables: model.sourceTables, items, frames: frameRows };
    return placeManyOnCanvas(ctx, access, state, { canvasId, cards, ...(frames ? { frames } : {}) });
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** Takes a card off its canvas; the element stays in the model (D-02). */
export async function removeCardAction(
  workspaceId: string,
  input: { canvasItemId: string; expectedVersion: number },
): Promise<ActionResult> {
  const result = await runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const id = typeof input?.canvasItemId === "string" ? input.canvasItemId : "";
    const item = await store.canvasItems.get(workspace.id, id);
    const notes = item ? await store.notes.listOfCanvas(workspace.id, item.canvas_id) : [];
    const canvas = item ? await store.canvases.get(workspace.id, item.canvas_id) : null;
    return removeFromCanvas(ctx, access, { item, notes, canvas }, input);
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

// ---- a group of selected cards (slice 2a) ----

type GroupCommand<T> = (ctx: CommandContext, access: WorkspaceAccess, state: CanvasItemsState, input: unknown) => CommandResult<T>;

/** Runs a group command on one canvas with its cards as they are stored now. */
function onCanvasCards<T>(workspaceId: string, canvasId: string, command: GroupCommand<T>, input: object): Promise<ActionResult<T>> {
  return runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const cid = typeof canvasId === "string" ? canvasId : "";
    const [canvas, items, notes] = await Promise.all([
      store.canvases.get(workspace.id, cid),
      store.canvasItems.listOfCanvas(workspace.id, cid),
      store.notes.listOfCanvas(workspace.id, cid),
    ]);
    return command(ctx, access, { canvas, items, notes }, { ...input, canvasId });
  });
}

/** Takes several cards off the canvas in one change; the elements stay in the model (D-02). */
export async function removeCardsAction(workspaceId: string, canvasId: string, items: { canvasItemId: string; expectedVersion: number }[]) {
  const result = await onCanvasCards(workspaceId, canvasId, removeCanvasItems, { items });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/**
 * Places the cards of requirements on a canvas in one change (slice 4b-2: “Place its card”, “Add all to this canvas”,
 * a drop from a panel or the left panel). Returns the new cards' ids.
 */
export async function placeRequirementCardsAction(
  workspaceId: string,
  canvasId: string,
  cards: { requirementId: string; x: number; y: number }[],
): Promise<ActionResult<{ canvasItemIds: string[] }>> {
  const result = await runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const cid = typeof canvasId === "string" ? canvasId : "";
    const [canvas, requirements, items] = await Promise.all([
      store.canvases.get(workspace.id, cid),
      store.requirements.list(workspace.id),
      store.canvasItems.listOfCanvas(workspace.id, cid),
    ]);
    return placeRequirementCards(ctx, access, { canvas, requirements, items }, { canvasId, cards });
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/**
 * «Add context…» (slice 64, AC-7, D-T5): entities, source tables and requirement cards around an object on the canvas, in
 * one change and one undo step «Add the context of {name}». Returns the new cards' ids.
 */
export async function placeContextAction(workspaceId: string, input: PlaceContextInput): Promise<ActionResult<{ canvasItemIds: string[] }>> {
  const result = await runCommand(async (ctx, store, user) => {
    const workspace = typeof workspaceId === "string" ? await store.workspaces.get(workspaceId) : null;
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    const cid = typeof input?.canvasId === "string" ? input.canvasId : "";
    const [canvas, model, requirements, items, frameRows] = await Promise.all([
      store.canvases.get(workspace.id, cid),
      store.model.load(workspace.id),
      store.requirements.list(workspace.id),
      store.canvasItems.listOfCanvas(workspace.id, cid),
      store.frames.listOfCanvas(workspace.id, cid),
    ]);
    return placeContext(ctx, access, { canvas, entities: model.entities, sourceTables: model.sourceTables, requirements, items, frames: frameRows }, input);
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
