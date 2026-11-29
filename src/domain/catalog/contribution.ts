// What a module gives InfoCatalog (slice 39, Q3 as answered, AD-33's new extension point): its tables (read with the
// catalog's rows), its kinds' tabs and items, and the documents that include an item. Plain data and pure functions;
// `src/compose/catalog.ts` joins the modules' and applies them after the port's read, so neither the data layer nor
// InfoCatalog names a module.

import type { DocumentState } from "../document/state";
import type { Uuid } from "../ids";
import type { LineageTarget } from "../model/lineage";
import type { AttributeFeeds } from "../model/requirements";
import type { WorkspaceSnapshot } from "../model/workspace-model";
import type { CatalogWorkspace } from "../permissions";
import type { ModuleTable, WorkspaceMember } from "../types";
import type { CatalogDetails, CatalogRef, DetailsInput } from "./details";
import type { CatalogItem, CatalogTab } from "./items";

/** Who reads: the person, and their role in the item's workspace (null: they read it without a role). */
export interface CatalogViewer {
  readonly userId: Uuid;
  readonly member: WorkspaceMember | null;
}

/** A document an item is in, as its reader would see it in InfoMapper. */
export interface CatalogDocument {
  readonly id: Uuid;
  readonly name: string;
  readonly shared: boolean;
}

/**
 * A node of an item's lineage or impact that may be a module's (slice 40, C3): an entity or an attribute of either
 * level, or a feed (a module's mapping onto an attribute, `AttributeFeed`).
 */
export interface LineageNode {
  readonly kind: "entity" | "attribute" | "feed";
  readonly id: Uuid;
}

/** A module's kinds in the lineage (slice 40, C3, C5): its items as the lineage index's targets, and its nodes as items. */
export interface LineageKinds {
  /** The lineage target of one of its items (a fact as an entity, a measure as an attribute); null for a kind not its own. */
  readonly target: (item: CatalogItem) => LineageTarget | null;
  /** The item a node opens (C3: a dimension attribute's measure or key, else its fact or dimension); null when not its own. */
  readonly ref: (node: LineageNode) => CatalogRef | null;
}

/** What a document must hold for Impact (slice 40, § 2.3): any of these entities or tables. */
export type CatalogAnchors = Pick<CatalogItem["anchors"], "entities" | "tables">;

export interface CatalogContribution {
  /** The module's name (for a reader of the code; never shown). */
  readonly module: string;
  /** The module tables read with the catalog's rows, live rows of the readable workspaces only. */
  readonly tables: readonly ModuleTable[];
  /** Its kinds' tabs, after InfoMapper's, in this order. */
  readonly tabs?: readonly CatalogTab[];
  /** Where the module is on: its tabs show only when a workspace in scope has it on (none: always). */
  readonly on?: (workspace: CatalogWorkspace) => boolean;
  /** Its items of one workspace (none where the module is off), each kind in its model order. */
  readonly items?: (snapshot: WorkspaceSnapshot<ModuleTable>) => CatalogItem[];
  /** Its kinds' details in the drawer (S39-04); null for a kind that is not its own. */
  readonly details?: (snapshot: WorkspaceSnapshot<ModuleTable>, item: CatalogItem, input: DetailsInput) => CatalogDetails | null;
  /** The documents that include the item, only those the viewer sees in InfoMapper (none without a role). */
  readonly documentsIncluding?: (state: DocumentState<ModuleTable>, item: CatalogItem, viewer: CatalogViewer) => CatalogDocument[];
  /** Slice 40 (§ 2.3): the documents that include any of these entities or tables, by `documentsIncluding`'s rule. */
  readonly documentsIncludingAnchors?: (state: DocumentState<ModuleTable>, anchors: CatalogAnchors, viewer: CatalogViewer) => CatalogDocument[];
  /** Slice 40 (Q3): its mappings onto attributes, for the requirement index and the lineage; none where it is off. */
  readonly feeds?: (snapshot: WorkspaceSnapshot<ModuleTable>) => AttributeFeeds;
  /** Slice 40 (C3, C5): its kinds in the lineage, looked up once per workspace. */
  readonly lineage?: (snapshot: WorkspaceSnapshot<ModuleTable>) => LineageKinds;
}
