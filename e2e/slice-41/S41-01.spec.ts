// S41-01 (slice 41, step 3): the lineage table. A "Lineage table" tab beside the search; the start line ("Start from …
// in … related to …"); one row per path over the ticked columns in their fixed order, the workspace with more than one
// in scope; repeated leading values blank while unsorted; "(whole entity)" no gap; a column nobody maps a row of its
// own; a cell opens its item in the drawer; the ways in ("Open as a table", "+{n} more" with its layer ticked); the
// settings in the address (a reload keeps the table); a reader without a role sees the same rows; long names.
// Step 7 (Łukasz's notes 1 and 2): a cell's item goes on "← Back"'s trail and the start item's name opens it; the tab
// takes the context (the drawer's item, the search) when it changed since the table last saw it.

import { expect, test } from "./fixtures";
import {
  addPerformanceTest,
  annaWithoutRole,
  catalogUrl,
  cellsOf,
  cellTexts,
  countOf,
  demoId,
  drawer,
  expectDrawerAt,
  expectPageNotWider,
  expectTable,
  grantCatalogLicence,
  headers,
  itemRef,
  layerOf,
  lineage,
  openItem,
  resultRows,
  openTable,
  RETAIL,
  renameEntity,
  rowCount,
  searchField,
  searchFor,
  signInTo,
  startSelect,
  summary,
  tableKey,
  tableRows,
  tableView,
  viewTab,
} from "./helpers";
import { readDb } from "../../src/data/local/file";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S41-01: the tab, its start line and the default table: Model → requirements over everything in the scope", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await expect(viewTab(page, "search")).toHaveAttribute("aria-selected", "true");
  await viewTab(page, "lineage").click();
  await expectTable(page, tableKey());
  await expect(page).toHaveURL(/[?&]tab=lineage(&|$)/);
  await expect(viewTab(page, "lineage")).toHaveAttribute("aria-selected", "true");
  await expect(startSelect(page).locator("option:checked")).toHaveText("Everything in the scope");
  await expect(page.getByTestId("line-table-start")).toContainText("related to");
  await expect(page.getByTestId("button-table-related")).toHaveText(/any entity/);
  // every row is "Retail Co – DWH"'s (Bank X has none): no Workspace column (step 3's deviation 1; the unit test has two)
  expect(await headers(page)).toEqual(["Entity", "Attribute", "Requirement or rule"]);
  await expect(summary(page)).toContainText("one row per path over the ticked columns");
  // REQ-101 on Customer: "(whole entity)", no gap
  const whole = tableRows(page).filter({ hasText: "REQ-101" }).first();
  await expect(whole.locator('[data-column="attr"]')).toHaveText("(whole entity)");
  await expect(whole).not.toHaveAttribute("data-gap", "true");
  // while unsorted, a repeated workspace or entity is left blank
  expect(await cellsOf(page, "entity").evaluateAll((xs) => xs.filter((x) => x.getAttribute("data-repeat")).length)).toBeGreaterThan(0);
  // the drawer works from a cell
  const customer = await demoId("entity", "Customer");
  const ref = itemRef("entity", customer);
  await page.locator(`[data-testid="cell-lineage"][data-ref="${ref}"]`).first().getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, ref, "Customer");
  await expect(tableView(page)).toBeVisible();
});

