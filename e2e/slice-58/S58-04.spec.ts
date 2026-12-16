// S58-04: Help 1's to 4c's topics still hold: Compare Stage 1 sign-off with Now still shows nine changes, the hand-over
// with Now none (catalog entries are no baseline content); the portfolio's Help line reads chapters A to J.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE } from "../slice-48/helpers";

test("S58-04: nine changes still, none since the hand-over; the portfolio", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${EXAMPLE.workspace}?tab=baselines`);
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByTestId("button-baseline-compare").click();
  const dialog = page.getByTestId("dialog-compare-baseline");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await page.getByTestId("button-close-compare").click();
  await page.getByTestId("baseline-row").filter({ hasText: "Hand-over to developers" }).getByTestId("button-baseline-compare").click();
  await expect(dialog.getByTestId("text-compare-line")).toContainText("No changes from");

  await page.goto("/infolabs");
  const platform = page.getByTestId("column-portfolio-platform");
  await expect(platform).toContainText("Help, chapters A to L, with a live example");
  await expect(platform).not.toContainText("Help for people, roles and settings"); // slice 59: the help is complete
});
