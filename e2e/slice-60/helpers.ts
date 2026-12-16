// Slice 60's steps: a canvas's own window opened from its tab's menu, as a second page of the same context (Playwright
// drives a popup so, as slices 41 and 48 do); the menu's items as read.

import { expect, type Page } from "@playwright/test";
import { openCanvasMenu } from "../slice-02a/helpers";

export * from "../slice-06b/helpers";
export { EXAMPLE_OVERVIEW } from "../slice-48/helpers";

/** The toast after a window opened (D-S3). */
export const OPENED = (canvas: string) => `${canvas} opened in its own window. Changes show in every window of this browser.`;
export const BLOCKED = "The browser blocked the new window. Allow pop-ups for this page, then try again.";

/** The texts of a tab menu's items, in order. */
export const menuItems = (menu: ReturnType<Page["getByTestId"]>) => menu.locator('[role^="menuitem"]').allInnerTexts();

/** Opens the canvas's window from its tab's menu and answers it once its canvas is drawn. */
export async function openWindowFromTab(page: Page, canvasName: string): Promise<Page> {
  const menu = await openCanvasMenu(page, canvasName);
  const [popup] = await Promise.all([page.waitForEvent("popup"), menu.getByTestId("menu-item-open-window").click()]);
  await expect(popup.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  return popup;
}

/** A mark on a page's `window`: still there, the page was not loaded again. */
export const markPage = (page: Page) => page.evaluate(() => void ((window as unknown as { __s60?: number }).__s60 = 1));
export const pageMarked = (page: Page) => page.evaluate(() => (window as unknown as { __s60?: number }).__s60 === 1);
