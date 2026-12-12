// The help's example, chapter F (slice 56, Help 4b; D-F1, D-F3, D-S3, D-S4, D-S6, D-T1 to D-T3): the canvas's working
// layer. `addExampleWorkingLayer` (8 December, before the sign-off): the frames on Topic: Frames (Fleet, BOOKING with BIKE
// from FLEET on purpose, Later collapsed around Station Status and STATION_STATUS), the two notes on Topic: Canvas notes
// (Alex's on Rental, open and pinned; Sam's free and resolved) and the label BIKE-12 on Bike.purchase_date.
// `addExampleLiveCanvas` (9 December, after Alex added Customer.phone, before the hand-over): the label GDPR-3 on Customer's
// email and phone, the mappings into them and the columns CUSTOMER.EMAIL and PHONE, pinned to Learn: F Canvas, and its live
// canvas made by the app's own `openLiveCanvas` with a fixed context, put after Topic: Labels in the project's tabs.

import { openLiveCanvas } from "@/domain/commands/live";
import { cardHeightFor } from "@/domain/model/card-size";
import { FREE_FRAME_COLORS, frameAround } from "@/domain/model/frames";
import { NOTE_WIDTH } from "@/domain/model/notes";
import { plainTextPair } from "@/domain/model/plain-text";
import type { Frame, Label, LabelLink, Note } from "@/domain/types";
import type { DevDb } from "../local/schema";
import { EXAMPLE_CANVAS_AT, EXAMPLE_IDS, EXAMPLE_LIVE_CANVAS, EXAMPLE_PEOPLE, exampleId, type ExampleCanvas } from "./ids";
import { ADDED_AFTER_SIGN_OFF, ATTRIBUTES, EXAMPLE_CANVAS_LAYOUT, std, TABLES } from "./seed";

const WS = EXAMPLE_IDS.workspace;
const ALEX = EXAMPLE_PEOPLE.alex.id;
const SAM = EXAMPLE_PEOPLE.sam.id;
const id = exampleId;

/** A card's box on its canvas, its height by the app's rule from its rows as they stood on 8 December. */
function cardBox(canvas: ExampleCanvas, card: `entity:${string}` | `table:${string}`) {
  const [kind, key] = card.split(":") as ["entity" | "table", string];
  const layout = EXAMPLE_CANVAS_LAYOUT[canvas];
  const xy = (kind === "entity" ? layout.entities : layout.tables)?.[key];
  if (!xy) throw new Error(`Example: no card ${card} on ${canvas}`);
  const rows = kind === "entity" ? ATTRIBUTES[key]!.length : TABLES.find((t) => t[0] === key)![6].length;
  return { x: xy[0], y: xy[1], width: 256, height: cardHeightFor(rows) };
}

/** The frames of Topic: Frames (F1, D-F3, D-S6), each around its cards with the app's padding (`frameAround`). */
export const EXAMPLE_FRAMES: readonly {
  key: string;
  name: string;
  kind: Frame["kind"];
  ref?: string;
  color?: string;
  collapsed?: true;
  cards: readonly (`entity:${string}` | `table:${string}`)[];
}[] = [
  { key: "fleet", name: "Fleet", kind: "concept", ref: "concept:fleet", cards: ["entity:bikemodel", "entity:bike"] },
  // BIKE is FLEET's: the frame lists it under "Doesn't belong here" (a deliberate gap, D-F3)
  { key: "booking", name: "BOOKING", kind: "source_system", ref: "system:BOOKING", cards: ["table:bike", "table:customer", "table:rental"] },
  // D-S6: collapsed, its block bundles Station Status's relationship and STATION_STATUS's two drafts to Station
  { key: "later", name: "Later", kind: "free", color: FREE_FRAME_COLORS[0], collapsed: true, cards: ["entity:stationstatus", "table:station_status"] },
];
const FRAMES_CANVAS: ExampleCanvas = "frames";

