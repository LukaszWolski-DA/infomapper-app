// Where each help topic's "Open in example" goes (slice 48, step 3a; fix/help-1-content, step 4): a canvas of the example
// with its object selected and centred by slice 47's arrivals (`?map=`, `?ext=cube_mapping:`, `?row=`, `?entity=`,
// `?rel=`, `?card=source:`; slice 50: `?system=`, `?row=` for a column) or nothing selected; the workspace home on a tab; a project's home; the example's catalog with
// an item open. And the words under the button ("on the canvas …, with … selected", "on its Baselines tab", …). Read from the committed seed on the server; a key the
// seed lacks throws (the help test reads every topic's).

import { compareDialogKey } from "@/domain/baseline/names";
import { EXAMPLE_OVERVIEW_PLACE, HELP_TOPICS, type HelpCatalogItem, type HelpCatalogPlace, type HelpTarget, type HelpTopic } from "@/domain/help/topics";
import seed from "./example-db.json";
import { EXAMPLE_IDS, exampleId } from "./ids";

/** A topic's place in the example: its address and the words that say where it opens. */
export interface HelpPlace {
  href: string;
  /** "on its overview", "on the canvas {name}" or "on the canvas {name}, with {object} selected". */
  where: string;
}

const must = <T>(row: T | undefined, what: string): T => {
  if (!row) throw new Error(`The example has no ${what}.`);
  return row;
};
const entityName = (id: string) => must(seed.entity.find((e) => e.id === id), `entity ${id}`).name;
const attributeLabel = (id: string) => {
  const a = must(seed.attribute.find((x) => x.id === id), `attribute ${id}`);
  return `${entityName(a.entity_id)}.${a.name}`;
};

/** The object's id, its arrival parameter and its words. */
function target(select: HelpTarget): { query: string; words: string } {
  const id = exampleId(select.key);
  switch (select.t) {
    case "map": {
      const m = must(seed.mapping.find((x) => x.id === id), `mapping ${select.key}`);
      const input = must(seed.mapping_input.find((i) => i.mapping_id === id && i.sort_order === 0), `input of ${select.key}`);
      const column = must(seed.source_column.find((c) => c.id === input.source_column_id), `column of ${select.key}`);
      const table = must(seed.source_table.find((t) => t.id === column.source_table_id), `table of ${select.key}`);
      return { query: `map=${id}`, words: `${table.name}.${column.name} → ${attributeLabel(m.attribute_id)}` };
    }
    case "cmap": {
      const m = must(seed.cube_mapping.find((x) => x.id === id), `dimensional mapping ${select.key}`);
      return { query: `ext=cube_mapping:${id}`, words: `the mapping into ${attributeLabel(m.attribute_id)}` };
    }
    case "attr":
      return { query: `row=${id}`, words: attributeLabel(id) };
    case "entity":
      return { query: `entity=${id}`, words: entityName(id) };
    case "rel": {
      const r = must(seed.relationship.find((x) => x.id === id), `relationship ${select.key}`);
      // a role names it; without one, its sentence (slice 51, D-T5: "the relationship Customer rents Rental")
      return { query: `rel=${id}`, words: `the relationship ${r.from_role ?? `${entityName(r.from_entity_id)} ${r.label} ${entityName(r.to_entity_id)}`}` };
    }
    case "table": {
      const t = must(seed.source_table.find((x) => x.id === id), `source table ${select.key}`);
      return { query: `card=source:${id}`, words: `the table ${t.name}` };
    }
    // slice 50: a source system's panel (slice 7b's arrival) and a source column's row on its table's card (slice 47's)
    case "system": {
      const x = must(seed.source_system.find((r) => r.id === id), `source system ${select.key}`);
      return { query: `system=${id}`, words: `the system ${x.name}` };
    }
    case "column": {
      const c = must(seed.source_column.find((r) => r.id === id), `source column ${select.key}`);
      const t = must(seed.source_table.find((r) => r.id === c.source_table_id), `table of ${select.key}`);
      return { query: `row=${id}`, words: `the column ${t.name}.${c.name}` };
    }
    // slice 55: a requirement, selected and its card shown (slice 47's arrival)
    case "req": {
      const r = must(seed.requirement.find((x) => x.id === id), `requirement ${select.key}`);
      return { query: `req=${id}`, words: r.key };
    }
    // slice 56 (D-T5): a frame and a note of the canvas, by the canvas page's own arrivals
    case "frame": {
      const f = must(seed.frame.find((x) => x.id === id), `frame ${select.key}`);
      return { query: `frame=${id}`, words: `the frame ${f.name}` };
    }
    case "note": {
      const n = must(seed.note.find((x) => x.id === id), `note ${select.key}`);
      const card = n.pin_canvas_item_id ? seed.canvas_item.find((i) => i.id === n.pin_canvas_item_id) : undefined;
      const on = card?.entity_id ? entityName(card.entity_id) : card?.source_table_id ? must(seed.source_table.find((t) => t.id === card.source_table_id), "pinned table").name : null;
      return { query: `note=${id}`, words: on ? `the note on ${on}` : "the note" };
    }
  }
}

