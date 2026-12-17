// S61-04 (slice 61, AC-5, D-S7): from a baseline. In the help's example, «Stage 1 sign-off»: the file reads the baseline's
// content alone (9 December's changes absent: Customer.phone, which came after it), names the baseline and its time in
// its head, carries the baseline's day in its name, and is exactly the writer's file over that content.

import { test, expect } from "./fixtures";
import { EXAMPLE_BASELINE, exampleId } from "../../src/data/example/ids";
import { modelExportFile, modelExportText } from "../../src/compose/model-export";
import { exampleStates } from "../../tests/lib/model-export";
import { chooseState, downloadBy, EXAMPLE, openExport, signInAs, yamlOf } from "./helpers";

test.use({ seed: "full" });

const attributes = (file: Record<string, unknown>) =>
  (file.entities as { name: string; attributes?: { name: string }[] }[]).flatMap((e) => (e.attributes ?? []).map((a) => `${e.name}.${a.name}`));

test("S61-04: the example's Stage 1 sign-off: its content alone, named in the head and the file name", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openExport(page, EXAMPLE.workspace);
  const live = yamlOf((await downloadBy(page, "button-model-download")).text) as Record<string, unknown>;

  const id = exampleId(EXAMPLE_BASELINE.key);
  await chooseState(page, id);
  const download = await downloadBy(page, "button-model-download");
  // the baseline's day in the browser's zone (the e2e run is in Europe/Warsaw: 8 December, 13:00)
  expect(download.name).toBe("example-bike-rental-model-stage-1-sign-off-2026-12-08.yaml");
  const file = yamlOf(download.text) as Record<string, unknown>;
  expect(file.state).toEqual({ kind: "baseline", changed_at: EXAMPLE_BASELINE.at, name: EXAMPLE_BASELINE.name, id, note: EXAMPLE_BASELINE.note });

  // 9 December's changes are not in it
  expect(attributes(live)).toContain("Customer.phone");
  expect(attributes(file)).not.toContain("Customer.phone");

  // exactly the writer's file over the baseline's content
  const { stage1, stage1State } = exampleStates();
  expect(download.text).toBe(modelExportText(modelExportFile(stage1, stage1State), "yaml"));
});