/** The notes of Topic: Canvas notes (F2): Alex's pinned below Rental's card, Sam's free below Station's. */
export const EXAMPLE_NOTES = {
  canvas: "canvasnotes" as ExampleCanvas,
  open: { key: "note:rental", text: "Ask Finance: does a cancelled rental still count in revenue?", card: "entity:rental" as const },
  resolved: { key: "note:stations", text: "Station names checked with the operations team.", card: "entity:station" as const },
};

/** The labels (F3, D-S4: a label is its name only) and what each marks, by the rows' keys. */
export const EXAMPLE_LABELS = {
  bike: { key: "label:BIKE-12", name: "BIKE-12", at: EXAMPLE_CANVAS_AT.bikeLabel, links: ["attribute:bike.purchase_date"] },
  gdpr: {
    key: "label:GDPR-3",
    name: "GDPR-3",
    at: EXAMPLE_CANVAS_AT.gdprLabel,
    links: [
      "attribute:customer.email",
      ADDED_AFTER_SIGN_OFF.attribute,
      "mapping:customer.EMAIL>customer.email",
      ADDED_AFTER_SIGN_OFF.mapping,
      "column:customer.EMAIL",
      "column:customer.PHONE",
    ],
    /** The project it is pinned to. */
    pinnedTo: "f",
  },
} as const;

function addLabel(db: DevDb, spec: { key: string; name: string; at: string; links: readonly string[] }): void {
  const label: Label = { ...std(spec.key, ALEX, spec.at), name: spec.name, name_key: spec.name.toLowerCase() };
  db.label.push(label);
  for (const target of spec.links) {
    const kind = target.slice(0, target.indexOf(":"));
    const link: LabelLink = {
      ...std(`label-link:${spec.name}>${target}`, ALEX, spec.at),
      label_id: label.id,
      entity_id: kind === "entity" ? id(target) : null,
      attribute_id: kind === "attribute" ? id(target) : null,
      mapping_id: kind === "mapping" ? id(target) : null,
      source_table_id: kind === "table" ? id(target) : null,
      source_column_id: kind === "column" ? id(target) : null,
    };
    db.label_link.push(link);
  }
}

/** 8 December, before the sign-off: the frames, the notes and BIKE-12. */
export function addExampleWorkingLayer(db: DevDb): void {
  const canvasId = EXAMPLE_IDS.canvas(FRAMES_CANVAS);
  for (const f of EXAMPLE_FRAMES) {
    const box = frameAround(f.cards.map((c) => cardBox(FRAMES_CANVAS, c)));
    const frame: Frame = {
      ...std(`frame:${FRAMES_CANVAS}:${f.key}`, ALEX, EXAMPLE_CANVAS_AT.frames),
      canvas_id: canvasId,
      name: f.name,
      kind: f.kind,
      concept_id: f.kind === "concept" ? id(f.ref!) : null,
      source_system_id: f.kind === "source_system" ? id(f.ref!) : null,
      color: f.color ?? null,
      ...box,
      collapsed: f.collapsed ?? false,
    };
    db.frame.push(frame);
    for (const c of f.cards) {
      const card = db.canvas_item.find((i) => i.id === id(`card:${FRAMES_CANVAS}:${c}`));
      if (!card) throw new Error(`Example: no card ${c} on ${FRAMES_CANVAS}`);
      card.frame_id = frame.id;
    }
  }

  const { canvas, open, resolved } = EXAMPLE_NOTES;
  const note = (key: string, text: string, by: string, place: Pick<Note, "pin_canvas_item_id" | "x" | "y">, more: Partial<Note>): Note => {
    const body = plainTextPair(text);
    return {
      ...std(key, by, EXAMPLE_CANVAS_AT.notes),
      canvas_id: EXAMPLE_IDS.canvas(canvas),
      body_html: body.html,
      body_text: body.text,
      color: "yellow",
      status: "open",
      resolved_at: null,
      resolved_by: null,
      width: NOTE_WIDTH.initial,
      pin_frame_id: null,
      frame_id: null,
      ...place,
      ...more,
    };
  };
  // pinned: its x, y are the offset from the card, here 40 px below it
  const rental = cardBox(canvas, open.card);
  db.note.push(note(open.key, open.text, ALEX, { pin_canvas_item_id: id(`card:${canvas}:${open.card}`), x: 0, y: rental.height + 40 }, {}));
  const station = cardBox(canvas, resolved.card);
  db.note.push(
    note(resolved.key, resolved.text, SAM, { pin_canvas_item_id: null, x: station.x, y: station.y + station.height + 40 }, {
      color: "green",
      status: "resolved",
      resolved_at: EXAMPLE_CANVAS_AT.resolved,
      resolved_by: SAM,
      version: 2,
      updated_at: EXAMPLE_CANVAS_AT.resolved,
      updated_by: SAM,
    }),
  );

  addLabel(db, EXAMPLE_LABELS.bike);
}

