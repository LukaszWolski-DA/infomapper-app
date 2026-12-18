// S46-04 (slice 46, B3): smooth navigation. Step 1 found two moves: after "Add attribute" the details panel showed the
// Overview for about a second (the new row was not on the page yet), and a Shift+click on a card, after a click in a
// panel's text, selected the text of the whole page between them. Now the panel goes from the entity to the new
// attribute with nothing between; the Shift+click selects no text; a double click on a panel's label selects nothing,
// while a definition and the field values stay selectable.

import { clickVisible } from "../canvas-click";
import { canvasUrl, cardEl, openCanvas } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { hydrated } from "../slice-09/helpers";
import { doubleClickOn, panelSeen, selectedText, watchPanel } from "./helpers";
import { expect, test } from "./fixtures";

test("S46-04: after “Add attribute” the panel goes from the entity to the new attribute, never the Overview between", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  await clickVisible(cardEl(page, "Customer").getByTestId("card-name"));
  await expect(page.getByTestId("panel-entity")).toBeVisible();
  await watchPanel(page);
  await page.getByTestId("button-add-attribute").click();
  await expect(page.getByTestId("panel-attribute")).toBeVisible();
  await expect(page.getByTestId("input-attribute-name")).toHaveValue(/^new_attribute/);
  expect(await panelSeen(page)).toEqual(["panel-entity", "panel-attribute"]);
});

test("S46-04: a Shift+click on a card after a click in a panel's text selects no text", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  await clickVisible(cardEl(page, "Customer").getByTestId("card-name"));
  await expect(page.getByTestId("panel-entity")).toBeVisible();
  // a click in a panel's plain text (the left panel's hint) leaves the selection's anchor there, as a person reading it
  // does; step 1's Shift+click then selected the whole page between it and the card
  await page.getByTestId("panel-left").getByText("Drag onto the canvas, or click to add.").click();
  await cardEl(page, "Sales Order").getByTestId("card-name").click({ modifiers: ["Shift"] });
  await expect(page.getByTestId("panel-selection").or(page.getByTestId("panel-entity"))).toBeVisible();
  expect(await selectedText(page)).toBe("");
});

test("S46-04: a double click on a panel's label selects nothing; a definition is still selectable", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  await clickVisible(cardEl(page, "Customer").getByTestId("card-name"));
  const panel = page.getByTestId("panel-entity");
  await expect(panel).toBeVisible();
  // a field's label ("Name"), a section's heading, the left panel's tab shown (a double click on it changes nothing)
  await doubleClickOn(page, panel.locator("label").first());
  expect(await selectedText(page)).toBe("");
  // slice 64 (D-S7): the kind line's buttons take a second row, so the first heading may sit below the panel's fold, under
  // the status bar: in view first
  await panel.locator("h3").first().scrollIntoViewIfNeeded();
  await doubleClickOn(page, panel.locator("h3").first());
  expect(await selectedText(page)).toBe("");
  await doubleClickOn(page, page.getByTestId("tab-model"));
  expect(await selectedText(page)).toBe("");
  // the definition's text (Customer has one in the seed) stays selectable (for an editor a click on it opens its editor,
  // as before slice 46), as do the field values; the label above it does not
  const userSelect = (l: ReturnType<typeof panel.locator>) => l.evaluate((el) => getComputedStyle(el).userSelect);
  const definition = panel.getByTestId("field-entity-definition-view");
  await expect(definition).toBeVisible();
  expect(await userSelect(definition)).not.toBe("none");
  expect(await userSelect(panel.locator("input").first())).not.toBe("none");
  expect(await userSelect(panel.locator("label").first())).toBe("none");
});
