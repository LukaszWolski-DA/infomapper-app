import { expect, type Page } from "@playwright/test";
import { notAnsweringText, recordPageEvents, settleAfterTest, test } from "../settle";

// fix/e2e-s41-05-popup (S41-05 failed in PR 128's first full run 47695684224): the main page froze 1.14 s into the test,
// and the fixture's wait asked it for its saves with an evaluate that never returned, so the teardown took the test's
// whole timeout a second time. The wait now asks a page only for the time left of it, then skips that page's save check
// with a warning and an annotation; and the fixture records crashes and console errors for a failed test's report.
// A page frozen on purpose by an endless loop (no timing luck).

/**
 * Keeps the page's main thread busy until the page is closed. Not awaited: the page runs the calls it is sent in order, so
 * every later evaluate waits behind the loop.
 */
function freeze(page: Page) {
  void page
    .evaluate(() => {
      for (;;) {
        // frozen
      }
    })
    .catch(() => {});
}

test("a page that does not answer: the wait skips its save check after the time it has, with a warning and an annotation", async ({ context }, testInfo) => {
  const healthy = await context.newPage();
  const frozen = await context.newPage();
  freeze(frozen);
  const warnings: string[] = [];
  const warn = console.warn;
  console.warn = (...xs: unknown[]) => void warnings.push(xs.join(" "));
  const started = Date.now();
  try {
    await settleAfterTest(context, testInfo, 3_000);
  } finally {
    console.warn = warn;
    // the fixture's own wait after this test must not meet the frozen page again
    await frozen.close();
  }
  const took = Date.now() - started;
  expect(took).toBeGreaterThanOrEqual(2_900);
  expect(took).toBeLessThan(5_000); // 3 s, then at most the others' one more second
  const text = notAnsweringText(3_000);
  expect(text).toBe("page not answering: save check skipped after 3 s");
  // one page skipped, the healthy one answered: one warning, one annotation, and no "still on its way"
  expect(testInfo.annotations.filter((a) => a.type === "settle")).toEqual([{ type: "settle", description: text }]);
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain(text);
  expect(healthy.isClosed()).toBe(false);
});

test("a page that answers: no annotation", async ({ page, context }, testInfo) => {
  await page.goto("about:blank");
  await settleAfterTest(context, testInfo, 3_000);
  expect(testInfo.annotations.filter((a) => a.type === "settle")).toEqual([]);
});

test("the test's pages' crashes, page errors and console errors are recorded, popups included", async ({ page, context }) => {
  const events = recordPageEvents(context);
  await page.evaluate(() => console.error("broken on purpose"));
  await page.evaluate(() => setTimeout(() => {
    throw new Error("thrown on purpose");
  }, 0));
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.evaluate(() => void window.open("about:blank"))]);
  await popup.goto("chrome://crash").catch(() => {});
  await expect.poll(() => events.lines.join("\n")).toMatch(/ console error: broken on purpose(\n|$)/);
  await expect.poll(() => events.lines.join("\n")).toMatch(/ page error: thrown on purpose(\n|$)/);
  await expect.poll(() => events.lines.some((l) => l.endsWith(" crash"))).toBe(true);
  // the fixture's wait after this test skips the crashed page at once (no "still on its way" for 10 s)
  const started = Date.now();
  await settleAfterTest(context, test.info(), 3_000);
  expect(Date.now() - started).toBeLessThan(1_000);
});
