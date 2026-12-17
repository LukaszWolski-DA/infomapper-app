// S41-03 (slice 41, step 4): Markdown. One dialog with a preview, "Copy", "Download .md" and the line "{lines} lines ·
// {size} {unit} · {file}". An item ("Markdown" in the drawer's header): its front matter, name, kind, path, definition from
// InfoMapper, characteristics, every Lineage item and Impact as counts. The results ("Markdown" above them): the search,
// scope, kind tab and query line in the front matter, every result a row. The lineage table: its settings in the front
// matter, every row, gaps as "–". The preview cut at 60,000 characters with its line; a reader without a role exports
// what the screen shows; the generator "InfoMapper (InfoCatalog)".

import fs from "node:fs";
import { expect, test, type Page } from "./fixtures";
import {
  addPerformanceTest,
  annaWithoutRole,
  catalogUrl,
  demoId,
  expectDrawerAt,
  grantCatalogLicence,
  openItem,
  openTable,
  RETAIL,
  resultRows,
  rowCount,
  signInTo,
} from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const dialog = (page: Page) => page.getByTestId("dialog-export");
const exportButton = (page: Page, what: string, format: string) => page.locator(`[data-testid="button-export"][data-what="${what}"][data-format="${format}"]`);
/** The file the dialog downloads: its name and text. */
async function download(page: Page) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByTestId("button-export-download").click()]);
  return { name: file.suggestedFilename(), text: fs.readFileSync((await file.path())!, "utf8") };
}

test("S41-03: an item as Markdown: front matter, the definition from InfoMapper, its characteristics, every Lineage item, Impact as counts", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signInTo(page, "Łukasz");
  const customer = await demoId("entity", "Customer");
  await openItem(page, "entity", customer);
  await page.getByTestId("button-drawer-markdown").click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toContainText("This item as one Markdown file");
  const text = (await page.getByTestId("text-export").textContent())!;
  expect(text.startsWith('---\nobject: "Customer"\nkind: "Entity"\nworkspace: "Retail Co – DWH"\norganization: "InfoMate"\nsource: "InfoCatalog"\ngenerated: "')).toBe(true);
  expect(text).toContain('generator: "InfoMapper (InfoCatalog)"\n---\n\n# Customer');
  expect(text).toContain("## Definition\n\n*From InfoMapper.*");
  expect(text).toContain("## Characteristics");
  expect(text).toContain("## Lineage\n\nFrom the source table to the requirement.");
  expect(text).toContain("- **Requirements and rules:** `REQ-101 Single view of the customer`");
  expect(text).toMatch(/## Impact\n\nWhat depends on it\.\n\n(- \*\*[^*]+:\*\* \d+\n?)+/);
  // slice 42 (S42-05): "## Catalog" after Impact (this seed has no entries); slice 45 (S45-05): "## Completeness" after it
  expect(text).toContain("## Catalog\n\n_No catalog entry yet._\n\n## Completeness\n");
  // slice 44 (S44-05): "## Responsibility" between Impact and Catalog (this seed sets no one); the other sections come later
  expect(text).toContain("\n\n## Responsibility\n\n- **Owner:** Not set\n- **Data steward:** Not set\n\n## Catalog\n");
  for (const h of ["## Proposals", "## Notes"]) expect(text).not.toContain(h);
  await expect(page.getByTestId("text-export-line")).toHaveText(new RegExp(`^${text.split("\n").length} lines · [\\d.]+ ${"K"}${"B"} · customer\\.md$`));
  const file = await download(page);
  expect(file.name).toBe("customer.md");
  expect(file.text).toBe(text);
  await page.getByTestId("button-export-copy").click();
  // fix/dialog-answers-inside: the answer is inside the dialog
  await expect(page.getByTestId("text-export-copy-answer")).toHaveText("Markdown copied.");
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n")).toBe(text);
});

