// S63-02 (AC-2, N2, D-S1 a, D-S3 b, D-S4 a): «Business keys in the source, not in the model» on the plain seed's two
// attributes mapped from BK columns, Customer.customer_number and Sales Order.order_number: on the project home, the "!"
// on their rows, the status bar's count and the attribute panel's box; «Mark as business key» for editors only, one undo
// step; AD-28's separate note is gone.

import { clickVisible } from "../canvas-click";
import { undo } from "../slice-03a/helpers";
import { expect, test } from "./fixtures";
import {
  attributeNamed,
  boxItems,
  canvasUrl,
  checkGroup,
  checkLines,
  checksBox,
  expectMark,
  expectToast,
  hydrated,
  OM_HOME,
  openCanvas,
  openCheckGroup,
  rowNamed,
  signInAs,
  statusChecks,
} from "./helpers";

const DETAIL = (column: string) => `mapped from ${column}, a business key in the source (BK), but not a business key here`;

test("S63-02: the BK lines on the home, with «Mark as business key», one undo step", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await expect(page.getByTestId("checks-intro")).toContainText("names, naming rules, business keys, copied keys, where keys are loaded from, types, rules, calculations");
  await expect(checkGroup(page, "bk").getByTestId("check-title")).toHaveText("Business keys in the source, not in the model");
  await expect(checkGroup(page, "bk")).toHaveAttribute("data-severity", "normal");
  await openCheckGroup(page, "bk");
  const lines = checkLines(page, "bk");
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(0)).toContainText("Customer.customer_number");
  await expect(lines.nth(0)).toContainText(DETAIL("customers.cust_no"));
  await expect(lines.nth(1)).toContainText("Sales Order.order_number");
  await expect(lines.nth(1)).toContainText(DETAIL("order_header.ord_no"));

  const fix = checkGroup(page, "bk").getByTestId("check-line-fix").first().getByTestId("button-check-fix");
  await expect(fix).toHaveText("Mark as business key");
  await fix.click();
  await expectToast(page, "Customer.customer_number is a business key now.");
  await expect(checkLines(page, "bk")).toHaveCount(1);
  await expect.poll(async () => (await attributeNamed("Customer", "customer_number"))?.is_business_key).toBe(true);

  await undo(page);
  await expect.poll(async () => (await attributeNamed("Customer", "customer_number"))?.is_business_key).toBe(false);
  await expect(checkLines(page, "bk")).toHaveCount(2);
});

test("S63-02: the row's \"!\", the status bar and the panel; AD-28's note is gone", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  await expectMark(rowNamed(page, "Customer", "customer_number"), "normal");
  await expectMark(rowNamed(page, "Sales Order", "order_number"), "normal");
  // the two BK lines and, since slice 66, the seed's two Drafts whose types do not fit
  await expect(statusChecks(page)).toHaveText("Model checks 4");

  await clickVisible(rowNamed(page, "Customer", "customer_number"));
  await expect(checksBox(page)).toBeVisible();
  await expect(boxItems(page)).toHaveCount(1);
  await expect(boxItems(page).first()).toHaveAttribute("data-group", "bk");
  await expect(boxItems(page).first()).toContainText(DETAIL("customers.cust_no"));
  await expect(page.getByTestId("note-bk-suggestion")).toHaveCount(0);
  const fix = checksBox(page).getByTestId("button-check-fix");
  await expect(fix).toHaveText("Mark as business key");
  await fix.click();
  await expectToast(page, "Customer.customer_number is a business key now.");
  await expect(checksBox(page)).toHaveCount(0);
  await expect(statusChecks(page)).toHaveText("Model checks 3");
  await expectMark(rowNamed(page, "Customer", "customer_number"), null);
});

test("S63-02: a reader sees the lines and the box, never the button", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openCheckGroup(page, "bk");
  await expect(checkLines(page, "bk")).toHaveCount(2);
  await expect(page.getByTestId("button-check-fix")).toHaveCount(0);
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  await clickVisible(rowNamed(page, "Sales Order", "order_number"));
  await expect(boxItems(page)).toHaveCount(1);
  await expect(page.getByTestId("button-check-fix")).toHaveCount(0);
});
