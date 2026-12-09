import { expect, test } from "./fixtures";
import { indexOf } from "../../src/domain/model/classifications";
import { labelItem } from "../slice-03b/helpers";
import { linkReq } from "../slice-04b2/helpers";
import { importNow, loadModel, openWizard, RETAIL, reviewFile, reviewRow, sample, store } from "./helpers";

import { chooseOption, expectChosen, expectChosenLabel, optionLabels } from "../choose";
/** The live label and requirement links on a column. */
const linksOn = async (columnId: string) => ({
  labels: (await store().labels.listLinks(RETAIL)).filter((k) => k.deleted_at === null && k.source_column_id === columnId).length,
  requirements: (await store().requirements.listLinks(RETAIL)).filter((k) => k.deleted_at === null && k.source_column_id === columnId).length,
});

/** The codes of a column's classifications (slice 7c). */
const classesOf = (m: Awaited<ReturnType<typeof loadModel>>, columnId: string) => indexOf(m).of(columnId).map((c) => c.code);

const columnsOf = async (table: string) => {
  const m = await loadModel();
  const t = m.sourceTables.find((x) => x.name === table)!;
  return { m, cols: m.sourceColumns.filter((c) => c.source_table_id === t.id) };
};

test("S7A-07: the suggested rename is pre-selected; “renamed to” keeps the column, its mappings, labels, requirement links and classifications; one new column is paired once", async ({ page }) => {
  const before = await columnsOf("customers");
  const dob = before.cols.find((c) => c.name === "dob")!;
  const created = before.cols.find((c) => c.name === "created_ts")!;
  const createdMapping = before.m.mappingInputs.find((i) => i.source_column_id === created.id)!.mapping_id;
  // a label and a requirement link on the column that is renamed
  await labelItem("CR-23", { kind: "source_column", id: dob.id });
  await linkReq("REQ-101", { kind: "source_column", id: dob.id });
  expect(await linksOn(dob.id)).toEqual({ labels: 1, requirements: 1 });

  await openWizard(page);
  await reviewFile(page, { existing: "CRM" }, "crm.csv", sample("crm_snapshot_2026-10-20.csv"));
  const dobChoice = page.locator('[data-testid="select-rename"][data-key="crmprod|dbo|customers|dob"]');
  await expectChosen(dobChoice, "date_of_birth");
  await expectChosenLabel(dobChoice, "It was renamed to date_of_birth (suggested: same position and type)");
  const createdChoice = page.locator('[data-testid="select-rename"][data-key="crmprod|dbo|customers|created_ts"]');
  await chooseOption(createdChoice, "created_on");
  await expect(reviewRow(page, "created_on")).toHaveAttribute("data-status", "rename");
  // created_on is paired: dob is no longer offered it
  expect((await optionLabels(dobChoice)).filter((l) => l.includes("created_on"))).toEqual([]);
  await expect(reviewRow(page, "created_on")).toContainText("its rule now reads CAST(created_on AS date)");
  await importNow(page, /1 changed column|renamed column/);

  const after = await columnsOf("customers");
  expect(after.cols.find((c) => c.name === "date_of_birth")).toMatchObject({ id: dob.id, missing_since: null });
  // slice 7c: its classifications are links on the same column, so the rename keeps them (dob is Personal data in the seed)
  expect(classesOf(after.m, dob.id)).toEqual(classesOf(before.m, dob.id));
  expect(classesOf(after.m, dob.id)).toEqual(["PII"]);
  expect(await linksOn(dob.id)).toEqual({ labels: 1, requirements: 1 });
  expect(after.cols.find((c) => c.name === "created_on")!.id).toBe(created.id);
  expect(after.m.mappingInputs.find((i) => i.mapping_id === createdMapping)!.source_column_id).toBe(created.id);
  expect(after.m.mappings.find((m) => m.id === createdMapping)).toMatchObject({ rule_expression: "CAST(created_on AS date)", status: "review", review_reason: null });
});

test("S7A-07: “It was removed from the source” marks the column missing and adds the new one", async ({ page }) => {
  await openWizard(page);
  await reviewFile(page, { existing: "CRM" }, "crm.csv", sample("crm_snapshot_2026-10-20.csv"));
  await chooseOption(page.locator('[data-testid="select-rename"][data-key="crmprod|dbo|customers|dob"]'), "");
  await expect(reviewRow(page, "dob")).toHaveAttribute("data-status", "missing");
  await expect(reviewRow(page, "dob")).toContainText("the mapping stays, on a column that is gone");
  await expect(reviewRow(page, "date_of_birth")).toHaveAttribute("data-status", "new");
  await importNow(page, /^Imported into CRM: /);
  const after = await columnsOf("customers");
  expect(after.cols.find((c) => c.name === "dob")!.missing_since).not.toBeNull();
  expect(after.cols.find((c) => c.name === "date_of_birth")!.missing_since).toBeNull();
});