test("S41-03: the results as Markdown: the search, scope, kind tab and query line in the front matter; every result a row", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ q: "customer", scope: RETAIL, kind: "attributes", c: "has.pii" }));
  await expect(resultRows(page).first()).toBeVisible();
  const total = Number((await page.getByTestId("text-catalog-summary").textContent())!.match(/^([\d,]+)/)![1]!.replace(/,/g, ""));
  await exportButton(page, "results", "md").click();
  const text = (await page.getByTestId("text-export").textContent())!;
  expect(text).toContain('query: "customer"\nscope: "Workspace: Retail Co – DWH"\nkind: "Attributes"\nfilter: "kind = attribute AND text ~ \\"customer\\" AND workspace = \\"Retail Co – DWH\\" AND has personal data"');
  expect(text).toContain(`results: "${total}"`);
  expect(text).toContain(`# InfoCatalog: “customer”\n\n${total} ${total === 1 ? "result" : "results"}.\n\n| Kind | Item | Workspace | Details | Definition | Classifications | Tags | Owner | Data steward |`);
  expect(text.split("\n").filter((x) => x.startsWith("| Attribute |"))).toHaveLength(total);
  const file = await download(page);
  expect(file.name).toBe("infocatalog-customer.md");
});

test("S41-03: the lineage table as Markdown: its settings in the front matter, every row, gaps as –", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr,req", show: "status,gaps", lf: "customer" });
  const n = await rowCount(page);
  await exportButton(page, "table", "md").click();
  const text = (await page.getByTestId("text-export").textContent())!;
  expect(text).toContain('view: "Lineage table"\nstart_from: "Everything in the scope"\nscope: "Workspace: Retail Co – DWH"\ncolumns: "Source table, Source column, Mapping, Entity, Attribute, Requirement or rule"\nrow_filter: "customer"\nonly_gaps: "yes"');
  expect(text).toContain(`# Lineage: Everything in the scope\n\n${n} ${n === 1 ? "row" : "rows"}, one per path over the columns below. An empty cell (–) is a gap.`);
  expect(text).toContain("| Source table | Source column | Mapping | Mapping status | Rule | Entity | Attribute | Requirement or rule | Requirement or rule status | Requirement kind |");
  const body = text.split("\n").filter((x) => x.startsWith("|") && !x.startsWith("| Source table") && !x.startsWith("| --- "));
  expect(body).toHaveLength(n);
  expect(body.every((x) => x.includes("| – |"))).toBe(true);
  const file = await download(page);
  expect(file.name).toBe("lineage-all.md");
});

test("S41-03: a long export's preview is cut at 60,000 characters; Download takes the whole file", async ({ page }) => {
  await addPerformanceTest();
  await signInTo(page, "Łukasz");
  await openTable(page, { cols: "table,col,map,entity,attr,req" });
  await exportButton(page, "table", "md").click();
  await expect(page.getByTestId("text-export-cut")).toHaveText("The preview shows the first 60,000 characters; Copy and Download take the whole file.");
  expect((await page.getByTestId("text-export").textContent())!.length).toBe(60_000);
  const file = await download(page);
  expect(file.text.length).toBeGreaterThan(60_000);
  expect(file.text.split("\n").filter((x) => x.startsWith("|")).length - 2).toBe(await rowCount(page));
});

test("S41-03: a reader without a role exports the rows the screen shows", async ({ page }) => {
  await annaWithoutRole();
  await signInTo(page, "Anna Nowak");
  await openTable(page, { scope: RETAIL });
  const n = await rowCount(page);
  await exportButton(page, "table", "md").click();
  const text = (await page.getByTestId("text-export").textContent())!;
  expect(text).toContain(`rows: "${n}"`);
  const customer = await demoId("entity", "Customer");
  await page.getByTestId("dialog-export").press("Escape");
  await page.locator(`[data-testid="cell-lineage"][data-ref="entity:${RETAIL}:${customer}"]`).first().getByTestId("button-lineage-cell").click();
  await expectDrawerAt(page, `entity:${RETAIL}:${customer}`, "Customer");
});