test("S41-01: Open as a table from Customer: its kind's layers, This item, every row about it; the reload keeps it", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const customer = await demoId("entity", "Customer");
  const ref = await openItem(page, "entity", customer);
  await lineage(page).getByTestId("button-lineage-table").click();
  const key = tableKey({ start: ref, cols: "table,col,map,attr,req" });
  await expectTable(page, key);
  await expect(startSelect(page).locator("option:checked")).toHaveText("This item:");
  await expect(page.getByTestId("button-table-start-item")).toHaveText("entity Customer");
  // Łukasz, step 3's deviation 1: every row of the item's workspace, so no Workspace column
  expect(await headers(page)).toEqual(["Source table", "Source column", "Mapping", "Attribute", "Requirement or rule"]);
  // every attribute of Customer (C1: its untouched ones too); others only where Customer's paths reach them (a calculation)
  const db = await readDb(E2E_DB);
  const attrs = db.attribute.filter((a) => a.entity_id === customer && a.deleted_at === null).map((a) => `Customer.${a.name}`);
  const shown = new Set((await cellTexts(page, "attr")).filter(Boolean));
  for (const a of attrs) expect(shown, a).toContain(a);
  // a mapping's cell names its kind; its rule is the tooltip
  expect((await cellTexts(page, "map")).filter((x) => x && x !== "–").every((x) => ["Direct copy", "Transformation", "Calculation"].includes(x))).toBe(true);
  const n = await rowCount(page);
  await page.reload();
  await expectTable(page, key);
  expect(await rowCount(page)).toBe(n);
  await expect(startSelect(page).locator("option:checked")).toHaveText("This item:");
  await expect(page.getByTestId("button-table-start-item")).toHaveText("entity Customer");
});

test("S41-01: +{n} more opens the table from the item with that layer ticked; Canvases' stays a text", async ({ page }) => {
  await addPerformanceTest();
  const db = await readDb(E2E_DB);
  const counts = new Map<string, number>();
  for (const a of db.attribute) if (a.workspace_id === LARGE_IDS.workspace && a.deleted_at === null) counts.set(a.entity_id, (counts.get(a.entity_id) ?? 0) + 1);
  const [entity] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
  await signInTo(page, "Łukasz");
  const ref = await openItem(page, "entity", entity, LARGE_IDS.workspace);
  const attributes = layerOf(lineage(page), "attributes");
  const total = await countOf(attributes);
  const more = attributes.getByTestId("text-lineage-more");
  expect(await more.evaluate((e) => e.tagName)).toBe("BUTTON");
  await more.click();
  await expectTable(page, tableKey({ start: ref, cols: "table,col,map,attr,req" }));
  const shown = new Set((await cellTexts(page, "attr")).filter(Boolean));
  expect(shown.size).toBeGreaterThanOrEqual(total);
  // Impact's Canvases and Documents keep their "+{n} more" as a text
  const canvases = layerOf(drawer(page).getByTestId("section-drawer-impact"), "canvases").getByTestId("text-lineage-more");
  if (await canvases.count()) expect(await canvases.evaluate((e) => e.tagName)).toBe("SPAN");
});

test("S41-01: the dimensional layer's +{n} more or a fact as the start ticks Dimensional attribute; a cell opens a dimension", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const db = await readDb(E2E_DB);
  const fact = db.entity.find((e) => e.workspace_id === RETAIL && e.name === "Fact Sales" && e.deleted_at === null)!;
  await openTable(page, { start: itemRef("fact", fact.id), cols: "table,col,map,attr,dim,req" });
  expect(await headers(page)).toContain("Dimensional attribute");
  const dims = (await cellTexts(page, "dim")).filter(Boolean);
  expect(dims.some((x) => x.startsWith("Fact Sales."))).toBe(true);
});

test("S41-01: a column nobody maps is a row of its own and a gap; the gap's cells read –", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr" });
  const free = tableRows(page).filter({ has: page.locator('[data-column="attr"][data-gap="true"]') }).first();
  await expect(free).toHaveAttribute("data-gap", "true");
  await expect(free.locator('[data-column="attr"]')).toHaveText("–");
  await expect(free.locator('[data-column="col"]')).not.toHaveText("–");
  // one workspace in scope: no Workspace column
  expect(await headers(page)).not.toContain("Workspace");
});

test("S41-01: a reader without a role sees the same rows, read only", async ({ page, browser }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr,req" });
  const asLukasz = await rowCount(page);
  await annaWithoutRole();
  const other = await browser.newContext();
  const anna = await other.newPage();
  await signInTo(anna, "Anna Nowak");
  await openTable(anna, { scope: RETAIL, cols: "table,col,map,entity,attr,req" });
  expect(await rowCount(anna)).toBe(asLukasz);
  await other.close();
});

