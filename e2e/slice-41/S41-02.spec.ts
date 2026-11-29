// S41-02 (slice 41, step 3): working with the table. The quick picks (the active one marked), "Columns · n ▾", "Show ▾"
// (Data types, Statuses, Classifications, "Only rows with a gap" with its tooltip), "Filter the rows" (every word, 150 ms
// after the last keystroke), the gaps (a break from the source to the model) and the summary, sorting in three states,
// "Pick at least one column" and "No rows" with its reason, "Related to" with the picker; every setting in the address.

import { expect, test } from "./fixtures";
import {
  cellsOf,
  cellTexts,
  columnCheck,
  columnsButton,
  emptyBox,
  expectTable,
  grantCatalogLicence,
  headers,
  openTable,
  pickButton,
  RETAIL,
  relatedButton,
  rowCount,
  rowFilter,
  showButton,
  showCheck,
  signInTo,
  sortButton,
  summary,
  tableKey,
  tableRows,
} from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const PICKS: [string, string | null, string[]][] = [
  ["Model → requirements", null, ["Entity", "Attribute", "Requirement or rule"]],
  ["Source → model", "table,col,map,entity,attr", ["Source table", "Source column", "Mapping", "Entity", "Attribute"]],
  ["Full path", "table,col,map,entity,attr,req", ["Source table", "Source column", "Mapping", "Entity", "Attribute", "Requirement or rule"]],
  ["Entities and relationships", "entity,rel", ["Entity", "Relationship", "Related entity"]],
  ["Requirements → sources", "col,attr,req", ["Source column", "Attribute", "Requirement or rule"]],
];

test("S41-02: each quick pick ticks its columns and is marked; Columns and Show count what is ticked", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL });
  for (const [label, cols, expected] of PICKS) {
    await pickButton(page, label).click();
    await expectTable(page, tableKey(cols ? { cols } : {}));
    await expect(pickButton(page, label)).toHaveAttribute("aria-pressed", "true");
    expect(await headers(page)).toEqual(expected);
    await expect(columnsButton(page)).toHaveText(new RegExp(`Columns · ${expected.filter((h) => h !== "Related entity").length}`));
  }
  // a column ticked by hand: no pick is marked
  await columnsButton(page).click();
  await columnCheck(page, "concept").click();
  await expectTable(page, tableKey({ cols: "col,concept,attr,req" }));
  await page.keyboard.press("Escape");
  expect(await page.locator('[data-testid="button-table-pick"][aria-pressed="true"]').count()).toBe(0);
  await expect(showButton(page)).toHaveText(/Show · 1/);
});

test("S41-02: no column: Pick at least one column; nothing matches: No rows with its reason", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "entity" });
  await columnsButton(page).click();
  await columnCheck(page, "entity").click();
  await expectTable(page, tableKey({ cols: "" }));
  await page.keyboard.press("Escape");
  await expect(emptyBox(page)).toHaveAttribute("data-reason", "columns");
  await expect(emptyBox(page)).toContainText("Pick at least one column");
  await expect(emptyBox(page)).toContainText("Tick the layers you need, or start from a quick pick.");
  await openTable(page, { scope: RETAIL, lf: "zzzzqqq" });
  await expect(emptyBox(page)).toContainText("No rows");
  await expect(emptyBox(page)).toContainText("Nothing in the scope matches. Start from something else, or widen the scope.");
  await openTable(page, { scope: RETAIL, cols: "entity,attr", show: "status,gaps", lf: "Customer email" });
  await expect(emptyBox(page)).toContainText("No gaps here: every row has all its columns.");
});

