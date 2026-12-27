// S60-01 (AC-1; W3, W5, D-S3, D-S4, D-S9): every canvas tab's menu has «Open in a new window», for every role; reviewers,
// readers and an archived workspace get it alone; the project home's tiles never; hidden in the example. It opens the
// canvas in a popup of its own, named after the canvas, at the canvas's address with its remembered view, and says so;
// again for the same canvas that window comes forward without loading again, or goes back to the canvas; a blocked
// popup says so.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  BLOCKED,
  canvasUrl,
  closeMenu,
  EXAMPLE_OVERVIEW,
  expectToast,
  markPage,
  menuItems,
  OPENED,
  openCanvas,
  openCanvasMenu,
  openWindowFromTab,
  pageMarked,
  projectPath,
  SEED_IDS,
  signInAs,
  viewportTransform,
  WHOLE,
} from "./helpers";
import { recordToasts, toasts } from "../slice-09/helpers";

const CO = "Customer & orders";

// A toast shows for 2.2 s, and the new window's canvas may take longer to load: the toasts the page showed are recorded,
// not looked for after the wait.
const expectToastShown = (page: Page, text: string) => expect.poll(() => toasts(page)).toContain(text);

test("S60-01: an editor opens the canvas in its own named window at its view; again it comes forward, unloaded; elsewhere it comes back", async ({ page }) => {
  await recordToasts(page);
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE);
  const menu = await openCanvasMenu(page, CO);
  // first, with a separator after it; the editor's items follow
  expect((await menuItems(menu))[0]).toBe("Open in a new window");
  expect(await menu.locator(":scope > *").nth(1).getAttribute("role")).toBe("separator");
  expect(await menuItems(menu)).toContain("Rename");

  const popup = await openWindowFromTab(page, CO, menu);
  await expectToastShown(page, OPENED(CO));
  expect(new URL(popup.url()).pathname).toBe(canvasUrl());
  expect(await popup.evaluate(() => window.name)).toBe(`infomapper-canvas-${SEED_IDS.canvasCustomerOrders}`);
  // the canvas's remembered view: where this window shows it
  const view = await viewportTransform(page);
  await expect.poll(() => viewportTransform(popup)).toEqual(view);

  // again: the same window, not loaded again, no second window
  await markPage(popup);
  const pages = page.context().pages().length;
  const again = await openCanvasMenu(page, CO);
  await again.getByTestId("menu-item-open-window").click();
  await expect(page.getByTestId("menu-canvas")).toHaveCount(0);
  expect(await pageMarked(popup)).toBe(true);
  expect(page.context().pages()).toHaveLength(pages);
  expect(new URL(popup.url()).pathname).toBe(canvasUrl());

  // the window went to the project home: the item takes it back to the canvas (D-S9)
  await popup.goto(projectPath());
  await expect(popup.getByTestId("tile-canvas").first()).toBeVisible();
  await (await openCanvasMenu(page, CO)).getByTestId("menu-item-open-window").click();
  await expect(popup).toHaveURL(new RegExp(`${canvasUrl()}$`));
  await expect(popup.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  expect(page.context().pages()).toHaveLength(pages);
});

test("S60-01: a blocked popup says so, and nothing opens", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE);
  await (await openCanvasMenu(page, CO)).getByTestId("menu-item-open-window").click();
  await expectToast(page, BLOCKED);
  expect(page.context().pages()).toHaveLength(1);
});

for (const [who, role] of [["Piotr Wiśniewski", "reviewer"], ["Kasia Zielińska", "reader"]] as const) {
  test(`S60-01: a ${role}'s tab menu is «Open in a new window» and «Hide from my canvas tabs», and it opens the window`, async ({ page }) => {
    await recordToasts(page);
    await signInAs(page, who);
    await openCanvas(page, canvasUrl(), WHOLE);
    const menu = await openCanvasMenu(page, CO);
    // slice 64 (D-S2): «Hide from my canvas tabs» after it, for every role
    expect(await menuItems(menu)).toEqual(["Open in a new window", "Hide from my canvas tabs"]);
    await expect(menu.getByRole("separator")).toHaveCount(1);
    const popup = await openWindowFromTab(page, CO, menu);
    await expectToastShown(page, OPENED(CO));
    expect(new URL(popup.url()).pathname).toBe(canvasUrl());
  });
}

test("S60-01: an archived workspace's tab menu is the item and «Hide from my canvas tabs»; the project home's tiles have none, its tabs do; the example's tabs no menu", async ({ page }) => {
  await signInAs(page, "Łukasz");
  // archived (Bank X – Risk DWH): an owner may not edit canvases there
  await openCanvas(page, `/w/${SEED_IDS.wsBankX}/p/${SEED_IDS.projBankFirst}/c/${SEED_IDS.canvasBankFirst}`);
  // slice 64 (D-S2): «Hide from my canvas tabs» is allowed in an archived workspace too (AD-51)
  expect(await menuItems(await openCanvasMenu(page, "First canvas"))).toEqual(["Open in a new window", "Hide from my canvas tabs"]);
  await closeMenu(page);

  // the project home: a tile's menu is as before (W3), the tab strip's menu has the item
  await page.goto(projectPath());
  const tile = page.getByTestId("tile-canvas").filter({ hasText: CO });
  await tile.hover();
  await tile.getByTestId("button-canvas-menu").click();
  await expect(page.getByTestId("menu-item-rename")).toBeVisible();
  await expect(page.getByTestId("menu-item-open-window")).toHaveCount(0);
  await closeMenu(page);
  expect((await menuItems(await openCanvasMenu(page, CO)))[0]).toBe("Open in a new window");
  await closeMenu(page);

  // the example: it is a window of its own already (D-100): no menu on its tabs
  await page.goto(EXAMPLE_OVERVIEW());
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(page.getByTestId("tab-canvas").first()).toBeVisible();
  await expect(page.getByTestId("button-canvas-menu")).toHaveCount(0);
});
