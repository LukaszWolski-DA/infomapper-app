// What the chat «Ask the agent» is told of a canvas (slice 70, Q5): the selected elements, and the cards on it, as kinds, ids
// and names as the agent's tools have them. A frame stands for its cards; a note, a label and a bundle are no elements of the
// model. Pure.

import type { CanvasUiApi } from "@/canvas/context";
import type { Selection } from "@/canvas/line-data";
import { moduleEntityKind, moduleObject } from "@/compose/agent-subject";
import type { SubjectElement } from "@/domain/chat/subject";
import { compareText } from "@/domain/export/order";
import type { Uuid } from "@/domain/ids";
import type { ModuleView } from "@/ui/modules";
import type { PanelContext } from "./inspector";

type Indexes = Pick<PanelContext, "ix" | "rx">;
export type AgentCard = { readonly id: Uuid; readonly kind: "ent" | "src"; readonly targetId: Uuid };


/** What a card shows, as an element of the model; nothing for one the model does not hold. */
function cardElements({ ix, rx }: Indexes, modules: ModuleView) {
  const entity = (id: Uuid): SubjectElement[] => {
    const e = ix.entity.get(id);
    return e ? [{ kind: moduleEntityKind(modules, id) ?? "entity", id, name: e.name }] : [];
  };
  const table = (id: Uuid): SubjectElement[] => {
    const t = ix.table.get(id);
    return t ? [{ kind: "source_table", id, name: t.name }] : [];
  };
  const requirement = (id: Uuid): SubjectElement[] => {
    const r = rx.byId.get(id);
    return r ? [{ kind: "requirement", id, name: `${r.key} ${r.name}` }] : [];
  };
  return { entity, table, requirement };
}

/** Entities and a module's first, then source tables, then requirements. */
const cardRank = (kind: string) => (kind === "requirement" ? 2 : kind === "source_table" ? 1 : 0);

/**
 * The cards of the open canvas, those in a collapsed frame too, never their rows: by kind, name and id, so that the same
 * canvas always gives the same block, wherever its cards stand. `placed`: whether a requirement has a card on it.
 */
export function canvasElements(indexes: Indexes, cards: readonly AgentCard[], placed: (requirementId: Uuid) => boolean, modules: ModuleView): SubjectElement[] {
  const { entity, table, requirement } = cardElements(indexes, modules);
  return [
    ...cards.flatMap((c) => (c.kind === "ent" ? entity(c.targetId) : table(c.targetId))),
    ...[...indexes.rx.byId.keys()].filter(placed).flatMap(requirement),
  ].sort((a, b) => cardRank(a.kind) - cardRank(b.kind) || compareText(a.name, b.name) || compareText(a.id, b.id));
}

export function selectedElements(sel: Selection, { ix, rx }: Indexes, cards: readonly AgentCard[], modules: ModuleView, frameView: CanvasUiApi["frameView"]): SubjectElement[] {
  if (!sel) return [];
  const { entity, table, requirement } = cardElements({ ix, rx }, modules);
  const attributeName = (id: Uuid) => {
    const a = ix.attribute.get(id);
    return a ? `${ix.entity.get(a.entity_id)?.name ?? "?"}.${a.name}` : null;
  };
  const columnName = (id: Uuid) => {
    const c = ix.column.get(id);
    return c ? `${ix.table.get(c.source_table_id)?.name ?? "?"}.${c.name}` : null;
  };
  const named = (kind: string, id: Uuid, name: string | null | undefined): SubjectElement[] => (name ? [{ kind, id, name }] : []);
  const frame = (id: Uuid) => (frameView(id)?.members ?? []).flatMap((m) => (m.kind === "ent" ? entity(m.targetId) : table(m.targetId)));
  switch (sel.t) {
    case "card": {
      const card = cards.find((c) => c.id === sel.id);
      return card ? (card.kind === "ent" ? entity(card.targetId) : table(card.targetId)) : [];
    }
    case "row": {
      const attribute = attributeName(sel.id);
      return attribute ? named("attribute", sel.id, attribute) : named("source_column", sel.id, columnName(sel.id));
    }
    case "multi":
      return sel.keys.flatMap((key) => {
        const id = key.slice(key.indexOf(":") + 1);
        if (key.startsWith("entity:")) return entity(id);
        if (key.startsWith("source:")) return table(id);
        return key.startsWith("frame:") ? frame(id) : key.startsWith("req:") ? requirement(id) : [];
      });
    case "frame":
      return frame(sel.id);
    case "map": {
      const m = ix.mapping.get(sel.id);
      if (!m) return [];
      const inputs = ix.model.mappingInputs.filter((i) => i.mapping_id === m.id && i.deleted_at === null).flatMap((i) => columnName(i.source_column_id) ?? []);
      return named("mapping", m.id, `${inputs.join(", ") || "?"} → ${attributeName(m.attribute_id) ?? "?"}`);
    }
    case "rel": {
      const r = ix.model.relationships.find((x) => x.id === sel.id);
      return named("relationship", sel.id, r && `${ix.entity.get(r.from_entity_id)?.name ?? "?"} → ${ix.entity.get(r.to_entity_id)?.name ?? "?"}`);
    }
    case "req":
      return requirement(sel.id);
    case "ext": {
      const object = moduleObject(modules, sel.kind, sel.id);
      return object ? named(object.kind, sel.id, `${object.inputs.map((i) => attributeName(i) ?? "?").join(", ") || "?"} → ${attributeName(object.target) ?? "?"}`) : [];
    }
    case "element":
      if (sel.kind === "entity") return entity(sel.id);
      if (sel.kind === "source_table") return table(sel.id);
      if (sel.kind === "attribute") return named("attribute", sel.id, attributeName(sel.id));
      if (sel.kind === "source_column") return named("source_column", sel.id, columnName(sel.id));
      return named("source_system", sel.id, ix.model.sourceSystems.find((s) => s.id === sel.id)?.name);
    default:
      return [];
  }
}
