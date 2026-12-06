// S45-01 (slice 45, step 2): the meter and the section of checks. An item of the five kinds shows a meter ("2/4") first
// among its marks in the drawer's header (orange while something is missing, green when complete, its title naming what
// is missing), and "{met}/{total} filled" among its marks in the results only while something is missing. The section
// "Completeness" comes last, after Responsibility: one row per check, ✓ met or ○ missing with where it is filled.
// Inherited owners and stewards count as met. The demo with slice 44's owners and stewards (CRM: Piotr Wiśniewski and
// Anna Nowak; Sales Order: Finance team).

import { expect, test } from "./fixtures";
import { catalogUrl, checkRows, compSection, demoId, grantCatalogLicence, meter, openItem, rowNamed, searchFor, sectionOrder, signInTo } from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S45-01: an entity's meter and checks: Sales Order 2/4, the unfed attributes counted, the section last", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Sales Order"));
  await expect(meter(page)).toHaveText("2/4");
  await expect(meter(page)).toHaveAttribute("title", "Completeness of the metadata: 2 of 4 filled; missing: Data steward, 2 attributes not fed");
  // the meter first among the marks
  await expect(page.getByTestId("text-drawer-marks").locator(":scope > *").first()).toHaveAttribute("data-testid", "chip-drawer-completeness");
  await expect(compSection(page).getByTestId("text-completeness-filled")).toHaveText("2 of 4 filled");
  expect(await checkRows(page)).toEqual(["✓ Definition", "✓ Owner", "○ Data steward · the catalog entry", "○ 2 attributes not fed · InfoMapper: map or calculate them"]);
  const order = await sectionOrder(page);
  expect(order.at(-1)).toBe("section-drawer-completeness");
  expect(order.at(-2)).toBe("section-drawer-responsibility");
});

test("S45-01: inherited owner and steward are met; a table complete is green; a column's hint names its table or system", async ({ page }) => {
  await signInTo(page, "Łukasz");
  // order_number inherits Sales Order's owner
  await openItem(page, "attribute", await demoId("attribute", "order_number", "Sales Order"));
  expect(await checkRows(page)).toEqual(["✓ Definition", "✓ Fed (mapped or calculated)", "✓ Owner", "○ Data steward · the catalog entry, or its entity"]);
  // customers: its entry's description, CRM's owner and steward, read by mappings
  await openItem(page, "source_table", await demoId("source_table", "customers"));
  await expect(meter(page)).toHaveText("4/4");
  await expect(meter(page)).toHaveAttribute("title", "Completeness of the metadata: 4 of 4 filled");
  await expect(meter(page)).toHaveClass(/text-im-map/);
  expect(await checkRows(page)).toEqual(["✓ Description", "✓ Owner", "✓ Data steward", "✓ Used by the model"]);
  await openItem(page, "source_column", await demoId("source_column", "segment", "customers"));
  await expect(meter(page)).toHaveClass(/text-im-warn/);
  expect(await checkRows(page)).toEqual(["○ Description · the import’s comment, or the catalog entry", "✓ Owner", "✓ Data steward", "○ Used, or marked not needed · InfoMapper: a mapping, or Not needed"]);
});

test("S45-01: personal data needs a rule; a requirement's owner is the model's; other kinds have no completeness", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "attribute", await demoId("attribute", "first_name", "Customer"));
  expect((await checkRows(page)).at(-1)).toBe("○ Personal data covered by a rule · InfoMapper: link a data quality rule");
  // email's own requirement REQ-103 is a Data quality rule
  await openItem(page, "attribute", await demoId("attribute", "email", "Customer"));
  expect((await checkRows(page)).at(-1)).toBe("✓ Personal data covered by a rule");
  await openItem(page, "requirement", await demoId("requirement", "REQ-101"));
  expect(await checkRows(page)).toEqual(["✓ Owner", "○ Data steward · the catalog entry", "✓ Traced to the model"]);
  // a source system has none: no meter, no section
  await page.goto(catalogUrl());
  await searchFor(page, "CRM");
  await rowNamed(page, "source_system", "CRM").click();
  await expect(page.getByTestId("details-catalog-item")).toHaveAttribute("data-kind", "source_system");
  await expect(meter(page)).toHaveCount(0);
  await expect(compSection(page)).toHaveCount(0);
});

test("S45-01: the results show '{met}/{total} filled' only while something is missing", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await searchFor(page, "order");
  const order = rowNamed(page, "entity", "Sales Order");
  await expect(order.getByTestId("text-result-completeness")).toHaveText("2/4 filled");
  await expect(order.getByTestId("text-result-completeness")).toHaveAttribute("title", "Completeness: 2 of 4 filled");
  await searchFor(page, "customers");
  await expect(rowNamed(page, "source_table", "customers")).toBeVisible();
  await expect(rowNamed(page, "source_table", "customers").getByTestId("text-result-completeness")).toHaveCount(0);
  // a kind without completeness: none
  await searchFor(page, "CRM");
  await expect(rowNamed(page, "source_system", "CRM").getByTestId("text-result-completeness")).toHaveCount(0);
});

test("S45-01: a change in InfoMapper shows on the next read", async ({ page }) => {
  const { readDb, writeDb } = await import("../../src/data/local/file");
  const { E2E_DB } = await import("../config");
  await signInTo(page, "Łukasz");
  const items = await demoId("source_table", "items");
  await openItem(page, "source_table", items);
  await expect(meter(page)).toHaveText("0/4");
  const db = await readDb(E2E_DB);
  db.source_table.find((t) => t.id === items)!.comment = "Item master";
  await writeDb(E2E_DB, db);
  await page.reload();
  await expect(meter(page)).toHaveText("1/4");
  expect((await checkRows(page))[0]).toBe("✓ Description");
});
