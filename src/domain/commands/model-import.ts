// Importing a logical model from a file (slice 62, D-107 and AD-50 as proposed; D-T7, D-T8): the server reads the text
// again with the domain's reader and plans it against the workspace as it is inside the write (`planLdm`: a name made
// meanwhile still gets `_IMP`, D-T7), then writes everything new in one change group and one undo step «Import model
// onto {canvas}»: concepts (their colours as «New concept» gives them), entities, attributes with their copies (D-63's
// column, as paste makes them) and calculations, relationships, and on the open canvas one concept frame per concept with
// its entities' cards (`ldmLayout`). Owners, admins and modelers (`model.edit` and `canvas.edit_items`), never in an
// archived workspace. The working context labels nothing it writes (as the source import, P9); a live canvas labels its
// new cards by its own rule (runCommand's live step, D-S10). Pure.

import { z } from "zod";
import { fail, newRowColumns, type CommandContext, type CommandResult, type Write } from "../changes";
import { domainError, notFound } from "../errors";
import type { Uuid } from "../ids";
import { ldmLayout } from "../ldm/layout";
import { LDM_MAX_TEXT } from "../ldm/format";
import { planLdm, type LdmPlan } from "../ldm/plan";
import { importModelLabel, ldmWorkspaceOf, plural } from "../ldm/words";
import { readLdm } from "../ldm/read";
import type { Rect } from "../model/frames";
import { checkPermission, type WorkspaceAccess } from "../permissions";
import type { Attribute, AttributeInput, Canvas, CanvasItem, Concept, Entity, Frame, Relationship, Stereotype } from "../types";
import { uuidSchema } from "../validation";
import { newConcept } from "./concept";
import { newCanvasItem } from "./canvas-item";
import { begin, done, isLive } from "./shared";

const importModelInput = z
  .object({
    canvasId: uuidSchema,
    /** The file's name, or «pasted text». */
    fileName: z.string().trim().min(1).max(500),
    text: z.string().max(LDM_MAX_TEXT, "The file is too large for one import (at most 10 MB of text)."),
  })
  .strict();
export type ImportModelInput = z.input<typeof importModelInput>;

/** What the command reads: the workspace's live model rows it compares with, the canvas, and what the canvas holds. */
export interface ModelImportState {
  concepts: readonly Concept[];
  entities: readonly Pick<Entity, "name" | "model_level" | "deleted_at" | "workspace_id">[];
  stereotypes: readonly Stereotype[];
  canvas: Canvas | null;
  /** The bounds of everything on the canvas (its cards, frames, notes and requirement cards), or null when empty. */
  content: Rect | null;
}

export interface ModelImportOutcome {
  canvasName: string;
  counts: LdmPlan["counts"];
  /** How many names `_IMP` changed. */
  renamed: number;
  /** What the import placed: the view fits it. */
  bounds: Rect | null;
}

export { importModelLabel, importModelToast, ldmWorkspaceOf } from "../ldm/words";