const WS = EXAMPLE_IDS.workspace;
/** The workspace home's tabs a place may name, with their words. */
const HOME_TABS = {
  overview: { query: "", words: "on its workspace home" },
  docs: { query: "?tab=docs", words: "on its Documentation tab" },
  baselines: { query: "?tab=baselines", words: "on its Baselines tab" },
  // slice 51 (C11): the workspace's conventions (D-78)
  conventions: { query: "?tab=conventions", words: "on its Metadata conventions tab" },
  // slice 59 (D-S5, D-T2): chapter K's People and Settings
  people: { query: "?tab=people", words: "on its People tab" },
  settings: { query: "?tab=settings", words: "on its Settings tab" },
} as const;

/**
 * Slice 58 (D-T2): an item of the example's catalog, by its kind and seed key: its reference in the catalog's address
 * (`{kind}:{workspace}:{id}`, InfoCatalog's `itemRefText`) and its words. This layer may not import the module (AD-33), so
 * the help test reads every place back through the catalog's own `stateOf`.
 */
function catalogItem(item: HelpCatalogItem): { ref: string; words: string } {
  const id = exampleId(item.key);
  const live = <R extends { id: string; deleted_at: string | null }>(rows: readonly R[], what: string) => must(rows.find((r) => r.id === id && r.deleted_at === null), `${what} ${item.key}`);
  const words = ((): string => {
    switch (item.kind) {
      case "entity":
        return live(seed.entity, "entity").name;
      case "attribute":
        live(seed.attribute, "attribute");
        return attributeLabel(id);
      case "concept":
        return `the concept ${live(seed.concept, "concept").name}`;
      case "source_system":
        return `the system ${live(seed.source_system, "source system").name}`;
      case "source_table":
        return `the table ${live(seed.source_table, "source table").name}`;
      case "source_column": {
        const c = live(seed.source_column, "source column");
        return `the column ${must(seed.source_table.find((t) => t.id === c.source_table_id), `table of ${item.key}`).name}.${c.name}`;
      }
    }
  })();
  return { ref: `${item.kind}:${WS}:${id}`, words };
}

/** Slice 58 (D-T2): the example's catalog: an item open, a query searched, or the lineage table from an item. */
function catalogPlace(place: HelpCatalogPlace): HelpPlace {
  // the references as the catalog writes them (`:` unescaped); a query escaped
  const parts = [`org=${EXAMPLE_IDS.organization}`];
  if (place.q) parts.push(`q=${encodeURIComponent(place.q)}`);
  const start = place.table && catalogItem(place.table.start);
  if (start) parts.push("tab=lineage", `start=${start.ref}`);
  const item = place.item && catalogItem(place.item);
  if (item) parts.push(`item=${item.ref}`);
  const href = `/catalog?${parts.join("&")}`;
  if (start) return { href, where: `in its catalog's lineage table, from ${start.words}` };
  if (item) return { href, where: `in its catalog, with ${item.words} open` };
  if (place.q) return { href, where: `in its catalog, with «${place.q}» searched` };
  throw new Error("A catalog place names an item, a query or the lineage table.");
}

