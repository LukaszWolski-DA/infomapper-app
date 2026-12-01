// S41-02 (slice 41, step 3): working with the table. The quick picks (the active one marked), "Columns · n ▾", "Show ▾"
// (Data types, Statuses, Classifications, "Only rows with a gap" with its tooltip), "Filter the rows" (every word, 150 ms
// after the last keystroke), the gaps (a break from the source to the model) and the summary, sorting in three states,
// "Pick at least one column" and "No rows" with its reason, "Related to" with the picker; every setting in the address.
// Step 7 (Łukasz's notes 3 to 5): ↑ ↓ and j k walk a column of the table, "Previous item" and "Next item" in the drawer;
// the drawer's item ticks its column ("Column added: {Column}"), its rows highlighted, or "{name} is not in these rows."
// with "Start from this item"; a pick in the drawer asks the server for no table.

import { expect, test, type Page } from "./fixtures";
import {
  addPerformanceTest,
  catalogUrl,
  demoId,
  drawer,
  expectDrawerAt,
  itemRef,
  resultRows,
  searchFor,
  cellsOf,
  cellTexts,
  columnCheck,
  columnsButton,
  emptyBox,
  expectPageNotWider,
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
import { readDb } from "../../src/data/local/file";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import { E2E_DB } from "../config";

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

/** The items of a column's cells, in the rows' order (null for none). */
const refsOf = (page: Page, column: string) => cellsOf(page, column).evaluateAll((xs) => xs.map((x) => x.getAttribute("data-ref")));
/** The next row's item after `from` that is another one (the arrows' rule, `nextInColumn`). */
const nextOther = (refs: (string | null)[], from: number, step: 1 | -1) => {
  for (let j = from + step; j >= 0 && j < refs.length; j += step) if (refs[j] && refs[j] !== refs[from]) return j;
  return -1;
};
const toast = (page: Page, text: string) => page.getByTestId("toast").filter({ hasText: text });
const highlighted = (page: Page) => tableRows(page).and(page.locator('[data-current="true"]'));

test("S41-02, note 3: ↑ ↓ and j k walk the column of the cell opened, skipping the same item; the drawer's buttons too", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const cols = "table,col,map,entity,attr";
  await openTable(page, { scope: RETAIL, cols });
  const refs = await refsOf(page, "attr");
  const first = refs.findIndex(Boolean);
  await cellsOf(page, "attr").nth(first).getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, refs[first]!);
  await expect(drawer(page).getByTestId("button-drawer-previous")).toBeDisabled();
  await expect(drawer(page).getByTestId("button-drawer-next")).toBeEnabled();
  await expect(drawer(page).getByTestId("button-drawer-next")).toHaveAttribute("aria-label", "Next item");
  await expect(drawer(page).getByTestId("button-drawer-previous")).toHaveAttribute("aria-label", "Previous item");
  const second = nextOther(refs, first, 1);
  await page.keyboard.press("ArrowDown");
  await expectDrawerAt(page, refs[second]!);
  await expect(highlighted(page).first()).toBeInViewport();
  expect(await highlighted(page).evaluateAll((xs, r) => xs.every((x) => x.querySelector(`[data-ref="${r}"]`)), refs[second]!)).toBe(true);
  const third = nextOther(refs, second, 1);
  await page.keyboard.press("j");
  await expectDrawerAt(page, refs[third]!);
  await page.keyboard.press("k");
  await expectDrawerAt(page, refs[nextOther(refs, third, -1)]!);
  await drawer(page).getByTestId("button-drawer-next").click();
  await expectDrawerAt(page, refs[third]!);
  await drawer(page).getByTestId("button-drawer-previous").click();
  await expectDrawerAt(page, refs[second]!);
  await page.keyboard.press("ArrowUp");
  await expectDrawerAt(page, refs[first]!);
  // the column of the cell opened: a mapping's cells, its own column
  const maps = await refsOf(page, "map");
  const m = maps.findIndex(Boolean);
  await cellsOf(page, "map").nth(m).getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, maps[m]!);
  await page.keyboard.press("ArrowDown");
  await expectDrawerAt(page, maps[nextOther(maps, m, 1)]!);
});

test("S41-02, note 3: in the search, Previous item and Next item move through the results, disabled at the ends", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ scope: RETAIL }));
  await searchFor(page, "customer");
  const refs = await resultRows(page).evaluateAll((xs) => xs.map((x) => x.getAttribute("data-ref")!));
  await resultRows(page).first().click();
  await expectDrawerAt(page, refs[0]!);
  await expect(drawer(page).getByTestId("button-drawer-previous")).toBeDisabled();
  await drawer(page).getByTestId("button-drawer-next").click();
  await expectDrawerAt(page, refs[1]!);
  await drawer(page).getByTestId("button-drawer-previous").click();
  await expectDrawerAt(page, refs[0]!);
  await resultRows(page).last().click();
  await expectDrawerAt(page, refs.at(-1)!);
  await expect(drawer(page).getByTestId("button-drawer-next")).toBeDisabled();
});

