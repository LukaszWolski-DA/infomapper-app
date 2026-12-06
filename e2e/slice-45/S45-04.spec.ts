// S45-04 (slice 45, step 2): owner, steward and tags in the exports, tags and people in the lineage table's Show. The
// results' CSV and Markdown gain Tags, Owner and Data steward after Classifications (the effective owner and steward, own
// or inherited; empty when none). Show gains "Tags" and "Owner and steward" (Q-C a), both off by default, each under
// every ticked column's item; the table's exports carry what Show shows, "{Column} tags", "{Column} owner" and
// "{Column} steward" after each column. The demo: customers inherits CRM's owner Piotr Wiśniewski and steward Anna Nowak.

import { expect, test } from "./fixtures";
import { catalogUrl, cellsOf, download, exportButton, grantCatalogLicence, openTable, RETAIL, resultRows, rowCount, showButton, showCheck, signInTo } from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S45-04: the results' CSV and Markdown: Tags, Owner and Data steward after Classifications", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ q: "customer", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await exportButton(page, "results", "csv").click();
  const csv = await download(page);
  const lines = csv.text.split("\r\n");
  expect(lines[0]).toBe("Kind;Item;Workspace;Details;Definition;Classifications;Tags;Owner;Data steward");
  // inherited from CRM
  expect(lines.find((x) => x.startsWith("Source table;customers;"))!.endsWith(";#CRM;Piotr Wiśniewski;Anna Nowak")).toBe(true);
  // a kind without Responsibility: empty
  expect(lines.find((x) => x.startsWith("Concept;Customer;"))!.endsWith(";;;")).toBe(true);
  await page.keyboard.press("Escape");
  await exportButton(page, "results", "md").click();
  const md = (await page.getByTestId("text-export").textContent())!;
  expect(md).toContain("| Kind | Item | Workspace | Details | Definition | Classifications | Tags | Owner | Data steward |");
  expect(md.split("\n").find((x) => x.startsWith("| Source table | `customers` |"))!.endsWith("| #CRM | Piotr Wiśniewski | Anna Nowak |")).toBe(true);
  await page.keyboard.press("Escape");
  // own tags, own owner, no steward: empty
  await page.goto(catalogUrl({ q: "#Contact data", scope: RETAIL }));
  await expect(resultRows(page)).toHaveCount(1);
  await exportButton(page, "results", "csv").click();
  expect((await download(page)).text.split("\r\n")[1]!.endsWith(";#Core, #Contact data;Łukasz;")).toBe(true);
});

test("S45-04: Show's Tags and Owner and steward, off by default, under each ticked column's item", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr" });
  await showButton(page).click();
  await expect(showCheck(page, "tags")).not.toBeChecked();
  await expect(showCheck(page, "people")).not.toBeChecked();
  await expect(showCheck(page, "tags")).toHaveAccessibleName("Tags");
  await expect(showCheck(page, "people")).toHaveAccessibleName("Owner and steward");
  await expect(page.getByTestId("text-lineage-tags")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await openTable(page, { scope: RETAIL, cols: "table,col,map,entity,attr", show: "status,tags,people" });
  const customers = cellsOf(page, "table").filter({ has: page.getByTestId("text-lineage-cell").getByText("customers", { exact: true }) }).first();
  await expect(customers.getByTestId("text-lineage-tags")).toHaveText("#CRM");
  await expect(customers.getByTestId("text-lineage-people")).toHaveText("Owner: Piotr Wiśniewski · Steward: Anna Nowak");
  const customer = cellsOf(page, "entity").filter({ has: page.getByTestId("text-lineage-cell").getByText("Customer", { exact: true }) }).first();
  await expect(customer.getByTestId("text-lineage-tags")).toHaveText("#Core #CRM");
  // Customer has no owner or steward of its own or inherited: no line
  await expect(customer.getByTestId("text-lineage-people")).toHaveCount(0);
});

test("S45-04: the table's CSV carries what Show shows, per ticked column", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openTable(page, { scope: RETAIL, cols: "table,entity", show: "tags,people" });
  const n = await rowCount(page);
  await exportButton(page, "table", "csv").click();
  const csv = await download(page);
  const lines = csv.text.split("\r\n").slice(0, -1);
  expect(lines[0]).toBe("Source table;Source table tags;Source table owner;Source table steward;Entity;Entity tags;Entity owner;Entity steward");
  expect(lines).toHaveLength(n + 1);
  expect(lines.some((x) => x.startsWith("customers;#CRM;Piotr Wiśniewski;Anna Nowak;Customer;#Core, #CRM;;"))).toBe(true);
  await page.keyboard.press("Escape");
  // without the ticks, none of these columns
  await openTable(page, { scope: RETAIL, cols: "table,entity", show: "types" });
  await exportButton(page, "table", "csv").click();
  expect((await download(page)).text.split("\r\n")[0]).toBe("Source table;Entity");
});
