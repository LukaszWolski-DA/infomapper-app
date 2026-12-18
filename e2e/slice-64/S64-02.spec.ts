// S64-02 (AC-2, AC-3; H2): the project home's eye hides a canvas and keeps the home's scroll and the eye's focus; a hidden
// tile is faded with «Hidden from your tabs» and counted beside the heading; «+N hidden ▾» opens a hidden canvas as a
// temporary tab, which leaves the strip once another canvas opens; its eye shows one again; «Show all in my tabs».

import { expect, test } from "./fixtures";
import { expectToast, openCanvas, signInAs } from "../slice-01a/helpers";
import { hydrated } from "../slice-09/helpers";
import { allShownToast, hiddenToast, HIDDEN_TAB_TITLE, shownToast } from "../../src/domain/model/canvas-tabs";
import { canvasTab, CO, CO_ID, hiddenButton, hiddenStored, inOm, OL, OL_ID, OM, OM_HOME, STAR, STAR_NAME, tabNames, temporaryTab, tile } from "./helpers";

test.use({ seed: "full" });

test("S64-02: the home's eye keeps the scroll and the focus; the faded tile and the count; «+N hidden ▾», the temporary tab, the eye in the list and Show all", async ({ page }) => {
  // a short window, so the home scrolls
  await page.setViewportSize({ width: 1280, height: 560 });
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  const main = page.locator("main");
  await main.evaluate((m) => m.scrollTo(0, 120));
  const top = await main.evaluate((m) => m.scrollTop);
  expect(top).toBeGreaterThan(0);

  // the eye: hidden at once, faded, badged and counted; the scroll and the focus stay
  const eye = tile(page, OL).getByTestId("button-tile-eye");
  await tile(page, OL).hover();
  await eye.click();
  await expectToast(page, hiddenToast(OL));
  await expect.poll(() => hiddenStored()).toEqual([`${OM}:${OL_ID}`]);
  await expect(tile(page, OL)).toHaveAttribute("data-hidden", "true");
  await expect(tile(page, OL).getByTestId("tile-canvas-hidden")).toHaveText("Hidden from your tabs");
  await expect(eye).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("text-hidden-count")).toHaveText("1 hidden from your tabs");
  await expect(eye).toBeFocused();
  expect(await main.evaluate((m) => m.scrollTop)).toBe(top);
  // the strip of the home has no «Order lines & products» tab any more
  expect(await tabNames(page)).toEqual([CO, STAR_NAME]);

  // «+1 hidden ▾» from a canvas: a name opens it as a temporary tab
  await page.setViewportSize({ width: 1280, height: 770 });
  await openCanvas(page, inOm(CO_ID));
  await hydrated(page);
  await hiddenButton(page).click();
  await expect(page.getByTestId("menu-hidden-tabs").getByTestId("row-hidden-tab")).toHaveCount(1);
  await page.getByTestId("menu-item-open-hidden").filter({ hasText: OL }).click();
  await expect(page).toHaveURL(new RegExp(`/c/${OL_ID}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(temporaryTab(page)).toHaveCount(1);
  await expect(temporaryTab(page)).toHaveAttribute("title", HIDDEN_TAB_TITLE);
  await expect(temporaryTab(page).getByTestId("tab-canvas-name")).toHaveText(OL);
  await expect(hiddenButton(page)).toHaveCount(0);

  // another canvas opens: the temporary tab leaves the strip
  await canvasTab(page, STAR_NAME).click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}$`));
  await expect(temporaryTab(page)).toHaveCount(0);
  await expect.poll(() => tabNames(page)).toEqual([CO, STAR_NAME]);
  await expect(hiddenButton(page)).toHaveText("+1 hidden ▾");

  // the list's eye shows it again
  await hiddenButton(page).click();
  await page.getByTestId("menu-item-show-hidden").click();
  await expectToast(page, shownToast(OL));
  await expect.poll(() => tabNames(page)).toEqual([CO, OL, STAR_NAME]);
  await expect.poll(() => hiddenStored()).toEqual([]);

  // «Show all in my tabs»: two hidden, both back
  await page.goto(OM_HOME);
  await hydrated(page);
  for (const name of [CO, OL]) {
    await tile(page, name).hover();
    await tile(page, name).getByTestId("button-tile-eye").click();
    await expect(tile(page, name)).toHaveAttribute("data-hidden", "true");
  }
  await expect.poll(() => hiddenStored()).toHaveLength(2);
  await expect(page.getByTestId("text-hidden-count")).toHaveText("2 hidden from your tabs");
  // the last visible canvas's eye is disabled (H5)
  await expect(tile(page, STAR_NAME).getByTestId("button-tile-eye")).toBeDisabled();
  await openCanvas(page, inOm(STAR));
  await hydrated(page);
  await hiddenButton(page).click();
  await page.getByTestId("menu-item-show-all-tabs").click();
  await expectToast(page, allShownToast(2));
  await expect.poll(() => tabNames(page)).toEqual([CO, OL, STAR_NAME]);
  await expect(hiddenButton(page)).toHaveCount(0);
  await expect.poll(() => hiddenStored()).toEqual([]);
});
