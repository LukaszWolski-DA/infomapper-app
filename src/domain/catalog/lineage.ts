// InfoMapper's kinds in the lineage (slice 40, C3, C5): a catalog item as the lineage index's target, and a node of a
// lineage or an impact as the catalog item it opens. Only the logical level is InfoMapper's in the catalog (slice 39,
// C2): a fact's or a dimension's node is a module's (`CatalogContribution.lineage`). Classifications and stereotypes are
// lists, not paths: they have no target (C5). Pure.

import type { LineageKind, LineageTarget } from "../model/lineage";
import type { WorkspaceSnapshot } from "../model/workspace-model";
import type { ModuleTable } from "../types";
import type { LineageKinds, LineageNode } from "./contribution";
import type { CatalogRef } from "./details";
import type { CatalogItem } from "./items";

const CORE_TARGETS: ReadonlySet<string> = new Set<LineageKind>(["entity", "attribute", "source_system", "source_table", "source_column", "mapping", "relationship", "concept", "requirement"]);

/** The lineage target of one of InfoMapper's items; null for a classification, a stereotype or a module's kind. */
export const coreLineageTarget = (item: CatalogItem): LineageTarget | null =>
  CORE_TARGETS.has(item.kind) ? { kind: item.kind as LineageKind, id: item.id } : null;

/** InfoMapper's kinds in the lineage of one workspace: a logical entity or attribute opens its own item. */
export function coreLineageKinds(snapshot: WorkspaceSnapshot<ModuleTable>): LineageKinds {
  const logicalEntities = new Set(snapshot.model.entities.filter((e) => e.deleted_at === null && e.model_level === "logical").map((e) => e.id));
  const logicalAttributes = new Set(snapshot.model.attributes.filter((a) => a.deleted_at === null && logicalEntities.has(a.entity_id)).map((a) => a.id));
  return {
    target: coreLineageTarget,
    ref: (node: LineageNode): CatalogRef | null =>
      (node.kind === "entity" && logicalEntities.has(node.id)) || (node.kind === "attribute" && logicalAttributes.has(node.id)) ? { kind: node.kind, id: node.id } : null,
  };
}
