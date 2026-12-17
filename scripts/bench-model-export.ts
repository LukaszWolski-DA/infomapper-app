// `npx tsx scripts/bench-model-export.ts` (slice 61, AC-7, D-S8): the model export from a snapshot to its text, on the
// demo, the help's example and "Performance test", in Node on the laptop. Median of 5 after one warm-up; the split into
// the file's object, its canonical form and each text; the files' sizes. The bar: Performance test to YAML under 500 ms.
// The online bar (the demo under 2 s on dev's preview) is `e2e/slice-29/S61-measure.spec.ts`. Reads only the seeds, never a person's own model.

import { ModelV1, MODEL_EXPORTS, modelExportText } from "@/compose/model-export";
import { canonical, modelFile } from "@/domain/export/write";
import { demoDb, DEMO_WS, exampleStates, LARGE_WS, largeDb, LIVE, snapshotOf } from "../tests/lib/model-export";

const BAR_MS = 500;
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

const kb = (text: string) => `${(Buffer.byteLength(text) / 1024).toFixed(0)} ${"K"}${"B"}`;
const ms = (n: number) => `${n.toFixed(0)} ms`;

const cases = [
  { name: "Demo, Retail Co – DWH", snapshot: snapshotOf(demoDb(), DEMO_WS) },
  { name: "Example – Bike rental", snapshot: exampleStates().live },
  { name: "Performance test", snapshot: snapshotOf(largeDb(), LARGE_WS), bar: BAR_MS },
];

console.log("| Workspace | Snapshot to YAML | object | canonical | YAML text | JSON text | YAML | JSON | Bar |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
let failed = false;
for (const c of cases) {
  const object = () => modelFile({ snapshot: c.snapshot, state: LIVE, contributions: MODEL_EXPORTS });
  const raw = object();
  const file = canonical(ModelV1, raw) as Record<string, unknown>;
  const whole = median(() => modelExportText(canonical(ModelV1, object()) as Record<string, unknown>, "yaml"));
  const parts = [median(object), median(() => canonical(ModelV1, raw)), median(() => modelExportText(file, "yaml")), median(() => modelExportText(file, "json"))];
  const bar = c.bar === undefined ? "–" : whole < c.bar ? `under ${c.bar} ms: passed` : `${c.bar} ms: **missed**`;
  if (c.bar !== undefined && whole >= c.bar) failed = true;
  console.log(`| ${c.name} | ${ms(whole)} | ${parts.map(ms).join(" | ")} | ${kb(modelExportText(file, "yaml"))} | ${kb(modelExportText(file, "json"))} | ${bar} |`);
}
if (failed) process.exitCode = 1;
