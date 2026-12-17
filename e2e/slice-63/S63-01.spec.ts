// S63-01 (AC-1, N1): on Windows and Linux Ctrl+click puts a card and a frame into the canvas's selection and takes them
// out, as Shift+click does; Delete removes the selected cards from the canvas (D-97), never from the model. The e2e run
// is on Linux; the Mac's Cmd (and Ctrl as the toolbox, D-19) is `src/ui/platform.test.ts`'s.

import { clickVisible } from "../canvas-click";
import { cardMarks, frameMarks, FRAMED, headPoint, makeFrame, namePoint } from "../slice-02b/helpers";
import { expect, test } from "./fixtures";
import { canvasUrl, card, cardEl, ctrlClick, expectToast, hydrated, loadItems, loadModel, openCanvas, signInAs } from "./helpers";

test("S63-01: Ctrl+click puts a card and a frame in the selection and takes them out, as Shift+click", async ({ page }) => {
  await makeFrame({ x: 472, y: 0, width: 304, height: 856 }, { name: "Area" }); // Customer and Sales Order
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), FRAMED);
  await hydrated(page);

  const web = await headPoint(page, "web_users");
  await page.mouse.click(web.x, web.y);
  await expect(page.getByTestId("panel-source-table")).toBeVisible();
  // the frame's name with Ctrl: in
  await ctrlClick(page, await namePoint(page, "Area"));
  await expect(page.getByTestId("selection-count")).toHaveText("2 items selected");
  await expect(frameMarks(page)).toHaveCount(1);
  // a card inside the frame with Ctrl: in
  await ctrlClick(page, await headPoint(page, "Customer"));
  await expect(page.getByTestId("selection-count")).toHaveText("3 items selected");
  await expect(cardMarks(page)).toHaveCount(2);
  // again: out, the frame and the card
  await ctrlClick(page, await namePoint(page, "Area"));
  await expect(frameMarks(page)).toHaveCount(0);
  await expect(page.getByTestId("selection-count")).toHaveText("2 items selected");
  await ctrlClick(page, await headPoint(page, "Customer"));
  await expect(page.getByTestId("selection-count")).toHaveCount(0);
  await expect(page.getByTestId("panel-source-table")).toBeVisible();
});

test("S63-01: Ctrl+click two cards, then Delete removes both from the canvas, not from the model", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  const before = (await loadItems()).length;
  await clickVisible(cardEl(page, "Sales Order").getByTestId("card-name"));
  await clickVisible(cardEl(page, "Order Line").getByTestId("card-name"), { modifiers: ["Control"] });
  await expect(page.getByTestId("panel-selection")).toBeVisible();
  await expect(page.getByTestId("selection-count")).toHaveText("2 items selected");
  await page.keyboard.press("Delete");
  await expectToast(page, "Removed 2 cards from this canvas. They stay in the model with their mappings.");
  await expect.poll(async () => (await loadItems()).length).toBe(before - 2);
  await expect(card(page, "Order Line")).toHaveCount(0);
  const names = (await loadModel()).entities.filter((e) => e.deleted_at === null).map((e) => e.name);
  expect(names).toEqual(expect.arrayContaining(["Sales Order", "Order Line"]));
});
