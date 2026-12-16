// Slice 60's steps: a canvas's own window opened from its tab's menu, as a second page of the same context (Playwright
// drives a popup so, as slices 41 and 48 do); the menu's items as read.

import { expect, test, type Page } from "@playwright/test";
import { openCanvasMenu } from "../slice-02a/helpers";

export * from "../slice-06b/helpers";
export { EXAMPLE_OVERVIEW } from "../slice-48/helpers";

/** The toast after a window opened (D-S3). */
export const OPENED = (canvas: string) => `${canvas} opened in its own window. Changes show in every window of this browser.`;
export const BLOCKED = "The browser blocked the new window. Allow pop-ups for this page, then try again.";

/** The texts of a tab menu's items, in order. */
export const menuItems = (menu: ReturnType<Page["getByTestId"]>) => menu.locator('[role^="menuitem"]').allInnerTexts();

/** Closes an open tab menu and waits until it is gone, so the next ⋯ click opens it again. */
export async function closeMenu(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("menu-canvas")).toHaveCount(0);
}

/**
 * Opens the canvas's window from its tab's menu (`menu`: one already open) and answers it once its canvas is drawn.
 */
export async function openWindowFromTab(page: Page, canvasName: string, open?: ReturnType<Page["getByTestId"]>): Promise<Page> {
  const menu = open ?? (await openCanvasMenu(page, canvasName));
  const [popup] = await Promise.all([page.waitForEvent("popup"), menu.getByTestId("menu-item-open-window").click()]);
  await expect(popup.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(page.getByTestId("menu-canvas")).toHaveCount(0);
  return popup;
}

/** A mark on a page's `window`: still there, the page was not loaded again. */
export const markPage = (page: Page) => page.evaluate(() => void ((window as unknown as { __s60?: number }).__s60 = 1));
export const pageMarked = (page: Page) => page.evaluate(() => (window as unknown as { __s60?: number }).__s60 === 1);

/** The test hooks' counters of a page (slice 60, step 3): signals heard and refreshes started. */
export const countsOf = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __imWindowRefreshes?: number; __imWindowSignals?: number };
    return { refreshes: w.__imWindowRefreshes ?? 0, signals: w.__imWindowSignals ?? 0 };
  });

/** A card's place as React Flow draws it (its node's transform). */
export const placeOf = (page: Page, name: string) =>
  page.locator(".react-flow__node").filter({ has: page.getByTestId("card-name").getByText(name, { exact: true }) }).evaluate((el) => (el as HTMLElement).style.transform);

/**
 * Waits until `check` passes on the other page (at most 3 s, «about a second», AC-3), and answers the time it took from
 * `since` (ms since the epoch, when the saving page's write was answered).
 */
export async function showsWithin(since: number, check: () => Promise<void>): Promise<number> {
  await check();
  return Date.now() - since;
}

/** Notes how long a change took to show in the other window, as the test's annotation (D-T8: a figure, no bar). */
export function noteTime(what: string, ms: number): void {
  test.info().annotations.push({ type: "shown in the other window", description: `${what}: ${ms} ms` });
}
