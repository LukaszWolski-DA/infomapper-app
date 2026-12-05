// S46-03 (slice 46, B2; S37-01 as decided): every side panel is on the white surface in light mode and on its
// counterpart in dark mode, with their sticky headers; only the canvas stays light grey. Read on a canvas page and in
// InfoDocumenter's editor, light and dark (the theme's cookie, slice 32).

import { canvasUrl, openCanvas } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { openDocument } from "../slice-28/helpers";
import { expect, test, type Page } from "./fixtures";

test.use({ seed: "docs" });

const bg = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor);
/** A token's value as a computed colour (an element painted with it). */
const token = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement("div");
    probe.style.background = `var(${n})`;
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return c;
  }, name);

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.context().addCookies([{ name: "im-theme", value: theme, url: `${new URL(page.url()).origin}/` }]);
}

for (const theme of ["light", "dark"] as const) {
  test(`S46-03: the canvas page's side panels and their headers on the surface, the canvas grey (${theme})`, async ({ page }) => {
    await signInAs(page, "Łukasz");
    await setTheme(page, theme);
    await openCanvas(page, canvasUrl());
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const surface = await token(page, "--im-surface");
    expect(surface).not.toBe(await token(page, "--im-panel"));
    expect(await bg(page, '[data-testid="panel-left"]')).toBe(surface);
    expect(await bg(page, '[data-testid="panel-inspector"]')).toBe(surface);
    // the left panel's sticky group headers (the Model tab's concepts)
    const heads = page.locator('[data-testid="panel-left"] .sticky');
    await expect(heads.first()).toBeVisible();
    for (const c of await heads.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor))) expect(c).toBe(surface);
    expect(await bg(page, ".im-canvas")).not.toBe(surface);
  });
}

test("S46-03: InfoDocumenter's editor panels stay on the surface", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openDocument(page);
  const surface = await token(page, "--im-surface");
  expect(await bg(page, '[data-testid="editor-left"]')).toBe(surface);
  expect(await bg(page, '[data-testid="editor-right"]')).toBe(surface);
});
