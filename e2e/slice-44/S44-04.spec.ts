// S44-04 (slice 44, step 5): searched and filtered by people. A name set on an item is searched (on the last tier),
// never an inherited one; the facet "Owner or steward" counts every effective name in scope (own and inherited); the
// condition "Has / Has no owner or steward" with "where" owner or steward; the query line and the address keep them
// across a reload; the results' Details show the effective owner. The demo with slice 44's owners and stewards (CRM:
// Piotr Wiśniewski and Anna Nowak; Sales Order: Finance team).

import { expect, test } from "./fixtures";
import {
  addCondition,
  catalogUrl,
  conditionChips,
  expectConditions,
  expectFilters,
  facetChip,
  facetCount,
  facetPopover,
  filtersButton,
  grantCatalogLicence,
  queryText,
  RETAIL,
  resultNames,
  resultRows,
  searchFor,
  signInTo,
  tabCount,
  tick,
} from "./helpers";
import { readDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

/** Sales Order's items: the entity, its attributes and the mappings onto them (all "Finance team", own or inherited). */
async function salesOrderItems(): Promise<number> {
  const db = await readDb(E2E_DB);
  const e = db.entity.find((x) => x.workspace_id === RETAIL && x.deleted_at === null && x.name === "Sales Order" && x.model_level === "logical")!;
  const attributes = new Set(db.attribute.filter((a) => a.entity_id === e.id && a.deleted_at === null).map((a) => a.id));
  return 1 + attributes.size + db.mapping.filter((m) => m.deleted_at === null && attributes.has(m.attribute_id)).length;
}
async function salesOrderMappings(): Promise<number> {
  const db = await readDb(E2E_DB);
  const e = db.entity.find((x) => x.workspace_id === RETAIL && x.deleted_at === null && x.name === "Sales Order" && x.model_level === "logical")!;
  const attributes = new Set(db.attribute.filter((a) => a.entity_id === e.id && a.deleted_at === null).map((a) => a.id));
  return db.mapping.filter((m) => m.deleted_at === null && attributes.has(m.attribute_id)).length;
}

test("S44-04: a name set on CRM finds CRM, not its tables and columns, which only inherit it", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await searchFor(page, "Wiśniewski");
  expect(await resultNames(page)).toEqual(["CRM"]);
  // folded as the rest of the search: letter case and accents
  await searchFor(page, "wisniewski");
  expect(await resultNames(page)).toEqual(["CRM"]);
});

test("S44-04: the facet 'Owner or steward' counts Sales Order and its attributes and mappings under 'Finance team'", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await filtersButton(page).click();
  await facetChip(page, "owner").click();
  await expect(facetPopover(page)).toBeVisible();
  const expected = await salesOrderItems();
  expect(await facetCount(page, "owner:finance team")).toBe(expected);
  await page.keyboard.press("Escape");
  await tick(page, "owner", "owner:finance team", ["owner:finance team"]);
  // with no text the list stays empty (S39-03); the kind tabs count what the filter keeps
  const attributes = expected - 1 - (await salesOrderMappings());
  await expect.poll(() => tabCount(page, "entities")).toBe(1);
  await expect.poll(() => tabCount(page, "attributes")).toBe(attributes);
  await expect(queryText(page)).toHaveText('owner or steward = "Finance team"');
  expect(new URL(page.url()).searchParams.getAll("f")).toEqual(["owner:finance team"]);
  await page.reload();
  await expectFilters(page, ["owner:finance team"]);
  await filtersButton(page).click();
  await expect(queryText(page)).toHaveText('owner or steward = "Finance team"');
  await expect.poll(() => tabCount(page, "attributes")).toBe(attributes);
});

test("S44-04: 'has no owner' and 'has no steward' by the effective value, their chips, the query line and a reload", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await searchFor(page, "CRM");
  await addCondition(page, { has: false, layer: "people", field: "role", values: ["owner"] }, ["no.people.role:owner"]);
  await expect(conditionChips(page).getByTestId("button-condition-edit")).toHaveText(["Has no owner"]);
  await expect(queryText(page)).toHaveText('text ~ "CRM" AND has no owner');
  // CRM and its tables have an owner (set here, inherited): none of them is left
  expect(await resultNames(page)).not.toContain("CRM");
  await page.reload();
  await expectConditions(page, ["no.people.role:owner"]);
  await filtersButton(page).click();
  await expect(queryText(page)).toHaveText('text ~ "CRM" AND has no owner');

  await page.goto(catalogUrl({ q: "Sales Order" }));
  await addCondition(page, { has: false, layer: "people", field: "role", values: ["steward"] }, ["no.people.role:steward"]);
  await expect(conditionChips(page).getByTestId("button-condition-edit")).toHaveText(["Has no steward"]);
  // Sales Order has an owner and no steward
  expect(await resultNames(page)).toContain("Sales Order");
  await addCondition(page, { has: false, layer: "people" }, ["no.people.role:steward", "no.people"]);
  await expect(conditionChips(page).getByTestId("button-condition-edit")).toHaveText(["Has no steward", "Has no owner or steward"]);
  await expect(queryText(page)).toHaveText('text ~ "Sales Order" AND has no steward AND has no owner or steward');
  expect(await resultNames(page)).not.toContain("Sales Order");
});

test("S44-04: the results' Details show the effective owner after the tags", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await searchFor(page, "Sales Order");
  const row = resultRows(page).filter({ has: page.locator('[data-testid="text-result-name"]', { hasText: /^Sales Order$/ }) }).first();
  await expect(row.getByTestId("text-result-owner")).toHaveText("Owner: Finance team");
  await searchFor(page, "customers");
  const table = resultRows(page).filter({ has: page.locator('[data-testid="text-result-name"]', { hasText: /^customers$/ }) }).first();
  // the tags first, then the owner inherited from CRM
  await expect(table.getByTestId("text-result-tags")).toHaveText("#CRM");
  await expect(table.getByTestId("text-result-owner")).toHaveText("Owner: Piotr Wiśniewski");
});
