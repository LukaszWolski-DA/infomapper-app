// What a module's things are to the agent (slice 70): InfoCube's facts and dimensions by their entity, and a dimensional mapping
// by what it reads and feeds. From the canvas page's own module rows (`ModuleView.data`), as the model checks read them. Pure.

import type { Uuid } from "@/domain/ids";
import type { ModuleView } from "@/ui/modules";
import { CHECK_MAPPING_KIND, type CubeCheckRows } from "@/modules/infocube/domain/checks";

const rowsOf = (view: ModuleView) => view.data.infocube as CubeCheckRows | undefined;

/** The agent's kind of an entity a module gives a role, else null. */
export const moduleEntityKind = (view: ModuleView, entityId: Uuid): string | null => rowsOf(view)?.cubeEntities.find((c) => c.entity_id === entityId && c.deleted_at === null)?.role ?? null;

/** The canvas's kind of the agent's dimensional mapping. */
export const MODULE_OBJECT_KINDS: Readonly<Record<string, string>> = { dimensional_mapping: CHECK_MAPPING_KIND };

export interface ModuleObject {
  kind: string;
  target: Uuid;
  inputs: Uuid[];
}
/** Every live object of the modules by id. */
export function moduleObjects(view: ModuleView): ReadonlyMap<Uuid, ModuleObject> {
  const rows = rowsOf(view);
  const all = new Map<Uuid, ModuleObject>((rows?.cubeMappings ?? []).filter((m) => m.deleted_at === null).map((m) => [m.id, { kind: "dimensional_mapping", target: m.attribute_id, inputs: [] }]));
  for (const i of [...(rows?.cubeMappingInputs ?? [])].sort((a, b) => a.sort_order - b.sort_order)) if (i.deleted_at === null) all.get(i.mapping_id)?.inputs.push(i.attribute_id);
  return all;
}

/** A module's object on the canvas, else null. */
export function moduleObject(view: ModuleView, kind: string, id: Uuid): ModuleObject | null {
  const rows = kind === CHECK_MAPPING_KIND ? rowsOf(view) : undefined;
  const m = rows?.cubeMappings.find((x) => x.id === id && x.deleted_at === null);
  if (!m) return null;
  const inputs = rows!.cubeMappingInputs.filter((i) => i.mapping_id === id && i.deleted_at === null).sort((a, b) => a.sort_order - b.sort_order);
  return { kind: "dimensional_mapping", target: m.attribute_id, inputs: inputs.map((i) => i.attribute_id) };
}
