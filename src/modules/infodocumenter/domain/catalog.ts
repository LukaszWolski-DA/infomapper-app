// InfoDocumenter's part of InfoCatalog (slice 39, C4 as answered): the documents that include an item, by the
// document's scope as its sections read it (`sectionScopeOf`), only those the reader sees in InfoMapper (`canSee`: a
// shared one or their own, never another's private one), none for a reader without a role in the workspace and none
// while InfoDocumenter is off there. A document from a baseline shows that baseline's state, not the live item's, so
// only documents from the live model count. Pure; joined by `src/compose/catalog.ts`.

import type { CatalogAnchors, CatalogContribution, CatalogDocument, CatalogViewer } from "@/domain/catalog/contribution";
import type { CatalogItem } from "@/domain/catalog/items";
import { statusShown } from "@/domain/document/blocks";
import type { SectionScope } from "@/domain/document/sections";
import type { DocumentState } from "@/domain/document/state";
import type { Uuid } from "@/domain/ids";
import type { ModuleTable } from "@/domain/types";
import { drawnLevel, touchesScope } from "./parts";
import { canSee } from "./rights";
import { sectionScopeOf } from "./scope";
import type { DocumentDefinition } from "./types";

type Status = "draft" | "review" | "approved";

/** Whether a document's scope holds the item. */
export function scopeIncludes(state: DocumentState<ModuleTable>, scope: SectionScope, item: CatalogItem): boolean {
  if (item.kind === "requirement") return touchesScope(state, scope, { id: item.id }, true);
  const drawn = drawsEntity(state, scope, item.anchors.entities);
  if (item.kind === "mapping" || item.kind === "cube_mapping") {
    const status = item.marks.find((m) => m.t === "status");
    return drawn && (!status || statusShown(scope.mappings, (status as { status: Status }).status));
  }
  return drawn || item.anchors.tables.some((id) => scope.tableIds.has(id));
}

/** Whether a document's scope draws any of these entities (in scope, at a level it draws). */
const drawsEntity = (state: DocumentState<ModuleTable>, scope: SectionScope, entities: readonly Uuid[]): boolean =>
  entities.some((id) => {
    const e = state.entity.get(id);
    return !!e && scope.entityIds.has(id) && drawnLevel(state, scope, e);
  });

/** Slice 40 (§ 2.3): whether a document's scope holds any of these entities or tables, by `scopeIncludes`' rule for an entity or a table. */
export const scopeIncludesAnchors = (state: DocumentState<ModuleTable>, scope: SectionScope, anchors: CatalogAnchors): boolean =>
  drawsEntity(state, scope, anchors.entities) || anchors.tables.some((id) => scope.tableIds.has(id));

/** The live documents the viewer sees whose scope passes the test, by name. */
function documentsWhere(state: DocumentState<ModuleTable>, viewer: CatalogViewer, includes: (scope: SectionScope) => boolean): CatalogDocument[] {
  const snapshot = state.snapshot;
  if (!snapshot.workspace.infodoc || !viewer.member || viewer.member.user_id !== viewer.userId) return [];
  const access = { workspace: snapshot.workspace, member: viewer.member };
  const documents = (snapshot.modules as unknown as { document_definition?: readonly DocumentDefinition[] }).document_definition ?? [];
  return documents
    .filter((d) => d.source_kind === "live" && canSee(access, d) && includes(sectionScopeOf(d.scope, snapshot)))
    .map((d) => ({ id: d.id, name: d.name, shared: d.shared }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1));
}

export const documentsIncluding = (state: DocumentState<ModuleTable>, item: CatalogItem, viewer: CatalogViewer): CatalogDocument[] =>
  documentsWhere(state, viewer, (scope) => scopeIncludes(state, scope, item));

/** Slice 40 (§ 2.3): the documents that hold any of these entities or tables (Impact's), under the same rights. */
export const documentsIncludingAnchors = (state: DocumentState<ModuleTable>, anchors: CatalogAnchors, viewer: CatalogViewer): CatalogDocument[] =>
  anchors.entities.length || anchors.tables.length ? documentsWhere(state, viewer, (scope) => scopeIncludesAnchors(state, scope, anchors)) : [];

export const DOCUMENTS_CATALOG: CatalogContribution = {
  module: "infodocumenter",
  tables: ["document_definition"],
  documentsIncluding,
  documentsIncludingAnchors,
};
