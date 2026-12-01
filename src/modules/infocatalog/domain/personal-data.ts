// Which catalog items hold personal data (slice 42, S42-03, step 1's C7 a): S40-04's rule, moved unchanged out of the
// condition layer `pii` (`conditions.ts`, slice 40) so that the condition, the drawer, the dialog and the save all ask
// one function. Only InfoCatalog uses it, so it lives in InfoCatalog's domain (guardrail 4). Pure.
// - An attribute, a measure or a key: its attribute's Personal data flag.
// - An entity, a fact, a dimension or a concept: any of its (its entities') attributes.
// - A source column: the built-in classification PII; a source table: any of its columns.
// - A mapping: its attribute, or any column it reads; a dimensional mapping: its target or any of its inputs.
// - Any other kind (a relationship, a requirement, a classification, a stereotype, a source system): not asked (null).

import type { CatalogItem } from "@/domain/catalog/items";
import type { Uuid } from "@/domain/ids";
import { classificationIndex } from "@/domain/model/classifications";
import type { LineageTarget } from "@/domain/model/lineage";
import type { ModelLookup } from "@/domain/model/requirements";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";

const ENTITY_KINDS: ReadonlySet<string> = new Set(["entity", "fact", "dimension"]);
const ATTRIBUTE_KINDS: ReadonlySet<string> = new Set(["attribute", "measure", "key"]);
const PII_KINDS: ReadonlySet<string> = new Set([...ENTITY_KINDS, ...ATTRIBUTE_KINDS, "concept", "source_column", "source_table", "mapping", "cube_mapping"]);

/** What the rule reads of one workspace's lineage. */
export interface PersonalDataLineage {
  readonly lookup: ModelLookup;
  readonly target: (item: CatalogItem) => LineageTarget | null;
}

/**
 * The rule over one workspace: for an item, whether it holds personal data, or null for a kind the rule does not ask
 * (and for an item whose target the lineage does not know).
 */
export function personalDataRule(snapshot: WorkspaceSnapshot<ModuleTable>, lineage: PersonalDataLineage): (item: CatalogItem) => boolean | null {
  const m = snapshot.model;
  const l = lineage.lookup;
  const classes = classificationIndex(m.classifications, m.classificationLinks);
  const conceptEntities = new Map<Uuid, Uuid[]>();
  for (const e of m.entities) if (e.deleted_at === null) (conceptEntities.get(e.concept_id) ?? conceptEntities.set(e.concept_id, []).get(e.concept_id)!).push(e.id);
  const columnPii = (id: Uuid) => classes.has(id, "PII");
  const attributePii = (id: Uuid) => !!l.attribute.get(id)?.is_pii;
  const entityPii = (id: Uuid) => (l.attributesOf.get(id) ?? []).some((a) => a.is_pii);
  const feedTarget = new Map<Uuid, { target: Uuid; inputs: readonly Uuid[] }>();
  for (const a of l.attribute.keys()) for (const f of l.feedsOf(a)) feedTarget.set(f.id, { target: a, inputs: f.inputs });

  return (item) => {
    const target = lineage.target(item);
    const kind = item.kind;
    if (!PII_KINDS.has(kind) || !(target || kind === "source_column" || kind === "source_table")) return null;
    const entityIds = ENTITY_KINDS.has(kind) && target ? [target.id] : kind === "concept" ? (conceptEntities.get(item.id) ?? []) : [];
    if (ATTRIBUTE_KINDS.has(kind)) return target ? attributePii(target.id) : false;
    if (ENTITY_KINDS.has(kind) || kind === "concept") return entityIds.some(entityPii);
    if (kind === "source_column") return columnPii(item.id);
    if (kind === "source_table") return (l.columnsOf.get(item.id) ?? []).some((c) => columnPii(c.id));
    if (kind === "mapping") {
      const x = l.mapping.get(item.id);
      return !!x && (attributePii(x.attribute_id) || (l.inputsOf.get(x.id) ?? []).some((c) => columnPii(c.id)));
    }
    if (kind === "cube_mapping" && target?.kind === "feed") {
      const f = feedTarget.get(target.id);
      return !!f && (attributePii(f.target) || f.inputs.some(attributePii));
    }
    return null;
  };
}
