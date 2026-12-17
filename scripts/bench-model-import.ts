// `npx tsx scripts/bench-model-import.ts` (slice 62, AC-8, D-S13 (a)): the logical model's import in Node on the laptop.
// Median of 5 after one warm-up, for each file: the reader (`readLdm`), the plan (`planLdm`) and the write command
// (`importModel`: the plan again inside it, and every row with its change event), the text's size and gzipped size.
// The bars: a file of 500 entities and 10,000 attributes read and planned under 1.5 s; Performance test's size (its
// model/v1 export: 41 entities, about 780 attributes) under 300 ms. The write on Postgres is D-S13 (b), measured on
// dev's preview. Reads only the seeds and generated files, never a person's own model.

import { gzipSync } from "node:zlib";
import { stringify } from "yaml";
import { modelExportFile, modelExportText } from "@/compose/model-export";
import { access, builtinStereotypes, canvas, makeCtx } from "@/domain/__fixtures__/domain";
import { importModel } from "@/domain/commands/model-import";
import { planLdm } from "@/domain/ldm/plan";
import { readLdm } from "@/domain/ldm/read";
import { ldmWorkspaceOf } from "@/domain/ldm/words";
import { demoDb, DEMO_WS, LARGE_WS, largeDb, LIVE, snapshotOf } from "../tests/lib/model-export";

const ROUNDS = 5;
function median(f: () => unknown): number {
  f();
  const times: number[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const t = performance.now();
    f();
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(ROUNDS / 2)]!;
}
const kb = (n: number) => `${(n / 1024).toFixed(0)} ${"K"}${"B"}`;
const ms = (n: number) => `${n.toFixed(0)} ms`;

/** The generated large file: 25 concepts, 500 entities of 20 attributes (a definition on every fifth), 600 relationships. */
function largeFile(): string {
  const types = ["string", "integer", "decimal", "date", "datetime", "boolean"] as const;
  const concepts = Array.from({ length: 25 }, (_, i) => ({ name: `Concept ${i + 1}`, definition: `What concept ${i + 1} is about, in one sentence of ordinary length.` }));
  const entities = Array.from({ length: 500 }, (_, e) => ({
    name: `Entity ${e + 1}`,
    concept: `Concept ${(e % 25) + 1}`,
    stereotype: "object",
    definition: `A business object number ${e + 1}, written as a short definition of one or two sentences.`,
    attributes: Array.from({ length: 20 }, (_, a) => {
      const type = types[a % 6]!;
      return {
        name: `attribute_${a + 1}`,
        type,
        ...(type === "string" ? { length: 100 } : {}),
        ...(type === "decimal" ? { precision: 12, scale: 2 } : {}),
        ...(a === 0 ? { primary_key: true } : {}),
        ...(a % 5 === 1 ? { definition: "What this attribute holds, in a short sentence." } : {}),
      };
    }),
  }));
  const relationships = Array.from({ length: 600 }, (_, r) => ({ from: `Entity ${(r % 500) + 1}`, to: `Entity ${((r * 7 + 3) % 500) + 1}`, label: "relates to", from_cardinality: "1", to_cardinality: "0..n" }));
  return stringify({ infomapper: "ldm/v1", concepts, entities, relationships }, { lineWidth: 0 });
}

const empty = { concepts: [], entities: [], stereotypes: builtinStereotypes() };
const ws = ldmWorkspaceOf(empty, access("owner").workspace.id);
const cases = [
  { name: "Demo's export (model/v1)", text: modelExportText(modelExportFile(snapshotOf(demoDb(), DEMO_WS), LIVE), "yaml") },
  { name: "Performance test's export (model/v1)", text: modelExportText(modelExportFile(snapshotOf(largeDb(), LARGE_WS), LIVE), "yaml"), bar: 300 },
  { name: "500 entities, 10,000 attributes", text: largeFile(), bar: 1500 },
];

console.log("| File | Text | Gzipped | Entities | Attributes | Read | Plan | Read and plan | importModel (rows) | Bar |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
let failed = false;
for (const c of cases) {
  const read = readLdm(c.text);
  const plan = planLdm(read, ws);
  if (plan.errors.length) throw new Error(`${c.name}: ${plan.errors[0]!.message}`);
  const tRead = median(() => readLdm(c.text));
  const tPlan = median(() => planLdm(read, ws));
  const tBoth = median(() => planLdm(readLdm(c.text), ws));
  const state = { ...empty, canvas: canvas(), content: null };
  const input = { canvasId: canvas().id, fileName: "bench.yaml", text: c.text };
  let rows = 0;
  const tWrite = median(() => {
    const r = importModel(makeCtx(), access("owner"), state, input);
    if (!r.ok) throw new Error(r.error.message);
    rows = r.writeSet.writes.length;
  });
  const ok = c.bar === undefined || tBoth < c.bar;
  failed ||= !ok;
  console.log(
    `| ${c.name} | ${kb(Buffer.byteLength(c.text))} | ${kb(gzipSync(c.text).length)} | ${plan.counts.entities} | ${plan.counts.attributes} | ${ms(tRead)} | ${ms(tPlan)} | ${ms(tBoth)} | ${ms(tWrite)} (${rows}) | ${c.bar === undefined ? "–" : `${ok ? "under" : "**over**"} ${c.bar} ms`} |`,
  );
}
if (failed) process.exitCode = 1;