/** 9 December, after Customer.phone: GDPR-3, its pin and its live canvas (D-T2). */
export function addExampleLiveCanvas(db: DevDb): void {
  const { gdpr } = EXAMPLE_LABELS;
  addLabel(db, gdpr);
  const projectId = EXAMPLE_IDS.project(gdpr.pinnedTo);
  const labelId = id(gdpr.key);
  db.project_pinned_label.push({ project_id: projectId, label_id: labelId, workspace_id: WS });

  const live = <T extends { workspace_id: string; deleted_at?: string | null }>(rows: readonly T[]) => rows.filter((r) => r.workspace_id === WS && !r.deleted_at);
  let n = 0;
  const canvasKey = `canvas:${EXAMPLE_LIVE_CANVAS.key}`;
  // the command's first id is the canvas's; the others are its cards' and frames'
  const ctx = { actorId: ALEX, now: EXAMPLE_CANVAS_AT.live, newId: () => id(n++ === 0 ? canvasKey : `live:${EXAMPLE_LIVE_CANVAS.key}:${n - 1}`) };
  const workspace = db.workspace.find((w) => w.id === WS)!;
  const access = { workspace, member: db.workspace_member.find((m) => m.workspace_id === WS && m.user_id === ALEX)! };
  const opened = openLiveCanvas(
    ctx,
    access,
    {
      entities: live(db.entity),
      attributes: live(db.attribute),
      sourceTables: live(db.source_table),
      sourceColumns: live(db.source_column),
      mappings: live(db.mapping),
      mappingInputs: live(db.mapping_input),
      concepts: live(db.concept),
      sourceSystems: live(db.source_system),
      labels: live(db.label),
      labelLinks: live(db.label_link),
      canvases: live(db.canvas),
      canvasItems: live(db.canvas_item),
      frames: live(db.frame),
      notes: live(db.note),
      project: db.project.find((p) => p.id === projectId)!,
      projectLinks: db.project_canvas.filter((l) => l.workspace_id === WS),
    },
    { labelId, projectId },
  );
  if (!opened.ok) throw new Error(`Example: the live canvas of ${gdpr.name}: ${opened.error.message}`);
  if (opened.value.canvasId !== id(canvasKey)) throw new Error("Example: the live canvas did not get its key's id");
  for (const w of opened.writeSet.writes) {
    if (w.kind !== "insert") throw new Error(`Example: openLiveCanvas wrote a ${w.kind}`);
    (db[w.table as keyof DevDb] as unknown[]).push(w.row);
  }
  // its tab after Topic: Labels (F4 after F3): the project's links numbered again in that order
  const links = db.project_canvas.filter((l) => l.project_id === projectId).sort((a, b) => a.sort_order - b.sort_order);
  const liveLink = links.find((l) => l.canvas_id === id(canvasKey))!;
  const ordered = links.filter((l) => l !== liveLink);
  ordered.splice(ordered.findIndex((l) => l.canvas_id === EXAMPLE_IDS.canvas(EXAMPLE_LIVE_CANVAS.after)) + 1, 0, liveLink);
  ordered.forEach((l, i) => (l.sort_order = i));
}
