// S69-07 in Firefox and WebKit too (on demand: BROWSERS=1): the app's pages keep to the policy there, and a document's
// figures, images whose fonts are inside them, look the same with the policy as without it.

import { exampleCanvasUrl } from "../slice-48/helpers";
import { DEMO_DOCUMENT_NAMES, laidOut, storedDocument, viewUrl } from "../slice-25/helpers";
import { figuresOnly, newFigure, canvasId, pageFigures } from "../slice-27/helpers";
import { projectPath } from "../slice-60/helpers";
import { RETAIL, signInTo } from "./helpers";
import { expect, testWithDemo as test } from "./fixtures";
import { expectBlocked } from "./policy";

test("S69-07 browsers: the pages keep to the policy, and it blocks", async ({ page }) => {
  await signInTo(page, "Łukasz");
  for (const [url, id] of [[`/w/${RETAIL}`, "page-workspace-home"], [projectPath(), "page-project-home"], [exampleCanvasUrl("Learn: A Getting started", "Overview: logical model"), "area-canvas"]] as const) {
    await page.goto(url);
    await expect(page.getByTestId(id)).toBeVisible();
  }
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expectBlocked(page);
});

test("S69-07 browsers: a figure looks the same with the policy and without it", async ({ page, browser }) => {
  await figuresOnly(DEMO_DOCUMENT_NAMES.shared, [newFigure("s69", await canvasId("Customer & orders"))]);
  const doc = (await storedDocument(DEMO_DOCUMENT_NAMES.shared))!;
  await signInTo(page, "Łukasz");
  const without = await browser.newContext({ bypassCSP: true, storageState: await page.context().storageState(), baseURL: new URL(page.url()).origin });
  const shots: Buffer[] = [];
  for (const p of [page, await without.newPage()]) {
    await p.goto(viewUrl(doc.id));
    await laidOut(p);
    const figure = pageFigures(p).first();
    await figure.scrollIntoViewIfNeeded();
    await expect.poll(() => figure.locator("img").first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    shots.push(await figure.screenshot());
  }
  expect(shots[0]!.equals(shots[1]!)).toBe(true);
  await without.close();
});