test("S41-02: Show: data types under the cells, statuses; Only rows with a gap keeps the breaks from source to model", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr,req", show: "" });
  const all = await rowCount(page);
  const gaps = Number((await summary(page).textContent())!.match(/([\d,]+) with a gap/)![1]!.replace(/,/g, ""));
  expect(gaps).toBeGreaterThan(0);
  await showButton(page).click();
  await showCheck(page, "types").click();
  await expectTable(page, tableKey({ cols: "table,col,map,entity,attr,req", show: "types" }));
  expect(await cellsOf(page, "attr").locator("small").count()).toBeGreaterThan(0);
  const gapCheck = showCheck(page, "gaps");
  await expect(gapCheck).toHaveAttribute("title", "A missing source table, column, mapping, entity or attribute.");
  await gapCheck.click();
  await expectTable(page, tableKey({ cols: "table,col,map,entity,attr,req", show: "types,gaps" }));
  await page.keyboard.press("Escape");
  expect(await rowCount(page)).toBe(gaps);
  expect(gaps).toBeLessThan(all);
  expect(await tableRows(page).evaluateAll((xs) => xs.every((x) => x.getAttribute("data-gap") === "true"))).toBe(true);
  // a requirement left empty is no gap: the gap is in the source or model cells
  expect(await tableRows(page).evaluateAll((xs) => xs.every((x) => ["table", "col", "map", "entity", "attr"].some((c) => x.querySelector(`[data-column="${c}"][data-gap="true"]`))))).toBe(true);
});

test("S41-02: Filter the rows: every word in some cell, folded; the address keeps it", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr,req" });
  const all = await rowCount(page);
  await rowFilter(page).fill("CUSTOMER emaIL");
  await expectTable(page, tableKey({ cols: "table,col,map,entity,attr,req", lf: "CUSTOMER emaIL" }));
  const n = await rowCount(page);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(all);
  expect((await cellTexts(page, "attr")).every((x) => /email/i.test(x))).toBe(true);
  await page.reload();
  await expectTable(page, tableKey({ cols: "table,col,map,entity,attr,req", lf: "CUSTOMER emaIL" }));
  await expect(rowFilter(page)).toHaveValue("CUSTOMER emaIL");
  expect(await rowCount(page)).toBe(n);
});

test("S41-02: sorting in three states: ascending, descending, back to the grouped order; empty cells last", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const cols = "table,col,map,entity,attr";
  await openTable(page, { scope: RETAIL, cols });
  const grouped = await cellTexts(page, "col");
  const header = sortButton(page, "col");
  await header.click();
  await expectTable(page, tableKey({ cols, sort: "col.asc" }));
  await expect(page.locator("th").filter({ has: header })).toHaveAttribute("aria-sort", "ascending");
  await expect(header).toContainText("↑");
  const asc = await cellTexts(page, "col");
  const filled = asc.filter((x) => x !== "–");
  expect(filled).toEqual([...filled].sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" })));
  expect(asc.slice(asc.indexOf("–") >= 0 ? asc.indexOf("–") : asc.length).every((x) => x === "–")).toBe(true);
  // while sorted, every value is written out
  expect(await cellsOf(page, "table").evaluateAll((xs) => xs.some((x) => x.getAttribute("data-repeat")))).toBe(false);
  await header.click();
  await expectTable(page, tableKey({ cols, sort: "col.desc" }));
  await expect(header).toContainText("↓");
  const desc = (await cellTexts(page, "col")).filter((x) => x !== "–");
  expect(desc).toEqual([...filled].reverse());
  await header.click();
  await expectTable(page, tableKey({ cols }));
  await expect(page.locator("th").filter({ has: header })).toHaveAttribute("aria-sort", "none");
  expect(await cellTexts(page, "col")).toEqual(grouped);
});

test("S41-02: Related to: the picker narrows to an entity and the entities related to it directly", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "entity,rel" });
  await relatedButton(page).click();
  const picker = page.getByTestId("picker-table-related");
  await expect(picker).toBeVisible();
  await page.keyboard.type("Customer");
  await picker.getByTestId("picker-item").filter({ hasText: /^Customer$/ }).click();
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-table", /rel=entity/);
  await expect(relatedButton(page)).toHaveText(/Customer/);
  const entities = new Set((await cellTexts(page, "entity")).filter((x) => x && x !== "–"));
  expect(entities.has("Customer")).toBe(true);
  expect(entities.has("Product")).toBe(false);
  // every relationship shown is one of Customer's
  const related = new Set((await cellTexts(page, "relEnt")).filter((x) => x && x !== "–"));
  for (const e of entities) if (e !== "Customer") expect(related.has("Customer"), e).toBe(true);
});
