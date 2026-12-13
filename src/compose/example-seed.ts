// The help's example "Example – Bike rental" (slice 48, H5.1, H5.4, AD-46 as proposed): one model, the same for everyone,
// defined in the repository and changed only by slices, never in the app. `buildExample` joins InfoMapper's part
// (`addExampleModel`, the rows as they stood at the sign-off), InfoCube's (`addExampleStar`), the baseline "Stage 1
// sign-off" (`addExampleBaseline`), what came after it (`addExampleLaterChanges`, slice 50), the baseline "Hand-over to
// developers" after that (slice 55),
// InfoDocumenter's documents (`addExampleDocument`: on Stage 1, on the live model and on the hand-over, slice 57) and InfoCatalog's entries (`addExampleCatalog`) into the rows of one data file and checks them by the local
// adapter's rules; `npm run example:build` writes the rows to `src/data/example/example-db.json` and the baseline's content
// to `src/data/example/example-baselines.json`, which the app reads (step 2b; fix/help-1-content, Q4), and
// `tests/example-seed.test.ts` fails when either file is not what the builder makes now.

import { EXAMPLE_BASELINE, EXAMPLE_HANDOVER, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId } from "@/data/example/ids";
import { addExampleLaterChanges } from "@/data/example/later";
import { addExampleModel } from "@/data/example/seed";
import { addExampleLiveCanvas, addExampleWorkingLayer } from "@/data/example/working-layer";
import { emptyDb, findViolation } from "@/data/local/schema";
import { baselineSummary, type BaselineContent } from "@/domain/baseline/content";
import { baselineNameKey } from "@/domain/baseline/names";
import { SNAPSHOT_SCHEMA } from "@/domain/baseline/upgrade";
import type { Baseline } from "@/domain/types";
import { addExampleStar } from "@/modules/infocube/data/example";
import { addExampleDocument } from "@/modules/infodocumenter/data/example";
import { addExampleCatalog } from "@/modules/infocatalog/data/example";
import { baselineContentOfRows } from "./baselines";
import { DOCUMENT_SECTION_KINDS } from "./documents";
import { STORE_SCHEMA, type ComposedDb } from "./tables";

/** Where the committed example lives, from the repository's root. */
export const EXAMPLE_DB_FILE = "src/data/example/example-db.json";
/** Where its baselines' contents live (fix/help-1-content, Q4): `{ [baselineId]: content }`. */
export const EXAMPLE_BASELINES_FILE = "src/data/example/example-baselines.json";

/** The example's rows and its baselines' contents. */
export interface ExampleBuild {
  db: ComposedDb;
  baselines: Readonly<Record<string, BaselineContent>>;
}

/** A baseline of the example: its key, name, note and time (`EXAMPLE_BASELINE`, `EXAMPLE_HANDOVER`). */
type ExampleBaselineSpec = { readonly key: string; readonly name: string; readonly note: string; readonly at: string };

/**
 * A baseline of the example, taken by Alex by the rule every baseline is taken with (`baselineContentOfRows`) from the rows
 * as they stand when it is called: "Stage 1 sign-off" (fix/help-1-content, B1; slice 50, F7) before the builder adds what
 * came after it (`addExampleLaterChanges`), "Hand-over to developers" (slice 55, D-T3) after that. No change event, as the
 * seed's other rows.
 */
export function addExampleBaseline(db: ComposedDb, spec: ExampleBaselineSpec = EXAMPLE_BASELINE): { row: Baseline; content: BaselineContent } {
  const now = baselineContentOfRows(db, EXAMPLE_IDS.workspace);
  if (!now) throw new Error("Example: no workspace for the baseline");
  // a copy: the later changes update some of these rows in place
  const content = structuredClone(now);
  const alex = EXAMPLE_PEOPLE.alex.id;
  const row: Baseline = {
    id: exampleId(spec.key),
    workspace_id: EXAMPLE_IDS.workspace,
    version: 1,
    created_at: spec.at,
    created_by: alex,
    updated_at: spec.at,
    updated_by: alex,
    deleted_at: null,
    name: spec.name,
    name_key: baselineNameKey(spec.name),
    note: spec.note,
    snapshot_schema: SNAPSHOT_SCHEMA,
    ...baselineSummary(content),
  };
  db.baseline.push(row);
  return { row, content };
}

/** The example: its rows, every table of the file (the empty ones included) in a fixed order, and its baselines' contents. */
export function buildExample(): ExampleBuild {
  const db: ComposedDb = {
    ...emptyDb(),
    cube_entity: [],
    cube_measure: [],
    cube_key: [],
    cube_mapping: [],
    cube_mapping_input: [],
    cube_attribute: [],
    document_definition: [],
    catalog_entry: [],
    catalog_editor: [],
  };
  addExampleModel(db);
  addExampleStar(db);
  // slice 56 (Help 4b): the frames, the notes and BIKE-12, before the sign-off
  addExampleWorkingLayer(db);
  const baseline = addExampleBaseline(db);
  // 9 December (slice 50): Alex's two model changes, BOOKING's and FLEET's re-imports, PURCHASED retired
  addExampleLaterChanges(db);
  // slice 56 (Help 4b, D-T2): GDPR-3 on Customer's email and phone (phone came on 9 December) and its live canvas
  addExampleLiveCanvas(db);
  // slice 55 (Help 4a, D-R2): the hand-over, after everything of 9 December
  const handover = addExampleBaseline(db, EXAMPLE_HANDOVER);
  // slice 57 (Help 4c, D-T1, D-T2): three documents, their canvases read from the baselines they are made from
  addExampleDocument(db, DOCUMENT_SECTION_KINDS.values(), { stage1: baseline.content, handover: handover.content });
  // after the baseline: catalog entries are no baseline content (flag "out")
  addExampleCatalog(db);
  const violation = findViolation(db, undefined, STORE_SCHEMA);
  if (violation) throw new Error(`The example breaks a rule: ${violation.table}: ${violation.detail}`);
  return { db, baselines: { [baseline.row.id]: baseline.content, [handover.row.id]: handover.content } };
}

/** The example's rows (`buildExample`'s). */
export const buildExampleDb = (): ComposedDb => buildExample().db;

/** The committed file's text: the rows as JSON, two spaces, a final new line. */
export const exampleDbText = (db: ComposedDb = buildExampleDb()): string => `${JSON.stringify(db, null, 2)}\n`;

/** The committed baselines' text, the same way. */
export const exampleBaselinesText = (baselines: ExampleBuild["baselines"] = buildExample().baselines): string => `${JSON.stringify(baselines, null, 2)}\n`;
