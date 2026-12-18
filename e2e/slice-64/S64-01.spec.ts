// S64-01 (AC-1, AC-4; D-S2, D-S3, H1 to H5): «Hide from my canvas tabs» from a tab's menu and a tile's; hiding the open
// canvas moves to the first visible tab; the last visible one cannot be hidden; the hide is the person's own and the
// project's (Customer 360 still shows the canvas, a colleague sees every tab); «Show on canvas» prefers a visible canvas.

import { expect, test } from "./fixtures";
import { canvasUrl, expectToast, newSession, openCanvas, SEED_IDS, signInAs } from "../slice-01a/helpers";
import { hydrated } from "../slice-09/helpers";
import { arrive, entityId, showButton } from "../slice-47/helpers";
import { hiddenToast, KEEP_ONE_VISIBLE, shownToast } from "../../src/domain/model/canvas-tabs";
import { CO, CO_ID, hiddenButton, hiddenStored, inOm, OL, OL_ID, OM, OM_HOME, openCanvasMenu, STAR, STAR_NAME, tabNames, tile } from "./helpers";

test.use({ seed: "full" });

test("S64-01: hide from the tab menu and the tile menu; the open canvas moves on; the last one is refused; a colleague and another project still see it", async ({ page, browser }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, inOm(CO_ID));
  await hydrated(page);
  expect(await tabNames(page)).toEqual([CO, OL, STAR_NAME]);

  // a tab that is not open: it leaves the strip, «+1 hidden ▾» counts it, the row is the person's, for this project
  await (await openCanvasMenu(page, OL)).getByTestId("menu-item-hide-tab").click();
  await expectToast(page, hiddenToast(OL));
  await expect.poll(() => tabNames(page)).toEqual([CO, STAR_NAME]);
  await expect(hiddenButton(page)).toHaveText("+1 hidden ▾");
  await expect.poll(() => hiddenStored()).toEqual([`${OM}:${OL_ID}`]);

  // the open canvas (H4): the first visible tab opens
  await (await openCanvasMenu(page, CO)).getByTestId("menu-item-hide-tab").click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect.poll(() => tabNames(page)).toEqual([STAR_NAME]);
  await expect(hiddenButton(page)).toHaveText("+2 hidden ▾");
  await expect.poll(() => hiddenStored()).toEqual([`${OM}:${CO_ID}`, `${OM}:${OL_ID}`].sort());

  // the last visible canvas (H5): its item is disabled with the reason
  const item = (await openCanvasMenu(page, STAR_NAME)).getByTestId("menu-item-hide-tab");
  await expect(item).toHaveText("Hide from my canvas tabs");
  await expect(item).toHaveAttribute("aria-disabled", "true");
  await expect(item).toHaveAttribute("title", KEEP_ONE_VISIBLE);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("menu-canvas")).toHaveCount(0);

  // the tile's menu: «Show in my canvas tabs» for a hidden one, «Hide from my canvas tabs» for a visible one
  await page.getByTestId("tab-home").click();
  await expect(page.getByTestId("page-project-home")).toBeVisible();
  await tile(page, OL).hover();
  await tile(page, OL).getByTestId("button-canvas-menu").click();
  await expect(page.getByTestId("menu-item-hide-tab")).toHaveText("Show in my canvas tabs");
  await page.getByTestId("menu-item-hide-tab").click();
  await expectToast(page, shownToast(OL));
  await expect.poll(() => hiddenStored()).toEqual([`${OM}:${CO_ID}`]);
  await tile(page, STAR_NAME).hover();
  await tile(page, STAR_NAME).getByTestId("button-canvas-menu").click();
  await page.getByTestId("menu-item-hide-tab").click();
  await expectToast(page, hiddenToast(STAR_NAME));
  await expect.poll(() => hiddenStored()).toEqual([`${OM}:${CO_ID}`, `${OM}:${STAR}`].sort());

  // the same canvas stays in Customer 360's tabs (D-S3)
  await openCanvas(page, canvasUrl(CO_ID, SEED_IDS.projCustomer360));
  expect(await tabNames(page)).toEqual([CO]);
  await expect(hiddenButton(page)).toHaveCount(0);

  // a colleague sees every canvas of the project (H1)
  const anna = await newSession(browser, "Anna Nowak");
  await anna.page.goto(OM_HOME);
  await expect(anna.page.getByTestId("tile-canvas")).toHaveCount(3);
  await expect(anna.page.locator('[data-testid="tile-canvas"][data-hidden="true"]')).toHaveCount(0);
  await anna.page.goto(inOm(OL_ID));
  await expect(anna.page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  expect(await tabNames(anna.page)).toEqual([CO, OL, STAR_NAME]);
  await expect(hiddenButton(anna.page)).toHaveCount(0);
  await anna.context.close();
});

test("S64-01: «Show on canvas» prefers a canvas the person has not hidden (AC-4, H3)", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const customer = await entityId("Customer");
  // Customer is on «Customer & orders» (in Order management and in Customer 360) and on the Sales star, not on «Order
  // lines & products»: from there the project's first tab showing it is chosen
  await openCanvas(page, arrive(`entity=${customer}`, inOm(OL_ID)));
  await hydrated(page);
  await expect(showButton(page)).toHaveAttribute("title", `Opens ${CO}`);

  // hidden: the next visible canvas showing it is chosen, not the hidden one
  await (await openCanvasMenu(page, CO)).getByTestId("menu-item-hide-tab").click();
  await expectToast(page, hiddenToast(CO));
  await expect(showButton(page)).toHaveAttribute("title", `Opens ${STAR_NAME}`);
  await showButton(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
});
