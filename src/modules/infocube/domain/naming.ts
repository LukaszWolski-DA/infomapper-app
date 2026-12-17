// InfoCube's part of the naming rules (slice 63, D-T3): its two kinds of name, `fact` and `dimension`, their part of
// the preset «Data warehouse» (Title Case, N7) and a dimensional entity's kind from its role. InfoMapper's naming code
// never names them; the composition root joins them (`src/compose/naming.ts`).

import type { Uuid } from "@/domain/ids";
import type { NamingRuleShape } from "@/domain/model/naming";
import type { NamingRuleKind } from "@/domain/types";
import { cubeNamingKind } from "./checks";
import type { CubeEntity } from "./types";

export const CUBE_NAMING_KINDS = ["fact", "dimension"] as const satisfies readonly NamingRuleKind[];

export const CUBE_DATA_WAREHOUSE: readonly NamingRuleShape[] = [
  { kind: "fact", style: "title", max_length: null, pk_suffix: null, bk_suffixes: null },
  { kind: "dimension", style: "title", max_length: null, pk_suffix: null, bk_suffixes: null },
];

/** A dimensional entity's naming kind, from InfoCube's rows (an entity it has no row for: none). */
export function cubeNamingKindOf(cubeEntities: readonly Pick<CubeEntity, "entity_id" | "role" | "deleted_at">[]): (entityId: Uuid) => NamingRuleKind | null {
  const role = new Map(cubeEntities.filter((c) => c.deleted_at === null).map((c) => [c.entity_id, c.role]));
  return (entityId) => cubeNamingKind(role.get(entityId));
}
