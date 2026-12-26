// fix/print-view-observers: Paged.js keeps a `ResizeObserver` on each page after the layout; on a zoomed page it walked
// a flow that had ended and threw ("Cannot read properties of null (reading 'nextSibling')"). The print view stops the
// pages' watching once they are laid out, as the editor's preview does (docs/known-limitations.md, "Two uses of
// Paged.js's internals").

import type { Page } from "@playwright/test";
import { expect, test } from "../slice-25/fixtures";
import { DEMO_DOCUMENT_NAMES, laidOut, pagesOf, signInAs, storedDocument, viewUrl } from "../slice-25/helpers";

type Watch = { __pageResizes: number };

/** Counts the size changes of the pages' contents from now on: what Paged.js's own observers watch. */
const watchPages = (page: Page) =>
  page.evaluate(async () => {
    const w = window as unknown as Watch;
    const contents = [...document.querySelectorAll('[data-testid="document-host"] .pagedjs_page_content > div')];
    await new Promise<void>((ready) => {
      let first = true;
      const ro = new ResizeObserver((entries) => {
        // an observer's first report is the size as it stands
        if (first) {
          first = false;
          w.__pageResizes = 0;
          ready();
        } else w.__pageResizes += entries.length;
      });
      for (const c of contents) ro.observe(c);
    });
    return contents.length;
  });

/** Paged.js answers a size change in the next animation frame: two frames later its check has run. */
const twoFrames = (page: Page) => page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

test("the print view zoomed after the layout: no page error, the same pages", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signInAs(page, "Łukasz");
  const doc = (await storedDocument(DEMO_DOCUMENT_NAMES.s2t))!;
  await page.goto(viewUrl(doc.id));
  const n = await laidOut(page);
  expect(n).toBeGreaterThan(1);
  expect(await watchPages(page)).toBe(n);

  for (const zoom of ["0.8", "1.25", "1"]) {
    await page.evaluate((z) => {
      (window as unknown as Watch).__pageResizes = 0;
      document.body.style.zoom = z;
    }, zoom);
    // the pages did change their size, so Paged.js's observers would have been told
    await expect.poll(() => page.evaluate(() => (window as unknown as Watch).__pageResizes), { message: `zoom ${zoom}` }).toBeGreaterThan(0);
    await twoFrames(page);
    await expect(pagesOf(page)).toHaveCount(n);
    expect(errors, `zoom ${zoom}`).toEqual([]);
  }
});
