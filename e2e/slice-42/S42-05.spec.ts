// S42-05 (slice 42, step 5): shown and searched. A "#" query searches tags only (C6 a: each "#" one tag to the next "#",
// folded); the search also finds a word of an entry's description, on the last tier; a result with an entry has the mark
// "Catalog" and its tags "#Tag" in Details (the one result style, wide and narrow); the drawer's tag chip runs the tag
// search; an item's Markdown has "## Catalog" after Impact (with an entry, without one, on a personal-data item); the
// landing zone's third bullet; a reload keeps a "#" search. The full demo with InfoMate's licence and slice 42's four
// entries (Customer: Core, CRM; Customer.email: Core, Contact data; customers: CRM; CRM: Core).

import { expect, test, type Page } from "./fixtures";
import { boxTags, catalogUrl, demoId, grantCatalogLicence, landing, openItem, resultRows, rowNamed, searchField, searchFor, signInTo } from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

/** The results as "{kind}:{name}", in their order. */
const results = (page: Page) => resultRows(page).evaluateAll((rows) => rows.map((r) => `${r.getAttribute("data-kind")}:${r.querySelector('[data-testid="text-result-name"]')!.textContent}`));

test("S42-05: '#Core' finds the demo's three items and nothing else; '#core' the same; '#Contact data' and '#core #contact data' find Customer.email", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await searchFor(page, "#Core");
  expect((await results(page)).sort()).toEqual(["attribute:email", "entity:Customer", "source_system:CRM"]);
  await searchFor(page, "#core");
  expect((await results(page)).sort()).toEqual(["attribute:email", "entity:Customer", "source_system:CRM"]);
  await searchFor(page, "#Contact data");
  expect(await results(page)).toEqual(["attribute:email"]);
  await searchFor(page, "#core #contact data");
  expect(await results(page)).toEqual(["attribute:email"]);
  // a reload keeps the "#" search (the address holds it as %23)
  await expect(page).toHaveURL(/[?&]q=%23core\+%23contact\+data(&|$)/);
  await page.reload();
  await expect(searchField(page)).toHaveValue("#core #contact data");
  expect(await results(page)).toEqual(["attribute:email"]);
});

test("S42-05: a word of a description finds its item, below an item with the word in its name", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  // "loyalty" is only in Customer's and CRM's catalog descriptions
  await searchFor(page, "loyalty");
  expect((await results(page)).sort()).toEqual(["entity:Customer", "source_system:CRM"]);
  // "crm": the system by its name first; Customer, by its description, after it
  await searchFor(page, "crm");
  const order = await results(page);
  expect(order[0]).toBe("source_system:CRM");
  expect(order.indexOf("entity:Customer")).toBeGreaterThan(0);
});

test("S42-05: the mark 'Catalog' and the tags in Details, wide and narrow", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await searchFor(page, "customer");
  const customer = rowNamed(page, "entity", "Customer");
  for (const width of [1280, 600]) {
    await page.setViewportSize({ width, height: 770 });
    await expect(customer.getByTestId("text-result-marks")).toContainText("Catalog");
    await expect(customer.getByTestId("text-result-tags")).toHaveText("#Core #CRM");
    await expect(customer.getByTestId("text-result-tags")).toBeVisible();
  }
  // an item without an entry has neither
  const number = rowNamed(page, "attribute", "customer_number");
  await expect(number.getByTestId("text-result-marks")).not.toContainText("Catalog");
  await expect(number.getByTestId("text-result-tags")).toHaveCount(0);
});

test("S42-05: the drawer's tag chip runs the tag search in the current scope", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Customer"));
  await boxTags(page).filter({ hasText: "#CRM" }).click();
  await expect(searchField(page)).toHaveValue("#CRM");
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-query", "#CRM");
  expect((await results(page)).sort()).toEqual(["entity:Customer", "source_table:customers"]);
});

/** An item's Markdown as the dialog shows it. */
async function markdownOf(page: Page, kind: string, id: string) {
  await openItem(page, kind, id);
  await page.getByTestId("button-drawer-markdown").click();
  await expect(page.getByTestId("dialog-export")).toBeVisible();
  const text = (await page.getByTestId("text-export").textContent())!;
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("dialog-export")).toHaveCount(0);
  return text;
}

test("S42-05: an item's Markdown has '## Catalog' after Impact: with an entry, without one, on a personal-data item", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const table = await markdownOf(page, "source_table", await demoId("source_table", "customers"));
  expect(table.indexOf("## Catalog")).toBeGreaterThan(table.indexOf("## Impact"));
  expect(table).toMatch(/## Catalog\n\n\*Written in InfoCatalog by Anna Nowak, \d{4}-\d{2}-\d{2} \d{2}:\d{2}\.\*\n\nThe CRM's customer table, exported to the warehouse every night at 02:00\.\n\nTags: #CRM\n\n## Completeness\n/);

  // slice 45 (S45-05): "## Completeness" after "## Catalog"
  const none = await markdownOf(page, "attribute", await demoId("attribute", "segment_code", "Customer"));
  expect(none).toContain("## Catalog\n\n_No catalog entry yet._\n\n## Completeness\n");

  // Customer.email is personal data: its example only counted
  const email = await markdownOf(page, "attribute", await demoId("attribute", "email", "Customer"));
  expect(email).toMatch(/## Catalog\n\n\*Written in InfoCatalog by Anna Nowak, [^*]+\.\*\n\nTags: #Core, #Contact data\n\n1 example, hidden \(personal data\)\.\n\n## Completeness\n/);
  expect(email).not.toContain("@example.com");
});

test("S42-05: the landing zone's InfoCatalog tile, third bullet", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await expect(landing(page)).toBeVisible();
  await expect(landing(page).getByTestId("tile-infocatalog").locator("li").nth(2)).toHaveText("Descriptions, examples and tags written in the catalog");
});
