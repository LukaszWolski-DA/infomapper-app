// S67-04 (AC-4): a key of another type: the dialog says every change before the click, and that is what happens, the copy
// below included; mappings and name stay. A key that is a copy of the attribute is not offered. A key changed while the
// dialog is open refuses inside it and shows the new difference.

import { clickVisible } from "../canvas-click";
import { expect, test } from "./fixtures";
import { attributeOf, canvasUrl, changeAs, chooseKey, expectToast, hydrated, keysIn, linkConfirm, linkDialog, loadModel, openAttribute, openCanvas, openLinkDialog, pasteAs, rawAttribute, rowNamed, SEED_IDS, signInAs, undoButton, linkButton, WHOLE_CO } from "./helpers";

test("S67-04: what the dialog says is what happens", async ({ page }) => {
  const id = await changeAs("Sales Order", "order_number", { isForeignKey: true });
  // a copy below it, a primary key itself: linking to it would close a circle
  const below = await pasteAs("Order Line", await attributeOf("Sales Order", "order_number"));
  await changeAs("Order Line", "order_number", { isPrimaryKey: true });
  const mappings = async () => (await loadModel()).mappings.filter((m) => m.attribute_id === id).map((m) => [m.id, m.version]);
  const before = await mappings();
  expect(before).toHaveLength(1);

  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await openAttribute(page, "Sales Order", "order_number");
  await openLinkDialog(page);
  expect(await keysIn(page, "link-related")).toEqual(["Customer.customer_id", "Order Line.order_line_id"]);
  expect(await keysIn(page, "link-others")).toEqual(["Country.country_code", "Customer Address.address_id", "Product.product_id", "Sales Order.order_id"]);

  // the search goes over both parts
  const search = linkDialog(page).getByTestId("input-link-search");
  await search.fill("  COUNTRY");
  await expect(linkDialog(page).getByTestId("item-link-key")).toHaveCount(1);
  await chooseKey(page, "Country.country_code");
  await expect(linkDialog(page).getByTestId("link-same")).toBeVisible();
  await expect(linkDialog(page).getByTestId("link-unrelated")).toHaveText("Sales Order and Country are not related. Model checks will ask for a relationship.");
  await search.fill("nothing like it");
  await expect(linkDialog(page).getByTestId("text-link-nomatch")).toHaveText("No primary key matches.");
  await search.fill("");

  await chooseKey(page, "Customer.customer_id");
  await expect(linkDialog(page).getByTestId("link-change")).toHaveText(["Data type: string → integer"]);
  await expect(linkDialog(page).getByTestId("link-copies")).toHaveText("This copy changes with it: Order Line.order_number");
  await expect(linkDialog(page).getByTestId("link-unrelated")).toHaveCount(0);

  // the key changed meanwhile: refused here, with the new difference
  await changeAs("Customer", "customer_id", { isPii: true }, SEED_IDS.userAnna);
  await linkConfirm(page).click();
  await expect(linkDialog(page).getByTestId("link-error")).toHaveText("Customer.customer_id changed meanwhile. Check what changes and link again.");
  await expect(linkDialog(page).getByTestId("link-change")).toHaveText(["Data type: string → integer", "Personal data: no → yes"]);
  expect((await rawAttribute(id))!.copied_from_attribute_id).toBeNull();

  await linkConfirm(page).click();
  await expect(linkDialog(page)).toHaveCount(0);
  await expectToast(page, "Sales Order.order_number is now a copy of Customer.customer_id");
  for (const x of [id, below]) expect((await rawAttribute(x))!).toMatchObject({ name: "order_number", data_type: "integer", is_pii: true });
  expect(await mappings()).toEqual(before);

  await undoButton(page).click();
  await expect(linkButton(page)).toBeVisible();
  for (const x of [id, below]) expect((await rawAttribute(x))!).toMatchObject({ data_type: "string", is_pii: false });
  expect((await rawAttribute(id))!.copied_from_attribute_id).toBeNull();
});

test("S67-04: no button for a reader, a copy or an attribute that is no foreign key", async ({ page }) => {
  await changeAs("Sales Order", "order_number", { isForeignKey: true });
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await openAttribute(page, "Sales Order", "order_number");
  await expect(linkButton(page)).toBeVisible();
  await clickVisible(rowNamed(page, "Sales Order", "customer_id"));
  await expect(page.getByTestId("link-copied-from")).toHaveText("Customer.customer_id");
  await expect(linkButton(page)).toHaveCount(0);
  await clickVisible(rowNamed(page, "Sales Order", "order_date"));
  await expect(page.getByTestId("panel-attribute").getByTestId("input-attribute-name")).toHaveValue("order_date");
  await expect(linkButton(page)).toHaveCount(0);
  await signInAs(page, "Kasia Zielińska");
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await openAttribute(page, "Sales Order", "order_number");
  await expect(linkButton(page)).toHaveCount(0);
});
