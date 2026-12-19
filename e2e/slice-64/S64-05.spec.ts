// S64-05 (AC-8, acceptance doc § 8, D-T11): the workspace home's tabs and the project home show one vertical scrollbar,
// `<main>`'s: the window itself does not scroll, and no other element with a visible scrollbar overflows vertically.
// Step 2 ran it before the fix (red on Metadata conventions: slice 63's `sr-only` label in the Naming rules table,
// positioned against the window while the workspace home's `<main>` was not `relative`) and after it.

import { expect, test, type Page } from "./fixtures";
import { signInAs } from "../slice-00/helpers";
import { hydrated } from "../slice-09/helpers";
import { RETAIL } from "../slice-01a/helpers";
import { OM_HOME } from "../slice-20/helpers";

test.use({ seed: "full" });

const WIDTHS = [1280, 1440, 1920, 390] as const;
const PAGES: readonly { name: string; path: string }[] = [
  { name: "overview", path: `/w/${RETAIL}` },
  { name: "documentation", path: `/w/${RETAIL}?tab=docs` },
  { name: "baselines", path: `/w/${RETAIL}?tab=baselines` },
  { name: "people", path: `/w/${RETAIL}?tab=people` },
  { name: "conventions", path: `/w/${RETAIL}?tab=conventions` },
  { name: "settings", path: `/w/${RETAIL}?tab=settings` },
  { name: "project home", path: OM_HOME },
];

/** The window's overflow and every other vertical scroller with overflowing content and a scrollbar one can see. */
async function scrollers(page: Page) {
  return page.evaluate(() => {
    const root = document.scrollingElement!;
    const main = document.querySelector("main");
    const extra: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      if (el === main) continue;
      const s = getComputedStyle(el);
      if (s.overflowY !== "auto" && s.overflowY !== "scroll") continue;
      if (s.scrollbarWidth === "none") continue;
      if (el.scrollHeight <= el.clientHeight + 1) continue;
      extra.push(`${el.tagName.toLowerCase()}${el.dataset.testid ? `[data-testid=${el.dataset.testid}]` : ""}.${String(el.className).slice(0, 80)} ${el.scrollHeight}/${el.clientHeight}`);
    }
    return { window: { scroll: root.scrollHeight, client: root.clientHeight }, extra };
  });
}

for (const width of WIDTHS) {
  test(`S64-05 one vertical scrollbar at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await signInAs(page, "Łukasz");
    const found: string[] = [];
    for (const p of PAGES) {
      await page.goto(p.path);
      await hydrated(page);
      await expect(page.locator("main")).toBeVisible();
      // the tab's content has drawn (a slow box may grow the page after the first paint)
      await page.waitForLoadState("networkidle");
      const s = await scrollers(page);
      if (s.window.scroll > s.window.client) found.push(`${p.name}: the window scrolls (${s.window.scroll}/${s.window.client})`);
      for (const e of s.extra) found.push(`${p.name}: ${e}`);
    }
    expect(found).toEqual([]);
  });
}
