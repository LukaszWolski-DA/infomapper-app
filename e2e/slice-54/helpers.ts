// Slice 54's helpers: the portfolio's sections under the start page's tiles and the page `/infolabs`. The expected words
// come from the one data file (`PORTFOLIO`), which is what S54-03 asks: the page shows the file.

import { expect, type Page } from "@playwright/test";
export { allApps, grantCatalogLicence, landing, RETAIL, SEED_IDS, signInTo } from "../slice-39/helpers";
export { PORTFOLIO, PORTFOLIO_STATUSES, PORTFOLIO_TEXTS, STATUS_WORDS, nextSuffix } from "../../src/domain/portfolio/portfolio";

export const START_PAGE = "/?to=apps";
export const portfolio = (page: Page) => page.getByTestId("section-portfolio");
export const flow = (page: Page) => page.getByTestId("section-portfolio-flow");
export const flowCards = (page: Page) => page.getByTestId("card-portfolio-flow");
export const nextCards = (page: Page) => page.getByTestId("card-portfolio-next");
export const infolabs = (page: Page) => page.getByTestId("page-infolabs");
export const column = (page: Page, key: string) => page.getByTestId(`column-portfolio-${key}`);
export const helpPage = (page: Page) => page.getByTestId("help-page");

/** The page's width against the window's: nothing scrolls sideways. */
export async function expectNoSidewaysScroll(page: Page) {
  const [scroll, width] = await page.evaluate(() => [document.scrollingElement!.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}

/** The smallest computed font size of any element under `root` that holds text of its own. */
export async function smallestText(page: Page, testId: string): Promise<number> {
  return page.getByTestId(testId).evaluate((root) => {
    let min = Infinity;
    for (const el of [root, ...root.querySelectorAll("*")]) {
      const own = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
      if (!own) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.position === "absolute" && cs.clip !== "auto") continue; // sr-only
      min = Math.min(min, parseFloat(cs.fontSize));
    }
    return min;
  });
}
