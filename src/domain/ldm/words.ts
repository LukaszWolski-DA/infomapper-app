// The import's light parts (slice 62): what the dialog needs before it reads a file, without the reader's libraries
// (`yaml` and micromark load with the reader, on demand): the workspace as the plan compares it, the toast's words
// (AC-6) and the undo step's name. Pure.

import type { Uuid } from "../ids";
import { byStereotypeOrder } from "../model/stereotypes";
import type { Concept, Entity, NamingRule, Stereotype } from "../types";
import type { LdmWorkspace } from "./plan";

export interface ImportCounts {
  concepts: number;
  entities: number;
  attributes: number;
  relationships: number;
  keyCopies: number;
}

const live = (r: { deleted_at: string | null; workspace_id: Uuid }, ws: Uuid) => r.deleted_at === null && r.workspace_id === ws;

/** The workspace as the plan compares it: live names (logical entities only, slice 15a's Q4) and the stereotypes in their order. */
export function ldmWorkspaceOf(
  rows: {
    concepts: readonly Concept[];
    entities: readonly Pick<Entity, "name" | "model_level" | "deleted_at" | "workspace_id">[];
    stereotypes: readonly Stereotype[];
    /** Slice 63: the workspace's naming rules (the review's warnings). */
    namingRules?: readonly NamingRule[];
  },
  workspaceId: Uuid,
): LdmWorkspace {
  return {
    concepts: rows.concepts.filter((c) => live(c, workspaceId)).map((c) => c.name),
    entities: rows.entities.filter((e) => live(e, workspaceId) && e.model_level === "logical").map((e) => e.name),
    stereotypes: rows.stereotypes
      .filter((s) => live(s, workspaceId))
      .sort(byStereotypeOrder)
      .map((s) => ({ code: s.code, name: s.name })),
    namingRules: (rows.namingRules ?? []).filter((r) => live(r, workspaceId)),
  };
}

export const importModelLabel = (canvas: string) => `Import model onto ${canvas}`;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** AC-6's toast. */
export function importModelToast(o: { canvasName: string; counts: ImportCounts; renamed: number }): string {
  const c = o.counts;
  return (
    `Imported ${plural(c.concepts, "concept")}, ${plural(c.entities, "entity", "entities")}, ${plural(c.attributes, "attribute")} and ${plural(c.relationships, "relationship")} onto ${o.canvasName}` +
    `${c.keyCopies ? `, with ${plural(c.keyCopies, "foreign key copy", "foreign key copies")}` : ""}.` +
    `${o.renamed ? ` ${plural(o.renamed, "name")} got _IMP.` : ""}`
  );
}
