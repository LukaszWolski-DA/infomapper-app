// S43-04 (slice 43, K3 a): in InfoCatalog a concept's definition is its definition, read as an entity's: one line under
// its result (paragraphs joined by spaces), the drawer's "Definition" with its paragraphs, searched on the definition
// tier, under "## Definition" in the item's Markdown, and the gap "No definition" no longer applies once it has one. The
// demo (`seed` "full") gives Customer its definition; Sales has none.

import { expect, test } from "./fixtures";
import { storedConcept } from "./helpers";
import { catalogUrl, drawer, grantCatalogLicence, openItem, RETAIL, resultRows, searchFor, signInTo } from "../slice-42/helpers";

test.use({ seed: "full" });

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const PARAGRAPH_1 = "Everyone we sell to: people and organisations with an account, their contact data and their addresses.";
const PARAGRAPH_2 = "A prospect without an order is a Customer too.";

test("S43-04: a concept's definition in InfoCatalog: the result's line, the search, the drawer, Markdown and the gap", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const customer = await storedConcept("Customer");
  const sales = await storedConcept("Sales");
  expect(customer.description_text).toBe(`${PARAGRAPH_1}\n\n${PARAGRAPH_2}`);

  // searched by a word only the definition holds: the concept found, its line one line
  await page.goto(catalogUrl({ scope: RETAIL, kind: "concepts" }));
  await searchFor(page, "prospect");
  const row = resultRows(page).filter({ has: page.getByTestId("text-result-name").getByText("Customer", { exact: true }) });
  await expect(row).toHaveCount(1);
  const line = (await row.getByTestId("text-result-definition").textContent())!;
  expect(line).not.toContain("\n");
  expect(line).toContain("addresses. A prospect without an order is a Customer too.");

  // the drawer: "Definition" with its paragraphs, as an entity's
  await openItem(page, "concept", customer.id);
  const definition = drawer(page).getByTestId("section-drawer-text").filter({ has: page.getByRole("heading", { name: "Definition" }) });
  await expect(definition).toHaveCount(1);
  await expect(definition.locator("p")).toHaveText(`${PARAGRAPH_1}\n\n${PARAGRAPH_2}`);
  await expect(drawer(page).getByRole("heading", { name: "Description" })).toHaveCount(0);

  // Markdown: under "## Definition", from InfoMapper
  await page.getByTestId("button-drawer-markdown").click();
  const text = (await page.getByTestId("text-export").textContent())!;
  expect(text).toContain(`## Definition\n\n*From InfoMapper.*\n\n${PARAGRAPH_1}\n\n${PARAGRAPH_2}\n`);

  // the gap "No definition": Sales is in it, Customer no longer
  await page.goto(catalogUrl({ scope: RETAIL, kind: "concepts", f: "gap:nodef" }));
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-filters", "gap:nodef");
  await expect(resultRows(page).first()).toBeVisible();
  const names = await page.getByTestId("text-result-name").allTextContents();
  expect(names).toContain(sales.name);
  expect(names).not.toContain("Customer");
});
