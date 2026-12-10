// S49-05 (slice 49, AC-5, Q8, B9; Łukasz's step 6 prompt): Back in the details panel. ‹ and › at the right of the panel's
// header step through the objects selected before, greyed when there is nowhere to go; the tooltip names the target and
// its canvas when it is elsewhere; a new selection after going back drops the forward steps; the same object again is no
// step; a deleted object is skipped; the history survives a reload and is the signed-in person's. On another canvas ‹
// opens it with the object selected and in view (a frame by `?frame=`). B9: a ‹ is a place of the browser's Back like a
// click; the browser's Back never changes the panel's history.
import { test, expect, type Page } from "./fixtures";
import { SEED_IDS, signInAs } from "../slice-00/helpers";
import { canvasUrl, openCanvas, RETAIL } from "../slice-01a/helpers";
import { frameEl, makeFrame } from "../slice-02b/helpers";
import { deleteEntityAs } from "../slice-12b/helpers";
import { clickVisible } from "../canvas-click";

const back = (page: Page) => page.getByTestId("button-panel-back");
const forward = (page: Page) => page.getByTestId("button-panel-forward");
const title = (page: Page) => page.getByTestId("inspector-body").getByTestId("panel-title");
const CO = SEED_IDS.canvasCustomerOrders;
const OL = SEED_IDS.canvasOrderLines;
const OM = SEED_IDS.projOrderManagement;
const OM_OL = canvasUrl(OL, OM);

/** Selects an entity from the Model tab (on this canvas: its card; elsewhere: its panel). */
async function pick(page: Page, name: string) {
  await page.getByTestId("tab-model").click();
  await page.getByTestId("tree-item").filter({ has: page.getByText(name, { exact: true }) }).click();
  await expect(title(page)).toHaveText(name);
}

/** The panel's history as the browser keeps it for Łukasz in the demo's workspace. */
const kept = (page: Page) =>
  page.evaluate(
    ([key]) => JSON.parse(localStorage.getItem(key!) ?? "null") as { list: { name: string }[]; index: number } | null,
    [`infomapper:panel-back:${RETAIL}:${SEED_IDS.userLukasz}`],
  );

test("S49-05: ‹ and › on one canvas: the tooltips, greyed, forward dropped, the same again, a reload, a deleted object", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  await expect(back(page)).toBeDisabled();
  await expect(forward(page)).toBeDisabled();
  await expect(back(page)).toHaveAttribute("title", "Back: nothing selected before");

  await pick(page, "Customer");
  await pick(page, "Sales Order");
  await expect(back(page)).toHaveAttribute("title", "Back to Customer");
  await expect(forward(page)).toBeDisabled();

  // ‹ selects the one before; › goes forward again
  await back(page).click();
  await expect(title(page)).toHaveText("Customer");
  await expect(forward(page)).toHaveAttribute("title", "Forward to Sales Order");
  await expect(back(page)).toBeDisabled();
  await forward(page).click();
  await expect(title(page)).toHaveText("Sales Order");

  // a new selection after going back drops the forward steps
  await back(page).click();
  await expect(title(page)).toHaveText("Customer");
  await pick(page, "Customer Address");
  await expect(forward(page)).toBeDisabled();
  await expect(back(page)).toHaveAttribute("title", "Back to Customer");
  // the same object again is no step
  await pick(page, "Customer Address");
  await expect.poll(async () => (await kept(page))?.list.map((s) => s.name)).toEqual(["Customer", "Customer Address"]);

  // it survives a reload
  await page.reload();
  await expect(back(page)).toHaveAttribute("title", "Back to Customer");

  // a deleted object is skipped: nothing left to go back to
  await deleteEntityAs("Customer");
  await page.reload();
  await expect(back(page)).toBeDisabled();
});

test("S49-05: on another canvas ‹ opens it, selects and centres the object; B9: the browser's Back and the panel's history", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, OM_OL);
  await pick(page, "Order Line");
  await page.getByTestId("tab-canvas").filter({ hasText: "Customer & orders" }).click();
  await expect(page).toHaveURL(new RegExp(`/c/${CO}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await pick(page, "Customer");
  await expect(back(page)).toHaveAttribute("title", "Back to Order Line (on Order lines & products)");

  await back(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${OL}$`));
  await expect(title(page)).toHaveText("Order Line");
  await expect(page.getByTestId("panel-entity")).toBeVisible();
  // in view: the card's middle inside the canvas
  const card = page.getByTestId("card-entity").filter({ has: page.getByTestId("card-name").getByText("Order Line", { exact: true }) });
  await expect(async () => {
    const [c, area] = await Promise.all([card.boundingBox(), page.getByTestId("area-canvas").boundingBox()]);
    const x = c!.x + c!.width / 2;
    expect(x).toBeGreaterThan(area!.x);
    expect(x).toBeLessThan(area!.x + area!.width);
  }).toPass();
  await expect(forward(page)).toHaveAttribute("title", "Forward to Customer (on Customer & orders)");
  const after = await kept(page);
  expect(after?.index).toBe(0);

  // B9: the browser's Back returns to the page before; the panel's history is as it was
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/c/${CO}$`));
  expect(await kept(page)).toEqual(after);

  // B9 on one canvas: a ‹ is a place of the browser's Back like a click (the Back above restored Customer's place
  // without a panel step)
  await pick(page, "Customer Address");
  await pick(page, "Sales Order");
  await back(page).click();
  await expect(title(page)).toHaveText("Customer Address");
  const before = await kept(page);
  await page.goBack();
  await expect(title(page)).toHaveText("Sales Order");
  expect(await kept(page)).toEqual(before);
});

test("S49-05: a frame on another canvas by frame=; the history is the signed-in person's", async ({ page }) => {
  await makeFrame({ x: -1600, y: -1200, width: 360, height: 220 }, { name: "Far frame", canvasId: OL });
  await signInAs(page, "Łukasz");
  await openCanvas(page, OM_OL, { x: 1700, y: 1300, zoom: 1 });
  await clickVisible(frameEl(page, "Far frame").getByTestId("frame-name"));
  await expect(page.getByTestId("panel-frame")).toBeVisible();
  await page.getByTestId("tab-canvas").filter({ hasText: "Customer & orders" }).click();
  await expect(page).toHaveURL(new RegExp(`/c/${CO}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await pick(page, "Customer");
  await expect(back(page)).toHaveAttribute("title", "Back to Far frame (on Order lines & products)");
  await back(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${OL}$`));
  await expect(page.getByTestId("panel-frame")).toBeVisible();
  await expect(frameEl(page, "Far frame")).toBeInViewport();

  // another person's history is their own
  await signInAs(page, "Anna Nowak");
  await page.goto(canvasUrl());
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(back(page)).toBeDisabled();
});
