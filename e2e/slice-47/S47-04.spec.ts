// S47-04: a model check line's click, on the project home, in the details panel's group and in a panel's box, works as
// "Show on canvas" for the object it names: the canvas that shows it best, the object selected, in view at a readable
// zoom, a row flashed.

import { card, openCanvas, signInAs } from "../slice-01a/helpers";
import { canvasChecks, canvasCheckItems, checksBox, OM_HOME, statusChecks } from "../slice-20/helpers";
import { expect, test } from "./fixtures";
import { arrive, attributeId, CO_OM, entityId, expectPanel, expectZoom, rowFlash, settledView } from "./helpers";
import { openArriving } from "./helpers";

test("S47-04: a line on the project home opens the canvas with the row shown at a readable zoom", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const lastOrder = await attributeId("Customer", "last_order_id");
  await page.goto(OM_HOME);
  const line = page.getByTestId("section-checks").locator(`a[href$="?row=${lastOrder}"]`);
  await line.click();
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expectPanel(page, "attribute:last_order_id");
  const v = await settledView(page);
  expect(v.zoom).toBeGreaterThanOrEqual(0.7);
  await expect(card(page, "Customer").locator(`[data-row="${lastOrder}"]`)).toBeInViewport();
});

test("S47-04: a line in the details panel's group shows its row", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const lastOrder = await attributeId("Customer", "last_order_id");
  await openCanvas(page, CO_OM, { x: 3000, y: 3000, zoom: 0.3 });
  await statusChecks(page).click();
  await expect(canvasChecks(page)).toBeVisible();
  await canvasCheckItems(page).filter({ hasText: "Customer.last_order_id" }).first().click();
  await expectPanel(page, "attribute:last_order_id");
  await expectZoom(page, 1);
  await expect(rowFlash(page)).toBeVisible();
  await expect(card(page, "Customer").locator(`[data-row="${lastOrder}"]`)).toBeInViewport();
});

test("S47-04: a line in a panel's box shows the object it names", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const salesOrder = await entityId("Sales Order");
  await openArriving(page, arrive(`card=entity:${salesOrder}`, CO_OM), { x: 3000, y: 3000, zoom: 0.3 });
  await expectPanel(page, "entity:Sales Order");
  const total = await attributeId("Sales Order", "total_amount");
  // the entity's box lists its attributes' lines: one of them is the calculated and mapped total
  await checksBox(page).getByTestId("item-model-check").filter({ hasText: "total_amount" }).first().click();
  await expectPanel(page, "attribute:total_amount");
  await expectZoom(page, 1);
  await expect(card(page, "Sales Order").locator(`[data-row="${total}"]`)).toBeInViewport();
});
