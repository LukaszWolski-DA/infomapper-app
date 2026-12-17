// S41-04 (slice 41, step 4): CSV. "CSV" next to "Markdown" above the lineage table and above the results, the same
// dialog with "Copy" and "Download .csv". Always semicolons, UTF-8 with a byte order mark, CRLF, quotes where needed; a
// value starting with "=", "+", "-" or "@" gets a leading apostrophe. The table: a header row, Show's details as columns,
// every row, empty cells empty. The results: Kind, Item, Workspace, Details, Definition, Classifications. No CSV for an
// item. Copy takes the text without the byte order mark.

import fs from "node:fs";
import { expect, test, type Page } from "./fixtures";
import { catalogUrl, demoId, grantCatalogLicence, openItem, openTable, RETAIL, resultRows, rowCount, signInTo } from "./helpers";
import { readDb, writeDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const exportButton = (page: Page, what: string, format: string) => page.locator(`[data-testid="button-export"][data-what="${what}"][data-format="${format}"]`);
/** The file the dialog downloads: its name and its bytes. */
async function download(page: Page) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByTestId("button-export-download").click()]);
  return { name: file.suggestedFilename(), bytes: fs.readFileSync((await file.path())!) };
}

test("S41-04: the lineage table as CSV: the byte order mark, semicolons, CRLF, every row, details as columns, a formula guarded", async ({ page, context }) => {
  // test data: a transformation whose rule Excel would run as a formula
  const db = await readDb(E2E_DB);
  const email = await demoId("attribute", "email", "Customer");
  const mapping = db.mapping.find((m) => m.attribute_id === email && m.deleted_at === null)!;
  Object.assign(mapping, { kind: "transform", rule_expression: "=LOWER(email_addr)" });
  await writeDb(E2E_DB, db);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr,req", show: "types,status,classes" });
  const n = await rowCount(page);
  await exportButton(page, "table", "csv").click();
  await expect(page.getByTestId("dialog-export")).toContainText("semicolons between the fields and UTF-8");
  await expect(page.getByTestId("button-export-download")).toHaveText("Download .csv");
  const file = await download(page);
  expect(file.name).toBe("lineage-all.csv");
  expect([...file.bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const text = file.bytes.toString("utf8").slice(1);
  expect(text.endsWith("\r\n")).toBe(true);
  const lines = text.split("\r\n").slice(0, -1);
  expect(lines[0]).toBe(
    "Source table;Source table classifications;Source column;Source column type;Source column classifications;Mapping;Mapping status;Rule;Entity;Attribute;Attribute type;Attribute marks;Requirement or rule;Requirement or rule status;Requirement kind",
  );
  expect(lines).toHaveLength(n + 1);
  expect(text).not.toMatch(/(^|;)–(;|\r)/m);
  expect(text).toContain(";'=LOWER(email_addr);");
  await page.getByTestId("button-export-copy").click();
  // fix/dialog-answers-inside: the answer is inside the dialog
  await expect(page.getByTestId("text-export-copy-answer")).toHaveText("CSV copied.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.charCodeAt(0)).not.toBe(0xfeff);
  expect(copied.startsWith("Source table;")).toBe(true);
});

test("S41-04: the results as CSV: Kind, Item, Workspace, Details, Definition, Classifications, every result", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ q: "customer", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  const total = Number((await page.getByTestId("text-catalog-summary").textContent())!.match(/^([\d,]+)/)![1]!.replace(/,/g, ""));
  await exportButton(page, "results", "csv").click();
  const file = await download(page);
  expect(file.name).toBe("infocatalog-customer.csv");
  expect([...file.bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = file.bytes.toString("utf8").slice(1).split("\r\n").slice(0, -1);
  // slice 45 (S45-04): the tags, the owner and the steward after the classifications
  expect(lines[0]).toBe("Kind;Item;Workspace;Details;Definition;Classifications;Tags;Owner;Data steward");
  expect(lines).toHaveLength(total + 1);
  expect(lines.some((x) => x.startsWith("Entity;Customer;Retail Co – DWH;"))).toBe(true);
});

test("S41-04: no CSV for a single item: the drawer offers Markdown only", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Customer"));
  await expect(page.getByTestId("button-drawer-markdown")).toBeVisible();
  await expect(page.getByTestId("drawer-catalog").getByRole("button", { name: "CSV" })).toHaveCount(0);
});
