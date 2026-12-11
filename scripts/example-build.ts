// npm run example:build (slice 48, step 2a): writes the help's example, "Example – Bike rental", built from its seed
// (`buildExample`, `src/compose/example-seed.ts`), into `src/data/example/example-db.json` and, since fix/help-1-content,
// its baselines' contents into `src/data/example/example-baselines.json`. Run after any change to the seed;
// `tests/example-seed.test.ts` fails while a committed file differs. Reads and writes nothing else.

import { writeFileSync } from "node:fs";
import path from "node:path";
import { buildExample, EXAMPLE_BASELINES_FILE, EXAMPLE_DB_FILE, exampleBaselinesText, exampleDbText } from "../src/compose/example-seed";

const { db, baselines } = buildExample();
writeFileSync(path.resolve(EXAMPLE_DB_FILE), exampleDbText(db), "utf8");
writeFileSync(path.resolve(EXAMPLE_BASELINES_FILE), exampleBaselinesText(baselines), "utf8");
const count = (rows: readonly unknown[]) => rows.length;
console.log(
  `Wrote ${EXAMPLE_DB_FILE}: ${count(db.entity)} entities, ${count(db.attribute)} attributes, ${count(db.source_table)} source tables, ${count(db.mapping)} mappings, ${count(db.cube_mapping)} dimensional mappings, ${count(db.canvas)} canvases, ${count(db.baseline)} baseline, ${count(db.document_definition)} document; and ${EXAMPLE_BASELINES_FILE}: ${Object.keys(baselines).length} content.`,
);