test("S41-02, notes 4 and 5: a pick asks for no table; an item of a column not ticked ticks it with a toast; its rows highlighted", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL });
  // the table's own action: its id from a change of the table
  const ids = new Set<string>();
  const onTable = page.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]);
  await pickButton(page, "Full path").click();
  ids.add((await onTable).headers()["next-action"]!);
  await expectTable(page, tableKey({ cols: "table,col,map,entity,attr,req" }));
  await pickButton(page, "Model → requirements").click();
  await expectTable(page, tableKey());
  const asked: string[] = [];
  page.on("request", (r) => {
    const id = r.headers()["next-action"];
    if (r.method() === "POST" && id && ids.has(id)) asked.push(r.url());
  });
  // picks in the drawer: a cell, a chip of a ticked column, ← Back, the arrows
  const customer = itemRef("entity", await demoId("entity", "Customer"));
  const customerCell = page.locator(`[data-testid="cell-lineage"][data-ref="${customer}"]`).first();
  await customerCell.getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, customer, "Customer");
  await expect(highlighted(page).first()).toBeVisible();
  expect(await highlighted(page).count()).toBe(await tableRows(page).filter({ has: page.locator(`[data-ref="${customer}"]`) }).count());
  const attribute = drawer(page).locator('[data-testid="button-drawer-link"][data-kind="attribute"]').first();
  const attributeRef = itemRef("attribute", (await attribute.getAttribute("data-id"))!);
  await attribute.click();
  await expectDrawerAt(page, attributeRef);
  await drawer(page).getByTestId("button-drawer-back").click();
  await expectDrawerAt(page, customer);
  await page.keyboard.press("ArrowDown");
  await expect(drawer(page).getByTestId("details-catalog-item")).not.toHaveAttribute("data-item", customer);
  await expect(drawer(page).getByTestId("details-catalog-item")).not.toHaveAttribute("aria-busy", "true");
  expect(asked, "no table request on a pick").toEqual([]);
  // a concept: its column is not ticked; the table ticks it and says so (one table request)
  await customerCell.getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, customer);
  const concept = drawer(page).locator('[data-testid="button-drawer-link"][data-kind="concept"]').first();
  const conceptRef = itemRef("concept", (await concept.getAttribute("data-id"))!);
  await concept.click();
  await expectDrawerAt(page, conceptRef);
  await expect(toast(page, "Column added: Concept")).toBeVisible();
  await expectTable(page, tableKey({ cols: "concept,entity,attr,req" }));
  expect(asked.length).toBe(1);
  await expect(highlighted(page).first()).toBeInViewport();
  expect(await highlighted(page).count()).toBe(await tableRows(page).filter({ has: page.locator(`[data-ref="${conceptRef}"]`) }).count());
});

test("S41-02, note 4: the drawer's item in none of the rows: the quiet line and Start from this item", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const customer = itemRef("entity", await demoId("entity", "Customer"));
  const product = itemRef("entity", await demoId("entity", "Product"));
  // related to Customer: Product is in none of the rows
  await openTable(page, { scope: RETAIL, cols: "entity,rel", rel: customer, item: product });
  await expectDrawerAt(page, product, "Product");
  const line = page.getByTestId("text-table-missing");
  await expect(line).toContainText("Product is not in these rows.");
  await expect(highlighted(page)).toHaveCount(0);
  await line.getByTestId("button-table-start-here").click();
  await expectTable(page, tableKey({ start: product, cols: "table,col,map,attr,req" }));
  await expect(line).toHaveCount(0);
  await expect(page.getByTestId("button-table-start-item")).toHaveText("entity Product");
});

test("S41-02, note 4 (step 7b): more than 500 rows and the item not in the first 500: the line says so, Start from this item", async ({ page }) => {
  await addPerformanceTest();
  const db = await readDb(E2E_DB);
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: LARGE_IDS.workspace, cols: "entity,attr" });
  expect(await rowCount(page)).toBeGreaterThan(500);
  const shown = new Set(await cellsOf(page, "entity").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-ref"))));
  const later = db.entity.filter((e) => e.workspace_id === LARGE_IDS.workspace && e.deleted_at === null).find((e) => !shown.has(itemRef("entity", e.id, LARGE_IDS.workspace)))!;
  const ref = itemRef("entity", later.id, LARGE_IDS.workspace);
  await openTable(page, { scope: LARGE_IDS.workspace, cols: "entity,attr", item: ref });
  await expectDrawerAt(page, ref, later.name);
  const line = page.getByTestId("text-table-missing");
  await expect(line).toContainText(`${later.name} is not in the first 500 rows.`);
  await line.getByTestId("button-table-start-here").click();
  await expectTable(page, tableKey({ start: ref, cols: "table,col,map,attr,req" }));
});

test("S41-02, step 7b: a short name stays on one line, a long name wraps only at spaces or separators; the page is never wider", async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await signInTo(page, "Łukasz");
    await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr,req" });
    // "Customer" in its cell: one line
    const customer = page.locator('[data-testid="cell-lineage"][data-column="entity"] [data-testid="text-lineage-cell"]').filter({ hasText: /^Customer$/ }).first();
    const lines = await customer.evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
    expect(lines, `Customer at ${width} px`).toBe(1);
    // no cell's text breaks inside a word: each line of a text ends at a space or after a separator
    const broken = await page.getByTestId("text-lineage-cell").evaluateAll((xs) => {
      const out: string[] = [];
      const range = document.createRange();
      for (const x of xs) {
        // every character's line, through the text's nodes (the separators' spans included)
        const chars: { c: string; top: number }[] = [];
        const walk = document.createTreeWalker(x, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
          for (let i = 0; i < n.length; i++) {
            range.setStart(n, i);
            range.setEnd(n, i + 1);
            chars.push({ c: n.data[i]!, top: Math.round(range.getBoundingClientRect().top) });
          }
        }
        for (let i = 1; i < chars.length; i++)
          if (chars[i]!.top > chars[i - 1]!.top + 2 && !/[\s./_→·-]/.test(chars[i - 1]!.c) && chars[i]!.c !== " ") out.push(chars.map((y) => y.c).join(""));
      }
      return out;
    });
    expect(broken, `texts broken inside a word at ${width} px`).toEqual([]);
    await expectPageNotWider(page, `${width} px`);
  }
});
