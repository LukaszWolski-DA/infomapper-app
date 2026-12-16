// S59-04: Help 1's to 5a's topics still hold: Compare Stage 1 sign-off with Now still shows nine changes, the hand-over
// with Now none (the slice adds nothing to the example, D-K4); the portfolio's Help line reads chapters A to L, and the
// designed Help line is gone (D-K6); five roles today, guests from other organizations an idea under Next (F1).

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE } from "../slice-48/helpers";

test("S59-04: nine changes still, none since the hand-over; the portfolio", async ({ page }) => {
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
  await expect(platform).not.toContainText("Help for people, roles and settings");
  // slice 59 (F1, AD-01): five roles today; guests from other organizations a roadmap idea under Next
  await expect(platform).toContainText("Five roles per workspace");
  await expect(platform).toContainText("Guests from other organizations · idea");
});
