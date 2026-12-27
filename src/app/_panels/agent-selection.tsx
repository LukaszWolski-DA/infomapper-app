"use client";

// The canvas's selection as elements of the model, for the chat «Ask the agent» (slice 70, Q5): kinds, ids and names as the
// agent's tools have them. A frame stands for its cards; a note, a label and a bundle are no selection of the model.

import { useContext, useEffect } from "react";
import { useModules } from "@/app/_components/modules";
import { CanvasUiCtx, type CanvasUiApi } from "@/canvas/context";
import type { Selection } from "@/canvas/line-data";
import { moduleEntityKind, moduleObject } from "@/compose/agent-subject";
import type { SubjectElement } from "@/domain/chat/subject";
import type { Uuid } from "@/domain/ids";
import { agentSelection } from "@/ui/agent-selection";
import type { ModuleView } from "@/ui/modules";
import { usePanel, type PanelContext } from "./inspector";

type Card = { readonly id: Uuid; readonly kind: "ent" | "src"; readonly targetId: Uuid };

export function selectedElements(sel: Selection, { ix, rx }: Pick<PanelContext, "ix" | "rx">, cards: readonly Card[], modules: ModuleView, frameView: CanvasUiApi["frameView"]): SubjectElement[] {
  if (!sel) return [];
  const entity = (id: Uuid): SubjectElement[] => {
    const e = ix.entity.get(id);
    return e ? [{ kind: moduleEntityKind(modules, id) ?? "entity", id, name: e.name }] : [];
  };
  const table = (id: Uuid): SubjectElement[] => {
    const t = ix.table.get(id);
    return t ? [{ kind: "source_table", id, name: t.name }] : [];
  };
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
  const requirement = (id: Uuid) => {
    const r = rx.byId.get(id);
    return named("requirement", id, r && `${r.key} ${r.name}`);
  };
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

/** Offers the selection to the page's reporter; draws nothing. */
export function AgentSelection({ cards }: { cards: readonly Card[] }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const modules = useModules();
  const { ix, rx } = p;
  const { selection, layoutKey } = ui;
  useEffect(
    () => agentSelection.offer(() => selectedElements(selection, { ix, rx }, cards, modules, ui.frameView)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ui` changes with every canvas state; the frames' cards with `layoutKey`
    [selection, layoutKey, ix, rx, cards, modules],
  );
  return null;
}
