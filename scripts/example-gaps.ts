// npx tsx scripts/example-gaps.ts (slice 48, step 2a): prints every gap the app's own rules find in the help's example,
// built from its seed (`exampleGaps`, `src/compose/example-gaps.ts`). Reads the builder's rows only; writes nothing.

import { buildExample } from "../src/compose/example-seed";
import { exampleGaps } from "../src/compose/example-gaps";

const { db, baselines } = buildExample();
const gaps = exampleGaps(db, baselines);
const section = (title: string, lines: readonly string[]) => console.log(`== ${title} ==\n${lines.length ? lines.map((l) => `- ${l}`).join("\n") : "- nothing"}\n`);
section("Model checks (the project home, the whole workspace in scope)", gaps.checks);
section("Not finished yet (the whole workspace in scope)", gaps.unfinished);
section("Model consistency per project", gaps.consistency);
section(`Requirements not covered (coverage: ${gaps.coverage.join(", ")})`, gaps.requirements);
section("Mappings not approved", gaps.notApproved);
section("Attributes not mapped (logical) or not fed (dimensional)", gaps.notFed);
section("Source columns no mapping reads, not marked Not needed", gaps.unreadColumns);
section("The canvas's working layer: cards in a frame they do not belong to, open notes", gaps.canvas);
section("Documents: figures whose names come out smaller than the document's smallest size", gaps.documents);
