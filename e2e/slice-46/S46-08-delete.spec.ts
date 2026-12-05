// Slice 46, Q8 (accepted in step 1, A8): the Delete key removes the selected card, or the selected cards, from the
// canvas, never from the model (D-47); one undo step with the toast's Undo. Backspace does the same.

import { clickVisible } from "../canvas-click";
import { canvasUrl, card, cardEl, loadItems, loadModel, openCanvas } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { hydrated } from "../slice-09/helpers";
import { undo } from "../slice-03a/helpers";
import { expectToast } from "../slice-07b/helpers";
import { RETAIL } from "./helpers";
import { expect, test } from "./fixtures";

test("S46-08: Delete removes the selected card from the canvas, not from the model; one undo brings it back", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  const before = (await loadItems()).length;
  await clickVisible(cardEl(page, "Sales Order").getByTestId("card-name"));
  await expect(page.getByTestId("panel-entity")).toBeVisible();
  await page.keyboard.press("Delete");
  await expectToast(page, "Removed from this canvas. It stays in the model, with its mappings and on other canvases.");
  await expect(card(page, "Sales Order")).toHaveCount(0);
  await expect.poll(async () => (await loadItems()).length).toBe(before - 1);
  expect((await loadModel(RETAIL)).entities.some((e) => e.name === "Sales Order")).toBe(true);

  await undo(page);
  await expect(card(page, "Sales Order")).toHaveCount(1);
  await expect.poll(async () => (await loadItems()).length).toBe(before);
});

test("S46-08: Backspace removes every selected card in one step", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  const before = (await loadItems()).length;
  await clickVisible(cardEl(page, "Sales Order").getByTestId("card-name"));
  await cardEl(page, "Order Line").getByTestId("card-name").click({ modifiers: ["Shift"] });
  await expect(page.getByTestId("panel-selection")).toBeVisible();
  await page.keyboard.press("Backspace");
  await expectToast(page, "Removed 2 cards from this canvas. They stay in the model with their mappings.");
  await expect.poll(async () => (await loadItems()).length).toBe(before - 2);
  await undo(page);
  await expect.poll(async () => (await loadItems()).length).toBe(before);
});

test("S46-08: Delete in a text field deletes text, never a card", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  const before = (await loadItems()).length;
  await clickVisible(cardEl(page, "Sales Order").getByTestId("card-name"));
  const name = page.getByTestId("panel-entity").locator("input").first();
  await name.click();
  await page.keyboard.press("End");
  await page.keyboard.press("Delete");
  await expect(card(page, "Sales Order")).toHaveCount(1);
  expect((await loadItems()).length).toBe(before);
});
