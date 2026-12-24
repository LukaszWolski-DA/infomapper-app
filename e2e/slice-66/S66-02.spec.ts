// S66-02 (AC-1, AC-3): a key loaded from the wrong table (High) and an optional key against its relationship (Normal):
// their lines on the home and in the panels, their marks; both corrected on the canvas, the marks go without a reload.

import { clickVisible } from "../canvas-click";
import { expect, test } from "./fixtures";
import { boxItems, C360_HOME, canvasUrl, checkGroup, checkLines, expectMark, hydrated, keyFromTheWrongTable, mappingPanel, openAttribute, openCanvas, optionalKey, rowType, signInAs, statusChecks, WHOLE_CO } from "./helpers";

const WRONG_TABLE = "reads order_line.ord_id, a foreign key to order_header; Customer is loaded from customers, web_users";
const OPTIONAL = "may be empty, but every Order Line has a Sales Order (contains)";

test("S66-02: a key from the wrong table and an optional key, corrected on the canvas", async ({ page }) => {
  const mappingId = await keyFromTheWrongTable();
  await optionalKey();
  await signInAs(page, "Łukasz");
  await page.goto(C360_HOME);
  await hydrated(page);
  await expect(checkGroup(page, "keysrc")).toHaveAttribute("data-severity", "high");
  await expect(checkLines(page, "keysrc")).toHaveText([`Sales Order.customer_id${WRONG_TABLE}`]);
  await expect(checkGroup(page, "optkey")).toHaveAttribute("data-severity", "normal");
  await expect(checkLines(page, "optkey")).toHaveText([`Order Line.order_id${OPTIONAL}`]);

  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await expect(statusChecks(page)).toHaveText("Model checks 15");
  await expectMark(rowType(page, "Sales Order", "customer_id"), "high");
  await expectMark(rowType(page, "Order Line", "order_id"), "normal");

  // the key: its own line shows its detail only; the wrong mapping goes, and the mark with it
  await openAttribute(page, "Sales Order", "customer_id");
  await expect(boxItems(page)).toHaveText([`Keys loaded from the wrong table. ${WRONG_TABLE}`]);
  await clickVisible(page.locator(`[data-testid="line-mapping"][data-mapping="${mappingId}"]`).first());
  await expect(mappingPanel(page)).toBeVisible();
  await mappingPanel(page).getByTestId("button-delete-mapping").click();
  await expectMark(rowType(page, "Sales Order", "customer_id"), null);
  await expect(statusChecks(page)).toHaveText("Model checks 14");

  // the optional key: "Can be empty" off
  await openAttribute(page, "Order Line", "order_id");
  await expect(boxItems(page)).toHaveText([`Optional keys against their relationship. ${OPTIONAL}`]);
  await page.getByTestId("flags-attribute").getByRole("button", { name: "Can be empty" }).click();
  await expectMark(rowType(page, "Order Line", "order_id"), null);
  await expect(statusChecks(page)).toHaveText("Model checks 13");
});