export function importModel(ctx: CommandContext, access: WorkspaceAccess, state: ModelImportState, input: unknown): CommandResult<ModelImportOutcome> {
  const parsed = begin(access, "model.edit", importModelInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const placing = checkPermission(access, "canvas.edit_items");
  if (placing) return fail(placing);
  const { canvasId, text } = parsed.data;
  const ws = access.workspace.id;
  const canvas = state.canvas;
  if (!isLive(canvas, ws) || canvas.id !== canvasId) return fail(notFound("canvas"));

  const plan = planLdm(readLdm(text), ldmWorkspaceOf(state, ws));
  if (plan.errors.length) {
    const first = plan.errors[0]!;
    const more = plan.errors.length > 1 ? ` (and ${plural(plan.errors.length - 1, "more error")})` : "";
    return fail(domainError("invalid", `${first.line ? `Line ${first.line}: ` : ""}${first.message}${more}`));
  }

  const writes: Write[] = [];
  const conceptId = new Map<string, Uuid>();
  const concepts: Concept[] = [...state.concepts];
  for (const c of plan.concepts) {
    const row: Concept = { ...newConcept(ctx, ws, c.name, concepts), description_html: c.definition.html, description_text: c.definition.text };
    concepts.push(row);
    conceptId.set(c.key, row.id);
    writes.push({ kind: "insert", table: "concept", row });
  }

  const entityId = new Map<string, Uuid>();
  const attributeId = new Map<string, Uuid>();
  for (const e of plan.entities) {
    entityId.set(e.key, ctx.newId());
    for (const a of e.attributes) attributeId.set(a.key, ctx.newId());
  }
  const inputs: AttributeInput[] = [];
  for (const e of plan.entities) {
    const entity: Entity = {
      ...newRowColumns(ctx),
      id: entityId.get(e.key)!,
      workspace_id: ws,
      concept_id: conceptId.get(e.concept)!,
      name: e.name,
      alias: e.alias,
      model_level: "logical",
      stereotype: e.stereotype,
      definition_html: e.definition.html,
      definition_text: e.definition.text,
    };
    writes.push({ kind: "insert", table: "entity", row: entity });
    e.attributes.forEach((a, i) => {
      const row: Attribute = {
        ...newRowColumns(ctx),
        id: attributeId.get(a.key)!,
        workspace_id: ws,
        entity_id: entity.id,
        name: a.name,
        alias: a.alias,
        sort_order: i,
        ...a.type,
        is_primary_key: a.primaryKey,
        is_foreign_key: a.foreignKey,
        is_business_key: a.businessKey,
        is_pii: a.personalData,
        is_nullable: a.nullable,
        definition_html: a.definition.html,
        definition_text: a.definition.text,
        copied_from_attribute_id: a.copyOf ? attributeId.get(a.copyOf)! : null,
        is_calculated: a.calculated !== null,
        calc_rule: a.calculated?.rule ?? null,
      };
      writes.push({ kind: "insert", table: "attribute", row });
      a.calculated?.inputs.forEach((input, n) =>
        inputs.push({ ...newRowColumns(ctx), workspace_id: ws, attribute_id: row.id, input_attribute_id: attributeId.get(input)!, sort_order: n }),
      );
    });
  }
  for (const row of inputs) writes.push({ kind: "insert", table: "attribute_input", row });

  for (const r of plan.relationships) {
    const row: Relationship = {
      ...newRowColumns(ctx),
      workspace_id: ws,
      from_entity_id: entityId.get(r.from)!,
      to_entity_id: entityId.get(r.to)!,
      label: r.label,
      from_min: r.fromMin,
      from_max: r.fromMax,
      to_min: r.toMin,
      to_max: r.toMax,
      description: r.description,
      from_role: r.fromRole,
      to_role: r.toRole,
    };
    writes.push({ kind: "insert", table: "relationship", row });
  }

  // the canvas: one concept frame per concept with its entities' cards (L2, D-S8)
  const layout = ldmLayout(plan, state.content);
  const frameOf = new Map<string, Uuid>();
  for (const f of layout.frames) {
    const concept = plan.concepts.find((c) => c.key === f.concept)!;
    const row: Frame = {
      ...newRowColumns(ctx),
      workspace_id: ws,
      canvas_id: canvas.id,
      name: concept.name,
      kind: "concept",
      concept_id: conceptId.get(f.concept)!,
      source_system_id: null,
      color: null,
      ...f.rect,
      collapsed: false,
    };
    frameOf.set(f.concept, row.id);
    writes.push({ kind: "insert", table: "frame", row });
  }
  for (const e of plan.entities) {
    const at = layout.positions.get(e.key);
    if (!at) continue;
    const item: CanvasItem = { ...newCanvasItem(ctx, ws, canvas.id, { entity_id: entityId.get(e.key)! }, at), frame_id: frameOf.get(e.concept) ?? null };
    writes.push({ kind: "insert", table: "canvas_item", row: item });
  }

  const value: ModelImportOutcome = { canvasName: canvas.name, counts: plan.counts, renamed: plan.renames.length, bounds: layout.bounds };
  const writeSet = done(ctx, access, value, writes);
  if (writeSet.ok) {
    writeSet.writeSet.label = importModelLabel(canvas.name);
    writeSet.writeSet.labelNothing = true;
  }
  return writeSet;
}

