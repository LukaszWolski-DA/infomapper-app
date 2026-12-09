// npm run example:build (slice 48, step 2a): writes the help's example, "Example – Bike rental", built from its seed
// (`buildExampleDb`, `src/compose/example-seed.ts`), into `src/data/example/example-db.json`. Run after any change to the
// seed; `tests/example-seed.test.ts` fails while the committed file differs. Reads and writes nothing else.

import { writeFileSync } from "node:fs";
import path from "node:path";
import { buildExampleDb, EXAMPLE_DB_FILE, exampleDbText } from "../src/compose/example-seed";

const db = buildExampleDb();
const file = path.resolve(EXAMPLE_DB_FILE);
writeFileSync(file, exampleDbText(db), "utf8");
const count = (rows: readonly unknown[]) => rows.length;
console.log(
  `Wrote ${EXAMPLE_DB_FILE}: ${count(db.entity)} entities, ${count(db.attribute)} attributes, ${count(db.source_table)} source tables, ${count(db.mapping)} mappings, ${count(db.cube_mapping)} dimensional mappings, ${count(db.canvas)} canvases.`,
);
