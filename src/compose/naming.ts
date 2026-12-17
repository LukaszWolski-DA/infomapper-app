// The naming rules' kinds and preset (slice 63, D-T3): InfoMapper's four kinds and InfoCube's two, joined here so that
// InfoMapper's code names no module. The box shows a module's kinds while the module is on in the workspace (D-S7 a);
// the preset «Data warehouse» always writes every kind, so turning InfoCube on later finds its rules set.

import { CORE_DATA_WAREHOUSE, type NamingRuleShape } from "@/domain/model/naming";
import { CORE_NAMING_KINDS, type NamingRuleKind, type Workspace } from "@/domain/types";
import { CUBE_DATA_WAREHOUSE, CUBE_NAMING_KINDS } from "@/modules/infocube/domain/naming";

/** The kinds a workspace's box shows and its instructions list, in order. */
export function namingKinds(workspace: Pick<Workspace, "infocube">): NamingRuleKind[] {
  return [...CORE_NAMING_KINDS, ...(workspace.infocube ? CUBE_NAMING_KINDS : [])];
}

/** The preset «Data warehouse» (N7, D-S7 a): every kind, InfoMapper's and InfoCube's. */
export const DATA_WAREHOUSE_PRESET: readonly NamingRuleShape[] = [...CORE_DATA_WAREHOUSE, ...CUBE_DATA_WAREHOUSE];
