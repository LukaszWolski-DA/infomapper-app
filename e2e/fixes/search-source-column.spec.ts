// fix/search-source-column-focus (Łukasz, 20 December 2026; D-72's note): a table found through one of its columns in
// the left panel's search behaves as an entity found through one of its attributes (S17-03): the column's row is
// selected with its panel, a collapsed card opens in one undo step "Show row", and a table not on the canvas is placed
// with its column selected. Before the fix the whole table card was selected with the table's panel.

import { expect, test, type Page } from "../slice-17/fixtures";
import { backButton, canvasUrl, card, expectToast, ids, item, openCanvas, selected, setCard, signInAs, undoButton, WHOLE_CO } from "../slice-17/helpers";

const search = async (page: Page, q: string) => {
  await page.getByTestId("tab-sources").click();
  await page.getByTestId("input-tree-search").fill(q);
};
const hit = (page: Page, name: string) => page.getByTestId("tree-item").filter({ has: page.getByText(name, { exact: true }) });
const columnShown = (page: Page) => page.getByTestId("panel-source-column").getByTestId("panel-title");
const selectedRow = (page: Page, tableName: string, columnId: string) => card(page, tableName).locator(`[data-row="${columnId}"].sel`);

test("a found column of a table on the canvas selects its row with its panel; Back returns", async ({ page }) => {
  const { column } = await ids();
  const email = column("customers", "email_addr");
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);

  await search(page, "email_addr");
  await expect(hit(page, "customers")).toContainText("column email_addr");
  await hit(page, "customers").click();
  await expect(columnShown(page)).toHaveText("email_addr");
  await expect(selectedRow(page, "customers", email.id)).toBeVisible();

  // Back returns to what was selected before (nothing)
  await backButton(page).click();
  await expect.poll(() => selected(page)).toBe("none");
});

test("a found column of a collapsed card opens it, one undo step 'Show row'", async ({ page }) => {
  const { column } = await ids();
  const email = column("customers", "email_addr");
  await setCard("customers", { collapsed: true });
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await expect(card(page, "customers").locator(`[data-row="${email.id}"]`)).toHaveCount(0);

  await search(page, "email_addr");
  await hit(page, "customers").click();
  await expect(columnShown(page)).toHaveText("email_addr");
  await expect(selectedRow(page, "customers", email.id)).toBeVisible();
  await expect.poll(async () => (await item("customers")).collapsed).toBe(false);

  await undoButton(page).click();
  await expectToast(page, "Undone: Show row");
  await expect.poll(async () => (await item("customers")).collapsed).toBe(true);
});

test("a found column of a table not on the canvas places the card and selects its row", async ({ page }) => {
  const { column } = await ids();
  const cat = column("items", "cat_code");
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await expect(card(page, "items")).toHaveCount(0);

  await search(page, "cat_code");
  await expect(hit(page, "items")).toContainText("column cat_code");
  await hit(page, "items").click();
  await expect(columnShown(page)).toHaveText("cat_code");
  await expect(selectedRow(page, "items", cat.id)).toBeVisible();
});
