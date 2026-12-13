// S56-04: Help 1 to 4a's topics still hold as changed: Compare Stage 1 sign-off with Now still shows nine changes, the
// hand-over with Now none; seven projects; the portfolio's Help lines read chapters A to G and I, and H, J, K and L.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, EXAMPLE_OVERVIEW } from "../slice-48/helpers";

test("S56-04: nine changes still, none since the hand-over; seven projects; the portfolio's Help lines", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${EXAMPLE.workspace}?tab=baselines`);
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByTestId("button-baseline-compare").click();
  const dialog = page.getByTestId("dialog-compare-baseline");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await page.getByTestId("button-close-compare").click();
  await page.getByTestId("baseline-row").filter({ hasText: "Hand-over to developers" }).getByTestId("button-baseline-compare").click();
  await expect(dialog.getByTestId("text-compare-line")).toContainText("No changes from");

  await page.goto(EXAMPLE_OVERVIEW());
  await page.getByTestId("switcher-project").click();
  await expect(page.getByTestId("menu-item-project")).toHaveText([/Learn: A/, /Learn: B/, /Learn: C/, /Learn: D/, /Learn: E/, /Learn: F Canvas/, /Learn: G/]);

  await page.goto("/infolabs");
  const platform = page.getByTestId("column-portfolio-platform");
  await expect(platform).toContainText("Help, chapters A to G and I, with a live example");
  await expect(platform).toContainText("Help for documents, InfoCatalog, people and Data Vault (chapters H, J, K and L)");
});
