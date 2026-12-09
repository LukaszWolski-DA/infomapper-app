// S45-03 (slice 45, step 2): the facet Tag (the organization's tags of the items in scope, "#Core", right after
// Classification; several values: any; `f=tag:core`; the query line `tag = #Core`) and the condition "Has / Has no catalog
// entry" (an entry exists, whatever it holds; no "where"; green or orange chip; `has catalog entry`). The demo's entries:
// Customer (Core, CRM), Customer.email (Core, Contact data), customers (CRM), CRM (Core).

import { expect, test } from "./fixtures";
import {
  addCondition,
  catalogUrl,
  conditionChips,
  conditionDialog,
  expectConditions,
  facetChip,
  facetCount,
  facetPopover,
  filtersButton,
  grantCatalogLicence,
  queryText,
  RETAIL,
  retailCompleteness,
  signInTo,
  tabCount,
  tick,
} from "./helpers";

import { chooseOption } from "../choose";
test.beforeEach(async () => {
  await grantCatalogLicence();
});

/** Every kind tab's count added up (the items the filter keeps). */
async function kept(page: import("@playwright/test").Page) {
  const keys = await page.locator('[data-testid="tab-catalog-kind"]').evaluateAll((xs) => xs.map((x) => x.getAttribute("data-kind")!).filter((k) => k !== "all"));
  let n = 0;
  for (const k of keys) n += await tabCount(page, k);
  return n;
}

test("S45-03: the facet Tag after Classification: the demo's tags with their counts; #Core keeps its three items", async ({ page }) => {
  const { tagged } = await retailCompleteness();
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ scope: RETAIL }));
  await filtersButton(page).click();
  await expect(page.getByTestId("button-catalog-facet").nth(1)).toHaveAttribute("data-facet", "tag");
  await facetChip(page, "tag").click();
  await expect(facetPopover(page)).toBeVisible();
  const labels = await facetPopover(page).getByTestId("check-facet-value").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-token")));
  expect([...labels].sort()).toEqual(["tag:contact data", "tag:core", "tag:crm"]);
  expect(await facetCount(page, "tag:core")).toBe(tagged("Core"));
  expect(await facetCount(page, "tag:crm")).toBe(tagged("CRM"));
  await expect(facetPopover(page)).toContainText("#Contact data");
  await page.keyboard.press("Escape");
  await tick(page, "tag", "tag:core", ["tag:core"]);
  await expect(queryText(page)).toHaveText(`workspace = "Retail Co – DWH" AND tag = #Core`);
  await expect.poll(() => tabCount(page, "entities")).toBe(1);
  await expect.poll(() => tabCount(page, "attributes")).toBe(1);
  await expect.poll(() => tabCount(page, "systems")).toBe(1);
  await tick(page, "tag", "tag:contact data", ["tag:core", "tag:contact data"]);
  await expect(queryText(page)).toHaveText(`workspace = "Retail Co – DWH" AND tag in (#Core, "#Contact data")`);
  expect(new URL(page.url()).searchParams.getAll("f")).toEqual(["tag:core", "tag:contact data"]);
});

test("S45-03: 'Has catalog entry' keeps the four items with an entry; 'Has no catalog entry' the rest; no 'where'", async ({ page }) => {
  const { entries } = await retailCompleteness();
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ scope: RETAIL }));
  const all = await kept(page);
  // a dimensional mapping has no place for an entry: it drops out under both
  const cube = (await page.locator('[data-testid="tab-catalog-kind"][data-kind="cube-mappings"]').count()) ? await tabCount(page, "cube-mappings") : 0;
  await filtersButton(page).click();
  await page.getByTestId("button-catalog-add-condition").click();
  await chooseOption(conditionDialog(page).getByTestId("select-condition-layer"), "entry");
  await expect(conditionDialog(page).getByTestId("select-condition-field")).toHaveCount(0);
  await expect(conditionDialog(page)).toContainText("Keeps the items that have a catalog entry, whatever it holds.");
  await page.keyboard.press("Escape");
  await addCondition(page, { has: true, layer: "entry" }, ["has.entry"]);
  await expect(conditionChips(page)).toHaveText(["Has catalog entry✕"]);
  await expect(conditionChips(page).first()).toHaveAttribute("data-has", "true");
  await expect(queryText(page)).toHaveText(`workspace = "Retail Co – DWH" AND has catalog entry`);
  await expect.poll(() => kept(page)).toBe(entries);
  await page.getByTestId("button-condition-remove").click();
  await expectConditions(page, []);
  await addCondition(page, { has: false, layer: "entry" }, ["no.entry"]);
  await expect(conditionChips(page).first()).toHaveAttribute("data-has", "false");
  await expect(queryText(page)).toHaveText(`workspace = "Retail Co – DWH" AND has no catalog entry`);
  await expect.poll(() => kept(page)).toBe(all - entries - cube);
  expect(new URL(page.url()).searchParams.getAll("c")).toEqual(["no.entry"]);
});
