// The help's example "Example – Bike rental" (slice 48, H5.1, H5.4, AD-46 as proposed): one model, the same for everyone,
// defined in the repository and changed only by slices, never in the app. `buildExample` joins InfoMapper's part
// (`addExampleModel`), InfoCube's (`addExampleStar`), the baseline "Stage 1 sign-off" (`addExampleBaseline`),
// InfoDocumenter's document on it (`addExampleDocument`) and InfoCatalog's entries (`addExampleCatalog`) into the rows of one data file and checks them by the local
// adapter's rules; `npm run example:build` writes the rows to `src/data/example/example-db.json` and the baseline's content
// to `src/data/example/example-baselines.json`, which the app reads (step 2b; fix/help-1-content, Q4), and
// `tests/example-seed.test.ts` fails when either file is not what the builder makes now.

import { EXAMPLE_BASELINE, EXAMPLE_IDS, EXAMPLE_PEOPLE, EXAMPLE_APPROVED_AT, exampleId } from "@/data/example/ids";
import { ADDED_AFTER_SIGN_OFF, addExampleModel, REWRITTEN_AFTER_SIGN_OFF } from "@/data/example/seed";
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

/**
 * The baseline "Stage 1 sign-off" (fix/help-1-content, B1): the content is the example's model now, by the rule every
 * baseline is taken with (`baselineContentOfRows`), minus Alex's two changes after it: without Customer.phone and its
 * mapping, and with Rental.status's mapping as Sam approved it: STATUS_CD its one input, its rule without the category
 * filter. No change event,
 * as the seed's other rows.
 */
export function addExampleBaseline(db: ComposedDb): { row: Baseline; content: BaselineContent } {
  const now = baselineContentOfRows(db, EXAMPLE_IDS.workspace);
  if (!now) throw new Error("Example: no workspace for the baseline");
  const content = structuredClone(now) as { -readonly [K in keyof BaselineContent]: BaselineContent[K] };
  const m = content.model;
  const phone = exampleId(ADDED_AFTER_SIGN_OFF.attribute);
  const phoneMapping = exampleId(ADDED_AFTER_SIGN_OFF.mapping);
  m.attributes = m.attributes.filter((a) => a.id !== phone);
  m.mappings = m.mappings.filter((x) => x.id !== phoneMapping);
  m.mappingInputs = m.mappingInputs.filter((i) => i.mapping_id !== phoneMapping);
  // the signed-off mapping read STATUS_CD alone: CODE's columns were added with the new rule
  const statusId = exampleId(REWRITTEN_AFTER_SIGN_OFF.mapping);
  m.mappingInputs = m.mappingInputs.filter((i) => i.mapping_id !== statusId || i.sort_order === 0);
  const status = m.mappings.find((x) => x.id === statusId);
  if (!status) throw new Error("Example: no Rental.status mapping");
  Object.assign(status, {
    rule_expression: REWRITTEN_AFTER_SIGN_OFF.rule,
    status: "approved",
    approved_by: EXAMPLE_PEOPLE.sam.id,
    approved_at: EXAMPLE_APPROVED_AT,
    version: 2,
    updated_at: EXAMPLE_APPROVED_AT,
    updated_by: EXAMPLE_PEOPLE.sam.id,
  });
  const alex = EXAMPLE_PEOPLE.alex.id;
  const row: Baseline = {
    id: exampleId(EXAMPLE_BASELINE.key),
    workspace_id: EXAMPLE_IDS.workspace,
    version: 1,
    created_at: EXAMPLE_BASELINE.at,
    created_by: alex,
    updated_at: EXAMPLE_BASELINE.at,
    updated_by: alex,
    deleted_at: null,
    name: EXAMPLE_BASELINE.name,
    name_key: baselineNameKey(EXAMPLE_BASELINE.name),
    note: EXAMPLE_BASELINE.note,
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
  const baseline = addExampleBaseline(db);
  addExampleDocument(db, DOCUMENT_SECTION_KINDS.values());
  // after the baseline: catalog entries are no baseline content (flag "out")
  addExampleCatalog(db);
  const violation = findViolation(db, undefined, STORE_SCHEMA);
  if (violation) throw new Error(`The example breaks a rule: ${violation.table}: ${violation.detail}`);
  return { db, baselines: { [baseline.row.id]: baseline.content } };
}

/** The example's rows (`buildExample`'s). */
export const buildExampleDb = (): ComposedDb => buildExample().db;

/** The committed file's text: the rows as JSON, two spaces, a final new line. */
export const exampleDbText = (db: ComposedDb = buildExampleDb()): string => `${JSON.stringify(db, null, 2)}\n`;

/** The committed baselines' text, the same way. */
export const exampleBaselinesText = (baselines: ExampleBuild["baselines"] = buildExample().baselines): string => `${JSON.stringify(baselines, null, 2)}\n`;
