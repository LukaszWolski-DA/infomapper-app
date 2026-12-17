// The naming rules' kinds and preset (slice 63, D-T3): InfoMapper's four kinds and InfoCube's two, joined here so that
// InfoMapper's code names no module. The box shows a module's kinds while the module is on in the workspace (D-S7 a);
// the preset «Data warehouse» always writes every kind, so turning InfoCube on later finds its rules set.

import type { DataStore } from "@/data";
import type { Uuid } from "@/domain/ids";
import { CORE_DATA_WAREHOUSE, type NamingRuleShape } from "@/domain/model/naming";
import { CORE_NAMING_KINDS, type NamingRuleKind, type Workspace, type WorkspaceModel } from "@/domain/types";
import { CUBE_DATA_WAREHOUSE, CUBE_NAMING_KINDS, cubeNamingKindOf } from "@/modules/infocube/domain/naming";
import type { CubeEntity } from "@/modules/infocube/domain/types";

/** The kinds a workspace's box shows and its instructions list, in order. */
export function namingKinds(workspace: Pick<Workspace, "infocube">): NamingRuleKind[] {
  return [...CORE_NAMING_KINDS, ...(workspace.infocube ? CUBE_NAMING_KINDS : [])];
}

/** The preset «Data warehouse» (N7, D-S7 a): every kind, InfoMapper's and InfoCube's. */
export const DATA_WAREHOUSE_PRESET: readonly NamingRuleShape[] = [...CORE_DATA_WAREHOUSE, ...CUBE_DATA_WAREHOUSE];

/**
 * A module's naming kind of each entity, read from the store for a write («Rename to …», D-T2): InfoCube's roles while it
 * is on and the model has dimensional entities; none otherwise.
 */
export async function storeNamingKindOf(
  store: DataStore,
  workspace: Pick<Workspace, "id" | "infocube">,
  model: Pick<WorkspaceModel, "entities">,
): Promise<((entityId: Uuid) => NamingRuleKind | null) | undefined> {
  if (!workspace.infocube || !model.entities.some((e) => e.model_level === "dimensional" && e.deleted_at === null)) return undefined;
  return cubeNamingKindOf((await store.modules.list(workspace.id, "cube_entity")) as CubeEntity[]);
}
