// The help's example "Example – Bike rental" (slice 48, H5.1, H5.4, AD-46 as proposed): one model, the same for everyone,
// defined in the repository and changed only by slices, never in the app. `buildExampleDb` joins InfoMapper's part
// (`addExampleModel`) and InfoCube's (`addExampleStar`) into the rows of one data file and checks them by the local
// adapter's rules; `npm run example:build` writes them to `src/data/example/example-db.json`, which the app reads (step 2b),
// and `tests/example-seed.test.ts` fails when that file is not what the builder makes now.

import { addExampleModel } from "@/data/example/seed";
import { emptyDb, findViolation } from "@/data/local/schema";
import { addExampleStar } from "@/modules/infocube/data/example";
import { STORE_SCHEMA, type ComposedDb } from "./tables";

/** Where the committed example lives, from the repository's root. */
export const EXAMPLE_DB_FILE = "src/data/example/example-db.json";

/** The example's rows: every table of the file, the empty ones included, in a fixed order. */
export function buildExampleDb(): ComposedDb {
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
  const violation = findViolation(db, undefined, STORE_SCHEMA);
  if (violation) throw new Error(`The example breaks a rule: ${violation.table}: ${violation.detail}`);
  return db;
}

/** The committed file's text: the rows as JSON, two spaces, a final new line. */
export const exampleDbText = (db: ComposedDb = buildExampleDb()): string => `${JSON.stringify(db, null, 2)}\n`;
