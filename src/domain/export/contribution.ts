// What a module gives the model export (slice 61, D-T1, AD-33): its section of the file under its own key, its tables,
// its closed lists, its feeds for requirements' coverage and its counts. InfoMapper's export never names a module; the
// composition root joins the contributions (`src/compose/model-export.ts`), as documents' and the catalog's.

import type { z } from "zod";
import type { Uuid } from "../ids";
import type { AttributeFeeds } from "../model/requirements";
import type { WorkspaceSnapshot } from "../model/workspace-model";
import type { Attribute, Entity, ModuleTable, Relationship } from "../types";
import type { ValueList } from "./values";

/** The writer's own pieces a module builds its section with, so every reference and shared object reads the same. */
export interface ExportRefs {
  /** An entity's name ("?" when unknown). */
  entityName(id: Uuid): string;
  /** `Entity.attribute`. */
  attributePath(id: Uuid): string;
  /** `From → To` of a relationship, live or deleted; "?" when unknown. */
  relationshipPath(id: Uuid): string;
  /** A person's display name ("Someone" when unknown). */
  personName(id: Uuid | null): string | undefined;
  /** Rich text as the format writes it (Markdown), or undefined. */
  markdown(html: string | null, text: string | null): string | undefined;
  /** An entity's head (name, id, alias, concept and its id) and its definition, as `entities` writes them. */
  entityHead(e: Entity): Record<string, unknown>;
  /** An attribute as `entities` writes it. */
  attribute(a: Attribute): Record<string, unknown>;
  /** A relationship as `relationships` writes it. */
  relationship(r: Relationship): Record<string, unknown>;
  /** The live attributes of an entity, in the model's order. */
  attributesOf(entityId: Uuid): readonly Attribute[];
}

export interface ModelExportContribution<T extends ModuleTable = ModuleTable> {
  /** The module's name (for a reader of the code). */
  readonly module: string;
  /** Its section's key in the file. */
  readonly key: string;
  /** The module tables its section and its feeds read. */
  readonly tables: readonly T[];
  /** Its section's description. */
  readonly shape: z.ZodType;
  /** Its closed lists, joined into `dictionaries.values` while it is on. */
  readonly values: Readonly<Record<string, ValueList>>;
  /** Whether the state has the module on (its section is written, its lists and counts given). */
  on(snapshot: WorkspaceSnapshot<T>): boolean;
  /** Its feeds of dimensional attributes, for requirements' coverage (D-70). */
  feeds?(snapshot: WorkspaceSnapshot<T>): AttributeFeeds;
  /** Its section's value, built from the snapshot. */
  build(snapshot: WorkspaceSnapshot<T>, refs: ExportRefs): Record<string, unknown>;
  /** Its counts for the dialog, from its section. */
  counts(section: Record<string, unknown>): Readonly<Record<string, number>>;
}
