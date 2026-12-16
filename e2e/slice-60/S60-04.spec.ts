// S60-04 (AC-4; W4): Undo and Redo in any window work on the person's one history in the workspace: an undo in one
// window undoes the last step made in the other, and both windows show it.

import { expect, test } from "./fixtures";
import { canvasUrl, card, clickCard, countsOf, dragCardBy, loadItems, loadModel, noteTime, openCanvas, openWindowFromTab, placeOf, showsWithin, signInAs, WHOLE } from "./helpers";
import { expectToast } from "../slice-00/helpers";

const CO = "Customer & orders";
const WITHIN = { timeout: 3_000 };

test("S60-04: an undo in one window undoes the other window's last step; both show it; a redo too", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE);
  const other = await openWindowFromTab(page, CO);
  const start = await placeOf(page, "Customer");

  // a move here, undone in the other window
  const customer = (await loadModel()).entities.find((e) => e.name === "Customer")!;
  const item = (await loadItems()).find((i) => i.entity_id === customer.id)!;
  await dragCardBy(page, "Customer", 120, 40);
  await expect.poll(async () => (await loadItems()).find((i) => i.id === item.id)!.x).not.toBe(item.x);
  const moved = await placeOf(page, "Customer");
  await expect.poll(() => placeOf(other, "Customer"), WITHIN).toBe(moved);
  await expect(other.getByTestId("button-undo")).toBeEnabled(WITHIN);
  await other.getByTestId("button-undo").click();
  await expect.poll(async () => (await loadItems()).find((i) => i.id === item.id)!.x).toBe(item.x);
  const undone = Date.now();
  await expect.poll(() => placeOf(other, "Customer"), WITHIN).toBe(start);
  noteTime("an undo from the other window", await showsWithin(undone, () => expect.poll(() => placeOf(page, "Customer"), WITHIN).toBe(start)));

  // a rename in the other window, undone here; then redone here
  await clickCard(other, "Sales Order");
  await other.getByTestId("input-entity-name").fill("Order Z");
  await other.getByTestId("input-entity-name").press("Enter");
  await expect.poll(async () => (await loadModel()).entities.some((e) => e.name === "Order Z")).toBe(true);
  await expect(card(page, "Order Z")).toBeVisible(WITHIN);
  await page.getByTestId("button-undo").click();
  await expectToast(page, /^Undone: /);
  await expect(card(page, "Sales Order")).toBeVisible();
  await expect(card(other, "Sales Order")).toBeVisible(WITHIN);
  await expect(page.getByTestId("button-redo")).toBeEnabled();
  await page.getByTestId("button-redo").click();
  await expect(card(page, "Order Z")).toBeVisible();
  await expect(card(other, "Order Z")).toBeVisible(WITHIN);
  expect((await countsOf(page)).refreshes).toBeGreaterThanOrEqual(1);
  expect((await countsOf(other)).refreshes).toBeGreaterThanOrEqual(2);
});
