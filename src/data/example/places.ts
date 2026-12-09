// Where each help topic's "Open in example" goes (slice 48, step 3a): the example's canvas by its key with, for a term, its
// object selected and centred by slice 47's arrivals (`?map=`, `?ext=cube_mapping:`, `?row=`, `?entity=`, `?rel=`), and
// the words under the button ("on the canvas …, with … selected"). Read from the committed seed on the server; a key the
// seed lacks throws (the help test reads every topic's).

import { HELP_TOPICS, type HelpTopic } from "@/domain/help/topics";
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
function target(select: NonNullable<HelpTopic["open"]["select"]>): { query: string; words: string } {
  const id = exampleId(select.key);
  switch (select.t) {
    case "map": {
      const m = must(seed.mapping.find((x) => x.id === id), `mapping ${select.key}`);
      const input = must(seed.mapping_input.find((i) => i.mapping_id === id), `input of ${select.key}`);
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
      return { query: `rel=${id}`, words: `the relationship ${r.from_role ?? r.label}` };
    }
  }
}

/** A topic's place: its canvas (in its "Learn: …" project) and its object, if it names one. */
export function helpPlace(topic: HelpTopic): HelpPlace {
  const canvasId = exampleId(`canvas:${topic.open.canvas}`);
  const canvas = must(seed.canvas.find((c) => c.id === canvasId), `canvas ${topic.open.canvas}`);
  const link = must(seed.project_canvas.find((l) => l.canvas_id === canvasId), `project of the canvas ${topic.open.canvas}`);
  const path = `/w/${EXAMPLE_IDS.workspace}/p/${link.project_id}/c/${canvasId}`;
  if (!topic.open.select) {
    return { href: path, where: topic.open.canvas === "overview" ? "on its overview" : `on the canvas ${canvas.name}` };
  }
  const t = target(topic.open.select);
  return { href: `${path}?${t.query}`, where: `on the canvas ${canvas.name}, with ${t.words} selected` };
}

let places: Readonly<Record<string, HelpPlace>> | null = null;
/** Every topic's place, by the topic's id (made once). */
export function helpPlaces(): Readonly<Record<string, HelpPlace>> {
  return (places ??= Object.fromEntries(HELP_TOPICS.map((t) => [t.id, helpPlace(t)])));
}
