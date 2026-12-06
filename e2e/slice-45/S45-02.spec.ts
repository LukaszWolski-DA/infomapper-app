// S45-02 (slice 45, step 2): the facet Completeness: Complete, Missing 1 and Missing 2 or more, in that order, with live
// counts that take every other filter, the kind tab and the scope; several values: any; kinds without completeness drop
// out while a value is ticked; in the address (`f=comp:…`) and the query line (`completeness = Complete`), kept across a
// reload. The demo, "Retail Co – DWH" in scope.

import { expect, test } from "./fixtures";
import { catalogUrl, expectFilters, facetChip, facetCount, facetPopover, facetValue, filtersButton, grantCatalogLicence, queryText, RETAIL, retailCompleteness, signInTo, tabCount, tick } from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S45-02: the three values in their order with the domain's counts; ticked, only the five kinds stay", async ({ page }) => {
  const { bands, completeByKind } = await retailCompleteness();
  expect(bands.complete, "the demo has a complete item").toBeGreaterThan(0);
  expect(bands.missing1).toBeGreaterThan(0);
  expect(bands.missing2).toBeGreaterThan(0);
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ scope: RETAIL }));
  await filtersButton(page).click();
  await facetChip(page, "comp").click();
  await expect(facetPopover(page)).toBeVisible();
  await expect(facetPopover(page).getByTestId("check-facet-value")).toHaveCount(3);
  expect(await facetPopover(page).getByTestId("check-facet-value").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-token")))).toEqual(["comp:complete", "comp:missing1", "comp:missing2"]);
  expect([await facetCount(page, "comp:complete"), await facetCount(page, "comp:missing1"), await facetCount(page, "comp:missing2")]).toEqual([bands.complete, bands.missing1, bands.missing2]);
  await page.keyboard.press("Escape");
  await tick(page, "comp", "comp:complete", ["comp:complete"]);
  await expect(queryText(page)).toHaveText(`workspace = "Retail Co – DWH" AND completeness = Complete`);
  await expect.poll(() => tabCount(page, "tables")).toBe(completeByKind.get("source_table") ?? 0);
  await expect.poll(() => tabCount(page, "systems")).toBe(0);
  await expect.poll(() => tabCount(page, "concepts")).toBe(0);
  expect(new URL(page.url()).searchParams.getAll("f")).toEqual(["comp:complete"]);
  // several values: any
  await tick(page, "comp", "comp:missing1", ["comp:complete", "comp:missing1"]);
  await expect(queryText(page)).toHaveText(`workspace = "Retail Co – DWH" AND completeness in (Complete, "Missing 1")`);
  await page.reload();
  await expectFilters(page, ["comp:complete", "comp:missing1"]);
  await filtersButton(page).click();
  await expect(facetChip(page, "comp")).toHaveText(/Completeness: Complete, Missing 1/);
});

test("S45-02: the counts take the other filters: Owner or steward = Finance team", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ scope: RETAIL }));
  await tick(page, "owner", "owner:finance team", ["owner:finance team"]);
  await facetChip(page, "comp").click();
  // Sales Order (2 of 4) and its attributes (each missing the steward only, or more): none complete
  await expect(facetValue(page, "comp:complete")).toHaveCount(0);
  const one = await facetCount(page, "comp:missing1");
  const more = await facetCount(page, "comp:missing2");
  await page.keyboard.press("Escape");
  await tick(page, "comp", "comp:missing2", ["owner:finance team", "comp:missing2"]);
  await expect.poll(() => tabCount(page, "entities")).toBe(1);
  expect(one + more).toBeGreaterThan(1);
});