/** A canvas's place: its address in its "Learn: …" project, and its name. */
function canvasPlace(key: string): { path: string; name: string } {
  const canvasId = exampleId(`canvas:${key}`);
  const canvas = must(seed.canvas.find((c) => c.id === canvasId), `canvas ${key}`);
  const link = must(seed.project_canvas.find((l) => l.canvas_id === canvasId), `project of the canvas ${key}`);
  return { path: `/w/${WS}/p/${link.project_id}/c/${canvasId}`, name: canvas.name };
}

/** A topic's place: a canvas (with its object, if it names one), the workspace home on a tab, a project's home, the catalog. */
export function helpPlace(topic: HelpTopic): HelpPlace {
  const open = topic.open;
  if ("home" in open && "compare" in open) {
    const id = exampleId(open.compare);
    const b = must(seed.baseline.find((x) => x.id === id), `baseline ${open.compare}`);
    return { href: `/w/${WS}${HOME_TABS.baselines.query}&dialog=${compareDialogKey(id)}`, where: `on its Baselines tab, with Compare “${b.name}” open` };
  }
  if ("home" in open) {
    const tab = HOME_TABS[open.home];
    return { href: `/w/${WS}${tab.query}`, where: tab.words };
  }
  if ("project" in open) {
    const id = exampleId(`project:${open.project}`);
    const project = must(seed.project.find((p) => p.id === id), `project ${open.project}`);
    return { href: `/w/${WS}/p/${id}`, where: `on the project home of ${project.name}` };
  }
  // slice 57 (D-S6, D-T3): a document's pages or its editor, a section selected by `?section=`
  if ("document" in open) {
    const id = exampleId(open.document);
    const doc = must(seed.document_definition.find((d) => d.id === id && d.deleted_at === null), `document ${open.document}`);
    if (open.section && !doc.sections.some((s) => s.type === open.section!.type)) throw new Error(`The example's document ${open.document} has no section ${open.section.type}.`);
    if (open.view === "pages") return { href: `/w/${WS}/d/${id}/view`, where: `on the pages of “${doc.name}”` };
    if (!open.section) return { href: `/w/${WS}/d/${id}`, where: `in the editor of “${doc.name}”` };
    return { href: `/w/${WS}/d/${id}?section=${open.section.type}`, where: `in the editor of “${doc.name}”, with ${open.section.name} selected` };
  }
  if ("catalog" in open) return catalogPlace(open.catalog);
  const { path, name } = canvasPlace(open.canvas);
  // slice 53 (D-H7, D-T6): the bus matrix opened over the canvas, on the whole screen
  if (open.dialog) return { href: `${path}?dialog=${open.dialog}`, where: `on the canvas ${name}, with the Bus matrix open` };
  if (!open.select) return { href: path, where: open.canvas === "overview" ? "on its overview" : `on the canvas ${name}` };
  const t = target(open.select);
  return { href: `${path}?${t.query}`, where: `on the canvas ${name}, with ${t.words} selected` };
}

export { EXAMPLE_OVERVIEW_PLACE };

let places: Readonly<Record<string, HelpPlace>> | null = null;
/** Every topic's place, by the topic's id, and the example's overview (`EXAMPLE_OVERVIEW_PLACE`); made once. */
export function helpPlaces(): Readonly<Record<string, HelpPlace>> {
  return (places ??= {
    ...Object.fromEntries(HELP_TOPICS.map((t) => [t.id, helpPlace(t)])),
    [EXAMPLE_OVERVIEW_PLACE]: { href: canvasPlace("overview").path, where: "on its overview" },
  });
}
