// S46-06 (slice 46, B6, A7): a mapped new column settles its change, and a parked input is never lost without a word.
// After CRM's re-import (slice 7b's `crmChanges`), dbo.customers.consent_flag is "New column to decide". Added as a
// second input of Customer.first_name's direct mapping, it waits in the mapping's panel for a rule (D-48, D-49):
// selecting a card meanwhile parks it and says so; back on the mapping it is there again; leaving the rule written
// saves it with the rule, and the change settles in the same step ("Settled: mapped to …"), which one undo takes back.
// A column made an input before slice 46 by a path that settled nothing (test data) leaves its change open: the card's
// "Already mapped: settle" settles it, one undo step.

import { clickVisible } from "../canvas-click";
import { canvasUrl, cardEl, loadModel, openCanvas } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { hydrated } from "../slice-09/helpers";
import { undo } from "../slice-03a/helpers";
import { card, changeOf, column, crmChanges, expectToast, openSystem } from "../slice-07b/helpers";
import { inputWithoutSettling, RETAIL } from "./helpers";
import { pointOnLine } from "../slice-01b/helpers";
import { mappingLine } from "../slice-10a/helpers";
import { expect, test, type Page } from "./fixtures";

import { chooseOption } from "../choose";
/** Selects a mapping by a click on its line, at its middle. */
async function openMapping(page: Page, mappingId: string) {
  const at = await pointOnLine(mappingLine(page, mappingId), 0.5);
  await page.mouse.click(at.x, at.y);
  await expect(page.getByTestId("panel-mapping")).toBeVisible();
}

async function firstNameMapping() {
  const model = await loadModel(RETAIL);
  const customer = model.entities.find((e) => e.name === "Customer")!;
  const a = model.attributes.find((x) => x.entity_id === customer.id && x.name === "first_name")!;
  return model.mappings.find((m) => m.attribute_id === a.id)!;
}

test("S46-06: a parked input survives a change of selection, is said, comes back, and is saved with its rule; the change settles, one undo", async ({ page }) => {
  await crmChanges();
  const consent = await column("customers", "consent_flag");
  const mapping = await firstNameMapping();
  expect((await changeOf("new_column", "consent_flag")).status).toBe("open");

  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  const panel = page.getByTestId("panel-mapping");
  await openMapping(page, mapping.id);
  await chooseOption(panel.getByTestId("select-add-input"), consent.id);
  await expect(panel.getByTestId("mapping-input-pending")).toContainText("consent_flag");
  await expect(panel.getByTestId("note-rule-needed")).toBeVisible();

  // another selection: the waiting input is parked and said, never dropped silently
  await page.getByTestId("input-mapping-rule").blur();
  await clickVisible(cardEl(page, "Sales Order").getByTestId("card-name"));
  await expect(page.getByTestId("panel-entity")).toBeVisible();
  await expectToast(page, /^Not saved: the input .*consent_flag of the mapping to Customer\.first_name\. Open the mapping again to save it\.$/);
  expect((await loadModel(RETAIL)).mappingInputs.filter((i) => i.mapping_id === mapping.id && !i.deleted_at)).toHaveLength(1);

  // back on the mapping: the input waits there again
  await openMapping(page, mapping.id);
  await expect(panel.getByTestId("mapping-input-pending")).toContainText("consent_flag");

  // the rule written and left: the input saved with it, the change settled in the same step
  await page.getByTestId("input-mapping-rule").fill("CASE WHEN consent_flag = 1 THEN fname END");
  await page.getByTestId("input-mapping-rule").blur();
  await expect(panel.getByTestId("mapping-input-pending")).toHaveCount(0);
  await expect.poll(async () => (await loadModel(RETAIL)).mappingInputs.filter((i) => i.mapping_id === mapping.id && !i.deleted_at).map((i) => i.source_column_id)).toContain(consent.id);
  await expect.poll(async () => (await changeOf("new_column", "consent_flag")).resolution).toBe("Settled: mapped to Customer.first_name (in review)");

  // one undo: the input goes and the change is open again
  await undo(page);
  await expect.poll(async () => (await changeOf("new_column", "consent_flag")).status).toBe("open");
  expect((await loadModel(RETAIL)).mappingInputs.filter((i) => i.mapping_id === mapping.id && !i.deleted_at)).toHaveLength(1);
});

test("S46-06: a column already an input leaves its change open until “Already mapped: settle”, one undo step", async ({ page }) => {
  await crmChanges();
  await inputWithoutSettling("Customer.first_name", "customers.consent_flag", "CASE WHEN consent_flag = 1 THEN fname END");
  expect((await changeOf("new_column", "consent_flag")).status).toBe("open");

  await openSystem(page);
  const c = card(page, "new_column", "dbo.customers.consent_flag");
  await expect(c.getByTestId("change-action-settle_mapped")).toHaveText("Already mapped: settle");
  await c.getByTestId("change-action-settle_mapped").click();
  await expectToast(page, /^Settled: mapped to Customer\.first_name \((approved|in review|draft)\): dbo\.customers\.consent_flag$/);
  await expect.poll(async () => (await changeOf("new_column", "consent_flag")).status).toBe("resolved");

  await undo(page);
  await expect.poll(async () => (await changeOf("new_column", "consent_flag")).status).toBe("open");
});

test("S46-06: a new column no mapping reads has no “Already mapped: settle”", async ({ page }) => {
  await crmChanges();
  await openSystem(page);
  const c = card(page, "new_column", "dbo.customers.consent_flag");
  await expect(c.getByTestId("change-action-map")).toBeVisible();
  await expect(c.getByTestId("change-action-settle_mapped")).toHaveCount(0);
});
