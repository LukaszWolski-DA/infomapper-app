// Slice 66's pictures for Łukasz (there was no prototype), from the demo data, made in every full run: they are attached to
// the HTML report and lie in the part's artifact. The home with the section shut and open, the mapping panel with the box
// and "Remove the rule".

import { expect, test, type Page } from "./fixtures";
import { C360_HOME, canvasUrl, hydrated, keptRule, OM_HOME, openUnfinished, removeRule, signInAs, unfinishedSection } from "./helpers";

test("S66: pictures of the home and the mapping panel", async ({ page }, info) => {
  const shot = async (p: Page, name: string) => {
    const path = info.outputPath(`${name}.png`);
    await p.screenshot({ path });
    await info.attach(name, { path, contentType: "image/png" });
  };
  const mapping = await keptRule();
  await signInAs(page, "Łukasz");
  await page.setViewportSize({ width: 1440, height: 1500 });
  await page.goto(C360_HOME);
  await hydrated(page);
  await unfinishedSection(page).scrollIntoViewIfNeeded();
  await shot(page, "1-home-section-shut");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openUnfinished(page);
  await unfinishedSection(page).evaluate((e) => e.scrollIntoView({ block: "start" }));
  await shot(page, "2-home-section-open");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${canvasUrl()}?map=${mapping}`);
  await hydrated(page);
  await expect(removeRule(page)).toBeVisible();
  await removeRule(page).scrollIntoViewIfNeeded();
  // the arrival's flash is over
  await expect(page.locator("[data-testid=row-moved], [data-testid=card-shown]")).toHaveCount(0);
  await shot(page, "3-mapping-panel");
});
