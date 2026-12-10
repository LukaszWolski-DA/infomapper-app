// S6B-08, the edit in progress (slice 6b, Q5; Łukasz's step 1 answer 8): a details panel field with the focus and an
// unsaved edit, then the browser's back (onto the canvas's own entry, the card's selection being a place): the field is blurred when the traversal starts (the Navigation API's `navigate`
// event), so the edit is saved; the browser's own blur at that moment would not reach the save.

import { clickVisible } from "../canvas-click";
import { expect, test } from "./fixtures";
import { canvasUrl, card, expectAt, expectSelected, loadModel, openCanvas, projectPath, signInAs, WHOLE_CO } from "./helpers";

test("S6B-08: an edit in a focused field is saved when Back leaves the page", async ({ page }) => {
  await signInAs(page, "Łukasz");
  // the view set first (openCanvas passes through another page), then project home → canvas by links
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await page.getByTestId("tab-home").click(); // slice 49: the project home's tab, the row has no crumbs
  await expectAt(page, projectPath());
  await page.getByTestId("tile-canvas").filter({ hasText: "Customer & orders" }).click();
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await clickVisible(card(page, "Customer").locator(".c-head .c-l2"));
  const name = page.getByTestId("input-entity-name");
  await expect(name).toHaveValue("Customer");
  await name.click();
  await name.fill("Customer master");
  await expect(name).toBeFocused();

  // selecting the card was a place: Back lands on the canvas without a selection, which removes the panel's field
  await page.goBack();
  await expectSelected(page, "none");
  await expect.poll(async () => (await loadModel()).entities.some((e) => e.name === "Customer master")).toBe(true);
});
