// Slice 40's helpers: the drawer's Lineage and Impact (S40-01, S40-02). Slice 39's helpers sign in, grant the licence,
// search and open the drawer; these read the two sections, their layers and nodes, and make a reader without a role in
// "Retail Co – DWH" (its switch on, Anna's role removed) as test data.

import { expect, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";
import { catalogUrl, drawer, expectDrawerAt, itemRef, RETAIL, SEED_IDS, showInCatalog } from "../slice-39/helpers";

import { chooseOption } from "../choose";
export * from "../slice-39/helpers";

export const lineage = (page: Page) => drawer(page).getByTestId("section-drawer-lineage");
export const impact = (page: Page) => drawer(page).getByTestId("section-drawer-impact");
/** A section's layer by its key (`tables`, `columns`, `attributes`, `entities`, `dimensional`, `requirements`; Impact's `fed`, `calculated`, `relationships`, `canvases`, `documents`). */
export const layerOf = (section: ReturnType<typeof lineage>, key: string) => section.locator(`[data-testid="row-lineage-layer"][data-layer="${key}"]`);
export const layerKeys = (section: ReturnType<typeof lineage>) => section.getByTestId("row-lineage-layer").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-layer")));
export const nodes = (layer: ReturnType<typeof layerOf>) => layer.getByTestId("node-lineage");
export const nodeNamed = (layer: ReturnType<typeof layerOf>, name: string) => nodes(layer).filter({ hasText: name });

/** Opens an item's drawer by its own address (slice 39, C7) and waits for its answer. */
export async function openItem(page: Page, kind: string, id: string, ws: string = RETAIL) {
  const ref = itemRef(kind, id, ws);
  await page.goto(catalogUrl({ item: ref }));
  await expectDrawerAt(page, ref);
  return ref;
}

/** Test data: Anna without a role in "Retail Co – DWH" (her membership removed), with its switch on so she reads it. */
export async function annaWithoutRole() {
  await showInCatalog(RETAIL, true);
  const db = await readDb(E2E_DB);
  db.workspace_member = db.workspace_member.filter((m) => !(m.workspace_id === RETAIL && m.user_id === SEED_IDS.userAnna));
  await writeDb(E2E_DB, db);
}

/** The number a layer's heading counts. */
export const countOf = async (layer: ReturnType<typeof layerOf>) => Number((await layer.getByTestId("text-lineage-count").textContent())!.replace(/,/g, ""));

/** No sideways scroll in the drawer or the page. */
export async function expectNoSidewaysScroll(page: Page, what: string) {
  expect(await drawer(page).evaluate((e) => e.scrollWidth - e.clientWidth), `${what}: the drawer`).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${what}: the page`).toBeLessThanOrEqual(0);
}

// ---- step 4: the facets (S40-03) ----

export const filtersButton = (page: Page) => page.getByTestId("button-catalog-filters");
export const facetChip = (page: Page, facet: string) => page.locator(`[data-testid="button-catalog-facet"][data-facet="${facet}"]`);
export const facetPopover = (page: Page) => page.getByTestId("popover-catalog-facet");
export const facetValue = (page: Page, token: string) => facetPopover(page).locator(`[data-testid="check-facet-value"][data-token="${token}"]`);
/** A value's count in the open pop-over (its label's `<b>`). */
export const facetCount = async (page: Page, token: string) =>
  Number((await facetPopover(page).locator("label").filter({ has: page.locator(`[data-token="${token}"]`) }).getByTestId("text-facet-count").textContent())!.replace(/,/g, ""));
export const filtersText = (page: Page) => page.getByTestId("text-catalog-filters");

/** Waits until the page shows the answer for these filters (its `<main>`'s `data-filters`). */
export async function expectFilters(page: Page, tokens: readonly string[]) {
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-filters", tokens.join("|"));
}

/** Opens a chip's pop-over (the filters open first), ticks a value and waits for the answer. */
export async function tick(page: Page, facet: string, token: string, expected: readonly string[]) {
  if (!(await facetChip(page, facet).isVisible())) await filtersButton(page).click();
  await facetChip(page, facet).click();
  // the box shows what the answer ticks, so a click (Playwright's check() would expect it ticked at once)
  await facetValue(page, token).click();
  await expectFilters(page, expected);
  await page.keyboard.press("Escape");
  await expect(facetPopover(page)).toHaveCount(0);
}

/** A kind tab's count. */
export const tabCount = async (page: Page, kind: string) =>
  Number((await page.locator(`[data-testid="tab-catalog-kind"][data-kind="${kind}"]`).textContent())!.replace(/^\D+/, "").replace(/,/g, ""));

// ---- step 5: the conditions and the query line (S40-04) ----

export const conditionChips = (page: Page) => page.getByTestId("chip-catalog-condition");
export const conditionDialog = (page: Page) => page.getByTestId("dialog-catalog-condition");
export const queryText = (page: Page) => page.getByTestId("text-catalog-query");

/** Waits until the page shows the answer for these conditions (its `<main>`'s `data-conditions`). */
export async function expectConditions(page: Page, tokens: readonly string[]) {
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-conditions", tokens.join(";"));
}

/** Adds a condition through the dialog (the filters open first) and waits for the answer. */
export async function addCondition(page: Page, o: { has: boolean; layer: string; field?: string; values?: readonly string[] }, expected: readonly string[]) {
  if (!(await page.getByTestId("button-catalog-add-condition").isVisible())) await page.getByTestId("button-catalog-filters").click();
  await page.getByTestId("button-catalog-add-condition").click();
  const d = conditionDialog(page);
  await expect(d).toBeVisible();
  await d.getByTestId("seg-condition-has").getByRole("button", { name: o.has ? "Has" : "Has no", exact: true }).click();
  await chooseOption(d.getByTestId("select-condition-layer"), o.layer);
  if (o.field) {
    await chooseOption(d.getByTestId("select-condition-field"), o.field);
    for (const v of o.values ?? []) await d.locator(`[data-testid="check-condition-value"][data-value="${v}"]`).check();
  }
  await d.getByTestId("button-condition-save").click();
  await expect(d).toHaveCount(0);
  await expectConditions(page, expected);
}
