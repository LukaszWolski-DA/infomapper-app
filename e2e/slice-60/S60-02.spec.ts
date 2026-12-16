// S60-02 (AC-2, AC-5; D-S1, D-S5): the window is the full canvas page, titled «{canvas} · InfoMapper» as every canvas
// page is; zoom, selection, Focus and Back are each window's own, and a reader's layer too (an editor's is the canvas's
// look, shared by its windows, D-S1); closing the window changes nothing in the other.

import { expect, test } from "./fixtures";
import {
  backButton,
  canvasUrl,
  clickCard,
  expectSelected,
  openCanvas,
  openWindowFromTab,
  selected,
  signInAs,
  viewportTransform,
  WHOLE,
  zoomOf,
} from "./helpers";

const CO = "Customer & orders";

test("S60-02: the full page with its title; zoom, selection, Focus and Back per window; closing it changes nothing", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE);
  await expect(page).toHaveTitle(`${CO} · InfoMapper`);
  const popup = await openWindowFromTab(page, CO);

  // the full canvas page
  for (const id of ["bar-top", "tabs-canvases", "panel-left", "panel-inspector", "bar-canvas", "nav-history"]) await expect(popup.getByTestId(id)).toBeVisible();
  await expect(popup).toHaveTitle(`${CO} · InfoMapper`);

  // selection: each window its own
  await clickCard(page, "Sales Order");
  await expectSelected(page, "entity:Sales Order");
  await expect(backButton(popup)).toBeDisabled(); // a window of its own: its history starts here
  await clickCard(popup, "Customer");
  await expectSelected(popup, "entity:Customer");
  expect(await selected(page)).toBe("entity:Sales Order");

  // Focus: each window its own
  await popup.getByTestId("button-focus").click();
  await expect(popup.getByTestId("button-focus")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("button-focus")).toHaveAttribute("aria-pressed", "false");
  await popup.getByTestId("button-focus").click();
  await expect(popup.getByTestId("button-focus")).toHaveAttribute("aria-pressed", "false");

  // zoom: each window its own
  const before = await viewportTransform(page);
  const zoom = await zoomOf(popup);
  await popup.getByTestId("button-zoom-in").click();
  await expect.poll(() => zoomOf(popup)).toBeGreaterThan(zoom);
  expect(await viewportTransform(page)).toEqual(before);

  // Back walks the window's own history
  await expect(backButton(popup)).toBeEnabled();
  await backButton(popup).click();
  await expectSelected(popup, "none");
  expect(await selected(page)).toBe("entity:Sales Order");

  // closing the window: the other stays as it was
  await popup.close();
  await expect(page).toHaveURL(new RegExp(`${canvasUrl()}$`));
  expect(await selected(page)).toBe("entity:Sales Order");
  expect(await viewportTransform(page)).toEqual(before);

  // a page that is no canvas keeps the app's title
  await page.getByTestId("tab-home").click();
  await expect(page.getByTestId("tile-canvas").first()).toBeVisible();
  await expect(page).toHaveTitle("InfoMapper");
});

test("S60-02: a reader's layer is each window's own (an editor's is the canvas's look, D-S1)", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  await openCanvas(page, canvasUrl(), WHOLE);
  const popup = await openWindowFromTab(page, CO);
  const layer = (p: typeof page, value: string) => p.getByTestId("switch-layer").locator(`[data-layer="${value}"]`);
  await layer(popup, "mappings").click();
  await expect(layer(popup, "mappings")).toHaveAttribute("aria-pressed", "true");
  await expect(layer(page, "all")).toHaveAttribute("aria-pressed", "true");
});