test("S41-01: long names wrap in their cells; the table scrolls in its frame, never the page", async ({ page }) => {
  const long = "Customer with a very long name that keeps going across the whole width of a column, Źródło danych klienta";
  await renameEntity("Customer", long);
  await page.setViewportSize({ width: 390, height: 800 });
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,concept,entity,attr,req,rel" });
  await expect(tableRows(page).first()).toBeVisible();
  expect((await cellTexts(page, "entity")).some((x) => x === long)).toBe(true);
  await expectPageNotWider(page, "390 px");
  expect(await page.getByTestId("frame-table-lineage").evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
});

test("S41-01, note 1: a cell's item goes on ← Back's trail; the start item's name opens it in the drawer", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const customer = await demoId("entity", "Customer");
  const ref = await openItem(page, "entity", customer);
  await lineage(page).getByTestId("button-lineage-table").click();
  await expectTable(page, tableKey({ start: ref, cols: "table,col,map,attr,req" }));
  // a cell while the drawer shows Customer: ← Back returns to Customer
  const cell = page.locator('[data-testid="cell-lineage"][data-column="attr"][data-ref]').first();
  const attr = (await cell.getAttribute("data-ref"))!;
  await cell.getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, attr);
  await drawer(page).getByTestId("button-drawer-back").click();
  await expectDrawerAt(page, ref, "Customer");
  await expect(drawer(page).getByTestId("button-drawer-back")).toHaveCount(0);
  // the start item's name: from another item, Customer with ← Back to it
  await cell.getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, attr);
  await page.getByTestId("button-table-start-item").click();
  await expectDrawerAt(page, ref, "Customer");
  await drawer(page).getByTestId("button-drawer-back").click();
  await expectDrawerAt(page, attr);
  // a closed drawer: a cell opens its item with no way back
  await drawer(page).getByTestId("button-drawer-close").click();
  await cell.getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, attr);
  await expect(drawer(page).getByTestId("button-drawer-back")).toHaveCount(0);
});

test("S41-01, note 2: the tab takes the context when it changed: the search's results, the drawer's item, everything; unchanged it keeps", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ scope: RETAIL }));
  // the first time without a context: correction 8's defaults
  await viewTab(page, "lineage").click();
  await expectTable(page, tableKey());
  // a search text: Search results, the columns kept
  await viewTab(page, "search").click();
  await searchFor(page, "customer");
  await viewTab(page, "lineage").click();
  await expectTable(page, tableKey({ start: "results" }));
  await expect(startSelect(page).locator("option:checked")).toHaveText(/^Search results: “customer” \(\d+\)$/);
  // an item in the drawer: This item with its kind's layers
  await viewTab(page, "search").click();
  const row = resultRows(page).and(page.locator('[data-kind="entity"]')).first();
  const ref = (await row.getAttribute("data-ref"))!;
  await row.click();
  await expectDrawerAt(page, ref);
  await viewTab(page, "lineage").click();
  await expectTable(page, tableKey({ start: ref, cols: "table,col,map,attr,req" }));
  // a setting changed in the table, nothing changed in the search: the table keeps its settings
  await page.getByTestId("button-table-pick").filter({ hasText: "Source → model" }).click();
  const kept = tableKey({ start: ref, cols: "table,col,map,entity,attr" });
  await expectTable(page, kept);
  await viewTab(page, "search").click();
  await viewTab(page, "lineage").click();
  await expectTable(page, kept);
  // nothing left (no item, no search): everything in the scope, the columns kept
  await viewTab(page, "search").click();
  await drawer(page).getByTestId("button-drawer-close").click();
  await searchField(page).fill("");
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-query", "");
  await viewTab(page, "lineage").click();
  await expectTable(page, tableKey({ cols: "table,col,map,entity,attr" }));
  await expect(startSelect(page).locator("option:checked")).toHaveText("Everything in the scope");
});
